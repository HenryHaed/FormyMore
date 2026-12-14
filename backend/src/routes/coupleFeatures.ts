import { Router } from "express";
import multer from "multer";
import sharp from "sharp";
import { In } from "typeorm";
import { AppDataSource } from "../data-source";
import { Usuario } from "../entities/Usuario";
import { TransaccionToken } from "../entities/TransaccionToken";
import { MensajeChat } from "../entities/MensajeChat";
import { RecomendacionPelicula } from "../entities/RecomendacionPelicula";
import { Playlist } from "../entities/Playlist";
import { CitaSalida } from "../entities/CitaSalida";
import { AlbumFoto } from "../entities/AlbumFoto";
import { Foto } from "../entities/Foto";
import { FotoDesbloqueo } from "../entities/FotoDesbloqueo";
import { TemaTablero } from "../entities/TemaTablero";
import { encryptBuffer, decryptBuffer } from "../crypto/files";
import { putObject, getObject } from "../storage";

type AuthHelpers = {
  requireUsuario: (
    req: import("express").Request,
    res: import("express").Response
  ) => Promise<Usuario | null>;
  getParejaUsuario: (usuario: Usuario) => Promise<Usuario | null>;
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter(_req, file, cb) {
    if (!file.mimetype.startsWith("image/")) {
      cb(new Error("Solo se permiten imágenes."));
      return;
    }
    cb(null, true);
  },
});

function isYoutubeMusicUrl(url: string) {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    return (
      host === "music.youtube.com" ||
      (host === "youtube.com" && parsed.pathname.startsWith("/playlist")) ||
      (host === "youtu.be" && Boolean(parsed.searchParams.get("list")))
    );
  } catch {
    return false;
  }
}

async function hasFotoUnlocked(fotoId: number, usuarioId: number) {
  const row = await AppDataSource.getRepository(FotoDesbloqueo).findOne({
    where: { fotoId, usuarioId },
  });
  return Boolean(row);
}

function canViewFoto(foto: Foto, usuario: Usuario) {
  return (
    foto.usuarioId === usuario.id ||
    foto.destinatarioId === usuario.id
  );
}

async function isFotoNitida(foto: Foto, usuario: Usuario) {
  if (foto.usuarioId === usuario.id) return true;
  if (!foto.cobraToken) return true;
  return hasFotoUnlocked(foto.id, usuario.id);
}

async function ensureCategoriaAlbum(
  parejaId: number,
  categoria: "fotos" | "privadas"
) {
  const titulo = categoria === "privadas" ? "Fotos privadas" : "Fotos";
  const repo = AppDataSource.getRepository(AlbumFoto);
  let album = await repo.findOne({
    where: { parejaId, titulo, esPrivado: categoria === "privadas" },
  });
  if (!album) {
    album = await repo.save(
      repo.create({
        parejaId,
        titulo,
        esPrivado: categoria === "privadas",
        ownerId: null,
      })
    );
  }
  return album;
}

function serializeFoto(
  foto: Foto,
  opts: { desbloqueada: boolean; esPropia: boolean }
) {
  return {
    id: foto.id,
    albumId: foto.albumId,
    pieDeFoto: foto.pieDeFoto,
    usuarioId: foto.usuarioId,
    destinatarioId: foto.destinatarioId,
    categoria: foto.categoria,
    cobraToken: foto.cobraToken,
    subidoEn: foto.subidoEn,
    desbloqueada: opts.desbloqueada,
    esPropia: opts.esPropia,
  };
}

export function createCoupleFeatureRoutes(helpers: AuthHelpers) {
  const router = Router();
  const { requireUsuario, getParejaUsuario } = helpers;

  // ---------- Películas (TMDB) ----------
  router.get("/api/peliculas/buscar", async (req, res) => {
    const usuario = await requireUsuario(req, res);
    if (!usuario) return;

    const q = String(req.query.q || "").trim();
    if (q.length < 2) {
      return res.status(400).json({ message: "Escribe al menos 2 caracteres." });
    }

    const apiKey = process.env.TMDB_API_KEY;
    if (!apiKey) {
      return res.status(503).json({
        message:
          "TMDB_API_KEY no configurada en el backend. Añádela en backend/.env",
      });
    }

    const url = new URL("https://api.themoviedb.org/3/search/movie");
    url.searchParams.set("api_key", apiKey);
    url.searchParams.set("query", q);
    url.searchParams.set("language", "es-ES");
    url.searchParams.set("include_adult", "false");

    try {
      const response = await fetch(url);
      const data = (await response.json()) as {
        status_message?: string;
        results?: Array<{
          id: number;
          title: string;
          overview: string;
          poster_path: string | null;
          release_date?: string;
        }>;
      };

      if (!response.ok) {
        return res.status(502).json({
          message:
            data.status_message ||
            `Error al consultar TMDB (HTTP ${response.status}).`,
        });
      }

      const results = (data.results || []).slice(0, 8).map((item) => ({
        tmdbId: item.id,
        titulo: item.title,
        sinopsis: item.overview || "",
        urlPoster: item.poster_path
          ? `https://image.tmdb.org/t/p/w500${item.poster_path}`
          : null,
        anio: item.release_date
          ? Number(item.release_date.slice(0, 4)) || null
          : null,
      }));

      return res.json({ results });
    } catch (error) {
      const err = error as Error & { cause?: { code?: string } };
      const tlsIssue =
        err.cause?.code === "UNABLE_TO_VERIFY_LEAF_SIGNATURE" ||
        /UNABLE_TO_VERIFY_LEAF_SIGNATURE|certificate/i.test(err.message);
      console.error("TMDB fetch error:", err.message, err.cause);
      return res.status(502).json({
        message: tlsIssue
          ? "No se pudo contactar TMDB por un problema de certificados SSL. Reinicia el backend con: npm run start:dev"
          : "No se pudo contactar TMDB. Revisa tu conexión a internet.",
      });
    }
  });

  router.get("/api/peliculas/recomendaciones", async (req, res) => {
    const usuario = await requireUsuario(req, res);
    if (!usuario) return;

    const rows = await AppDataSource.getRepository(RecomendacionPelicula).find({
      where: { parejaId: usuario.parejaId },
      order: { creadoEn: "DESC" },
      take: 40,
    });

    return res.json({
      recomendaciones: rows.map((row) => ({
        id: row.id,
        tmdbId: row.tmdbId,
        titulo: row.titulo,
        sinopsis: row.sinopsis,
        urlPoster: row.urlPoster,
        anio: row.anio,
        estado: row.estado,
        recomendadoPorId: row.recomendadoPorId,
        creadoEn: row.creadoEn,
      })),
    });
  });

  router.post("/api/peliculas/recomendaciones", async (req, res) => {
    const usuario = await requireUsuario(req, res);
    if (!usuario) return;

    const { tmdbId, titulo, sinopsis, urlPoster, anio } = req.body as {
      tmdbId?: number;
      titulo?: string;
      sinopsis?: string;
      urlPoster?: string | null;
      anio?: number | null;
    };

    if (!tmdbId || !titulo?.trim()) {
      return res.status(400).json({ message: "Película inválida." });
    }

    const repo = AppDataSource.getRepository(RecomendacionPelicula);
    const saved = await repo.save(
      repo.create({
        parejaId: usuario.parejaId,
        recomendadoPorId: usuario.id,
        tmdbId,
        titulo: titulo.trim().slice(0, 255),
        sinopsis: sinopsis?.trim() || null,
        urlPoster: urlPoster || null,
        anio: anio ?? null,
        estado: "propuesta",
      })
    );

    return res.status(201).json({
      message: "Película recomendada a tu pareja.",
      recomendacion: saved,
    });
  });

  // ---------- Playlists (Batería) ----------
  router.get("/api/playlists", async (req, res) => {
    const usuario = await requireUsuario(req, res);
    if (!usuario) return;

    const rows = await AppDataSource.getRepository(Playlist).find({
      where: { parejaId: usuario.parejaId },
      order: { creadoEn: "DESC" },
    });

    return res.json({
      playlists: rows.map((row) => ({
        id: row.id,
        titulo: row.titulo,
        urlYoutubeMusic: row.urlYoutubeMusic,
        categoria: row.categoria,
        creadorId: row.creadorId,
        creadoEn: row.creadoEn,
      })),
    });
  });

  router.post("/api/playlists", async (req, res) => {
    const usuario = await requireUsuario(req, res);
    if (!usuario) return;

    const { titulo, urlYoutubeMusic, categoria } = req.body as {
      titulo?: string;
      urlYoutubeMusic?: string;
      categoria?: string;
    };

    const title = titulo?.trim() || "";
    const url = urlYoutubeMusic?.trim() || "";
    const cat = categoria?.trim() || "General";

    if (!title || !url) {
      return res.status(400).json({ message: "Título y URL son requeridos." });
    }
    if (!isYoutubeMusicUrl(url)) {
      return res.status(400).json({
        message: "Usa un enlace de YouTube Music o playlist de YouTube.",
      });
    }

    const repo = AppDataSource.getRepository(Playlist);
    const saved = await repo.save(
      repo.create({
        parejaId: usuario.parejaId,
        creadorId: usuario.id,
        titulo: title.slice(0, 255),
        urlYoutubeMusic: url.slice(0, 500),
        categoria: cat.slice(0, 100),
      })
    );

    return res.status(201).json({ message: "Playlist recomendada.", playlist: saved });
  });

  // ---------- Citas / Pizza ----------
  router.get("/api/citas", async (req, res) => {
    const usuario = await requireUsuario(req, res);
    if (!usuario) return;

    const recentOnly = String(req.query.recent || "") === "1";
    const rows = await AppDataSource.getRepository(CitaSalida).find({
      where: { parejaId: usuario.parejaId },
      order: { creadoEn: "DESC" },
      take: recentOnly ? 10 : 100,
    });

    return res.json({
      citas: rows.map((row) => ({
        id: row.id,
        titulo: row.titulo,
        descripcion: row.descripcion,
        urlRedSocial: row.urlRedSocial,
        estado: row.estado,
        proponenteId: row.proponenteId,
        fechaPropuesta: row.fechaPropuesta,
        creadoEn: row.creadoEn,
      })),
    });
  });

  router.post("/api/citas", async (req, res) => {
    const usuario = await requireUsuario(req, res);
    if (!usuario) return;

    const { titulo, descripcion, urlRedSocial } = req.body as {
      titulo?: string;
      descripcion?: string;
      urlRedSocial?: string;
    };

    const title = titulo?.trim() || "";
    if (!title) {
      return res.status(400).json({ message: "El lugar / título es requerido." });
    }

    let link: string | null = null;
    if (urlRedSocial?.trim()) {
      try {
        link = new URL(urlRedSocial.trim()).toString().slice(0, 500);
      } catch {
        return res.status(400).json({ message: "El link no es una URL válida." });
      }
    }

    const repo = AppDataSource.getRepository(CitaSalida);
    const saved = await repo.save(
      repo.create({
        parejaId: usuario.parejaId,
        proponenteId: usuario.id,
        titulo: title.slice(0, 255),
        descripcion: descripcion?.trim() || null,
        urlRedSocial: link,
        estado: "propuesta",
        costoTokens: 0,
      })
    );

    return res.status(201).json({ message: "Idea de cita guardada.", cita: saved });
  });

  // ---------- Fotos (enviar / recibir) ----------
  router.get("/api/fotos", async (req, res) => {
    const usuario = await requireUsuario(req, res);
    if (!usuario) return;

    const pareja = await getParejaUsuario(usuario);
    if (!pareja) {
      return res.status(400).json({ message: "No hay pareja vinculada." });
    }

    const caja = String(req.query.caja || "recibidas");
    const categoria = String(req.query.categoria || "todas");
    const where =
      caja === "enviadas"
        ? { usuarioId: usuario.id }
        : { destinatarioId: usuario.id };

    const fotos = await AppDataSource.getRepository(Foto).find({
      where,
      order: { subidoEn: "DESC" },
      take: 100,
    });

    const filtered =
      categoria === "fotos" || categoria === "privadas"
        ? fotos.filter((f) => f.categoria === categoria)
        : fotos;

    const unlocks = await AppDataSource.getRepository(FotoDesbloqueo).find({
      where: {
        usuarioId: usuario.id,
        fotoId: In(filtered.map((f) => f.id).concat([0])),
      },
    });
    const unlockedIds = new Set(unlocks.map((u) => u.fotoId));

    // pareja.nombre = nombre del otro usuario (Andrea / Henry)
    return res.json({
      pareja: { id: pareja.id, nombre: pareja.nombre },
      fotos: await Promise.all(
        filtered.map(async (foto) => {
          const desbloqueada =
            foto.usuarioId === usuario.id ||
            !foto.cobraToken ||
            unlockedIds.has(foto.id);
          return serializeFoto(foto, {
            desbloqueada,
            esPropia: foto.usuarioId === usuario.id,
          });
        })
      ),
    });
  });

  router.post(
    "/api/fotos",
    (req, res, next) => {
      upload.single("foto")(req, res, (err) => {
        if (err) {
          return res.status(400).json({ message: err.message || "Upload inválido." });
        }
        next();
      });
    },
    async (req, res) => {
      const usuario = await requireUsuario(req, res);
      if (!usuario) return;

      const pareja = await getParejaUsuario(usuario);
      if (!pareja) {
        return res.status(400).json({ message: "No hay pareja vinculada." });
      }

      const file = req.file;
      if (!file) {
        return res.status(400).json({ message: "Selecciona o arrastra una imagen." });
      }

      const categoriaRaw = String(req.body?.categoria || "fotos");
      const categoria =
        categoriaRaw === "privadas" ? "privadas" : "fotos";
      const cobraToken =
        String(req.body?.cobraToken || "").toLowerCase() === "true" ||
        req.body?.cobraToken === true ||
        req.body?.cobraToken === "1";
      const pie =
        typeof req.body?.pieDeFoto === "string"
          ? req.body.pieDeFoto.trim().slice(0, 500)
          : null;

      const album = await ensureCategoriaAlbum(usuario.parejaId, categoria);
      const objectKey = `pareja-${usuario.parejaId}/${categoria}/${Date.now()}-${usuario.id}.bin`;
      const encrypted = encryptBuffer(file.buffer);
      const stored = await putObject(
        objectKey,
        encrypted,
        "application/octet-stream"
      );
      const storageKey = stored.key;

      const repo = AppDataSource.getRepository(Foto);
      const saved = await repo.save(
        repo.create({
          albumId: album.id,
          usuarioId: usuario.id,
          destinatarioId: pareja.id,
          categoria,
          cobraToken,
          urlImagen: storageKey,
          storageKey,
          cifrada: true,
          mimeType: file.mimetype,
          pieDeFoto: pie || null,
        })
      );

      await AppDataSource.getRepository(FotoDesbloqueo).save(
        AppDataSource.getRepository(FotoDesbloqueo).create({
          fotoId: saved.id,
          usuarioId: usuario.id,
          tokensPagados: 0,
        })
      );

      return res.status(201).json({
        message: cobraToken
          ? `Foto enviada a ${pareja.nombre}. Deberá pagar 1 token para verla nítida.`
          : `Foto enviada a ${pareja.nombre} (gratis).`,
        foto: serializeFoto(saved, { desbloqueada: true, esPropia: true }),
      });
    }
  );

  router.get("/api/fotos/:id/contenido", async (req, res) => {
    const usuario = await requireUsuario(req, res);
    if (!usuario) return;

    const fotoId = Number(req.params.id);
    const foto = await AppDataSource.getRepository(Foto).findOne({
      where: { id: fotoId },
    });
    if (!foto || !canViewFoto(foto, usuario)) {
      return res.status(404).json({ message: "Foto no encontrada." });
    }

    const unlocked = await isFotoNitida(foto, usuario);
    const wantFull = String(req.query.full || "") === "1";

    if (wantFull && !unlocked) {
      return res.status(402).json({
        message: "Debes pagar 1 token para ver esta foto nítida.",
        requiresUnlock: true,
      });
    }

    try {
      const encrypted = await getObject(foto.storageKey);
      let buffer = decryptBuffer(encrypted);

      if (!unlocked || !wantFull) {
        buffer = await sharp(buffer)
          .resize({ width: 480, withoutEnlargement: true })
          .blur(28)
          .jpeg({ quality: 40 })
          .toBuffer();
        res.setHeader("Content-Type", "image/jpeg");
        res.setHeader("X-Foto-Unlocked", "0");
      } else {
        res.setHeader("Content-Type", foto.mimeType || "image/jpeg");
        res.setHeader("X-Foto-Unlocked", "1");
      }

      res.setHeader("Cache-Control", "private, no-store");
      return res.send(buffer);
    } catch {
      return res.status(500).json({ message: "No se pudo leer la foto." });
    }
  });

  router.post("/api/fotos/:id/desbloquear", async (req, res) => {
    const usuario = await requireUsuario(req, res);
    if (!usuario) return;

    const fotoId = Number(req.params.id);
    const foto = await AppDataSource.getRepository(Foto).findOne({
      where: { id: fotoId },
    });
    if (!foto || !canViewFoto(foto, usuario)) {
      return res.status(404).json({ message: "Foto no encontrada." });
    }

    if (await isFotoNitida(foto, usuario)) {
      return res.json({
        message: foto.cobraToken
          ? "La foto ya está desbloqueada."
          : "Esta foto es gratis.",
        desbloqueada: true,
        user: {
          id: usuario.id,
          nombre: usuario.nombre,
          saldoTokens: usuario.saldoTokens,
          superTokens: usuario.superTokens,
        },
      });
    }

    if (!foto.cobraToken) {
      return res.json({
        message: "Esta foto es gratis.",
        desbloqueada: true,
        user: {
          id: usuario.id,
          nombre: usuario.nombre,
          saldoTokens: usuario.saldoTokens,
          superTokens: usuario.superTokens,
        },
      });
    }

    if (usuario.saldoTokens < 1) {
      return res.status(400).json({
        message: "Necesitas al menos 1 token para desbloquear esta foto.",
      });
    }

    const usuarioRepo = AppDataSource.getRepository(Usuario);
    const owner = await usuarioRepo.findOne({ where: { id: foto.usuarioId } });
    if (!owner) {
      return res.status(400).json({ message: "Autor de la foto no encontrado." });
    }

    usuario.saldoTokens -= 1;
    owner.saldoTokens += 1;
    await usuarioRepo.save(usuario);
    await usuarioRepo.save(owner);

    await AppDataSource.getRepository(TransaccionToken).save(
      AppDataSource.getRepository(TransaccionToken).create({
        emisorId: usuario.id,
        receptorId: owner.id,
        cantidad: 1,
        tipoTransaccion: "desbloqueo_foto",
        descripcion: `${usuario.nombre} desbloqueó una foto de ${owner.nombre}.`,
      })
    );

    await AppDataSource.getRepository(FotoDesbloqueo).save(
      AppDataSource.getRepository(FotoDesbloqueo).create({
        fotoId: foto.id,
        usuarioId: usuario.id,
        tokensPagados: 1,
      })
    );

    return res.json({
      message: "Foto desbloqueada. Se transfirió 1 token al autor.",
      desbloqueada: true,
      user: {
        id: usuario.id,
        nombre: usuario.nombre,
        saldoTokens: usuario.saldoTokens,
        superTokens: usuario.superTokens,
      },
    });
  });

  // ---------- Tablero (temas pendientes) ----------
  router.get("/api/tablero", async (req, res) => {
    const usuario = await requireUsuario(req, res);
    if (!usuario) return;

    const temas = await AppDataSource.getRepository(TemaTablero).find({
      where: { parejaId: usuario.parejaId },
      order: { creadoEn: "DESC" },
    });

    return res.json({
      temas: temas.map((t) => ({
        id: t.id,
        titulo: t.titulo,
        detalle: t.detalle,
        estado: t.estado,
        creadorId: t.creadorId,
        creadoEn: t.creadoEn,
      })),
    });
  });

  router.post("/api/tablero", async (req, res) => {
    const usuario = await requireUsuario(req, res);
    if (!usuario) return;

    const { titulo, detalle } = req.body as {
      titulo?: string;
      detalle?: string;
    };
    const title = titulo?.trim() || "";
    if (!title) {
      return res.status(400).json({ message: "El tema es requerido." });
    }

    const repo = AppDataSource.getRepository(TemaTablero);
    const saved = await repo.save(
      repo.create({
        parejaId: usuario.parejaId,
        creadorId: usuario.id,
        titulo: title.slice(0, 255),
        detalle: detalle?.trim() || null,
        estado: "pendiente",
      })
    );

    return res.status(201).json({
      message: "Tema añadido al tablero.",
      tema: {
        id: saved.id,
        titulo: saved.titulo,
        detalle: saved.detalle,
        estado: saved.estado,
        creadorId: saved.creadorId,
        creadoEn: saved.creadoEn,
      },
    });
  });

  router.patch("/api/tablero/:id", async (req, res) => {
    const usuario = await requireUsuario(req, res);
    if (!usuario) return;

    const id = Number(req.params.id);
    const repo = AppDataSource.getRepository(TemaTablero);
    const tema = await repo.findOne({ where: { id } });
    if (!tema || tema.parejaId !== usuario.parejaId) {
      return res.status(404).json({ message: "Tema no encontrado." });
    }

    const { estado } = req.body as { estado?: string };
    if (estado === "hablado" || estado === "pendiente") {
      tema.estado = estado;
    }
    await repo.save(tema);

    return res.json({
      message: "Tema actualizado.",
      tema: {
        id: tema.id,
        titulo: tema.titulo,
        detalle: tema.detalle,
        estado: tema.estado,
        creadorId: tema.creadorId,
        creadoEn: tema.creadoEn,
      },
    });
  });

  router.delete("/api/tablero/:id", async (req, res) => {
    const usuario = await requireUsuario(req, res);
    if (!usuario) return;

    const id = Number(req.params.id);
    const repo = AppDataSource.getRepository(TemaTablero);
    const tema = await repo.findOne({ where: { id } });
    if (!tema || tema.parejaId !== usuario.parejaId) {
      return res.status(404).json({ message: "Tema no encontrado." });
    }
    await repo.remove(tema);
    return res.json({ message: "Tema eliminado." });
  });

  // ---------- Librero (historial) ----------
  router.get("/api/librero", async (req, res) => {
    const usuario = await requireUsuario(req, res);
    if (!usuario) return;

    const pareja = await getParejaUsuario(usuario);
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(5, Number(req.query.limit) || 20));
    const tipo = String(req.query.tipo || "todos");

    const [cartas, peliculas, playlists, citas, albumes, temas] =
      await Promise.all([
      AppDataSource.getRepository(MensajeChat).find({
        where: [{ emisorId: usuario.id }, { receptorId: usuario.id }],
        order: { creadoEn: "DESC" },
        take: 100,
      }),
      AppDataSource.getRepository(RecomendacionPelicula).find({
        where: { parejaId: usuario.parejaId },
        order: { creadoEn: "DESC" },
        take: 100,
      }),
      AppDataSource.getRepository(Playlist).find({
        where: { parejaId: usuario.parejaId },
        order: { creadoEn: "DESC" },
        take: 100,
      }),
      AppDataSource.getRepository(CitaSalida).find({
        where: { parejaId: usuario.parejaId },
        order: { creadoEn: "DESC" },
        take: 100,
      }),
      AppDataSource.getRepository(AlbumFoto).find({
        where: { parejaId: usuario.parejaId },
        order: { creadoEn: "DESC" },
        take: 100,
      }),
      AppDataSource.getRepository(TemaTablero).find({
        where: { parejaId: usuario.parejaId },
        order: { creadoEn: "DESC" },
        take: 100,
      }),
    ]);

    type Item = {
      tipo: string;
      id: number;
      titulo: string;
      resumen: string;
      fecha: Date;
      autorId: number | null;
    };

    const items: Item[] = [];

    for (const c of cartas) {
      if (c.estado === "borrador" && c.emisorId !== usuario.id) continue;
      if (c.estado === "enviado" || c.emisorId === usuario.id) {
        items.push({
          tipo: "carta",
          id: c.id,
          titulo: c.titulo,
          resumen: c.contenido.slice(0, 120),
          fecha: c.creadoEn,
          autorId: c.emisorId,
        });
      }
    }
    for (const p of peliculas) {
      items.push({
        tipo: "pelicula",
        id: p.id,
        titulo: p.titulo,
        resumen: (p.sinopsis || "").slice(0, 120),
        fecha: p.creadoEn,
        autorId: p.recomendadoPorId,
      });
    }
    for (const p of playlists) {
      items.push({
        tipo: "playlist",
        id: p.id,
        titulo: p.titulo,
        resumen: p.categoria,
        fecha: p.creadoEn,
        autorId: p.creadorId,
      });
    }
    for (const c of citas) {
      items.push({
        tipo: "cita",
        id: c.id,
        titulo: c.titulo,
        resumen: (c.descripcion || "").slice(0, 120),
        fecha: c.creadoEn,
        autorId: c.proponenteId,
      });
    }
    for (const a of albumes) {
      if (a.esPrivado && a.ownerId !== usuario.id) continue;
      items.push({
        tipo: "album",
        id: a.id,
        titulo: a.titulo,
        resumen: a.esPrivado ? "Álbum privado" : "Álbum de pareja",
        fecha: a.creadoEn,
        autorId: a.ownerId,
      });
    }
    for (const t of temas) {
      items.push({
        tipo: "tablero",
        id: t.id,
        titulo: t.titulo,
        resumen: `${t.estado}${t.detalle ? ` · ${t.detalle.slice(0, 80)}` : ""}`,
        fecha: t.creadoEn,
        autorId: t.creadorId,
      });
    }

    const filtered =
      tipo === "todos" ? items : items.filter((item) => item.tipo === tipo);
    filtered.sort((a, b) => b.fecha.getTime() - a.fecha.getTime());

    const total = filtered.length;
    const start = (page - 1) * limit;
    const pageItems = filtered.slice(start, start + limit);

    return res.json({
      pareja: pareja ? { id: pareja.id, nombre: pareja.nombre } : null,
      page,
      limit,
      total,
      items: pageItems,
    });
  });

  return router;
}
