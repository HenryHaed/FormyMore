import "reflect-metadata";
import path from "path";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import multer from "multer";
import { ILike } from "typeorm";
import { AppDataSource } from "./data-source";
import { entities } from "./entities";
import { Usuario } from "./entities/Usuario";
import { TransaccionToken } from "./entities/TransaccionToken";
import { MensajeChat } from "./entities/MensajeChat";
import {
  applyPassword,
  createAuthToken,
  getBearerToken,
  hashPassword,
  unsealPassword,
  verifyAuthToken,
  verifyPassword,
} from "./auth";
import { seedAuthUsers } from "./seed";
import { createCoupleFeatureRoutes } from "./routes/coupleFeatures";
import {
  generateVerificationCode,
  isSmtpConfigured,
  sendMail,
} from "./mail";
import {
  consumePasswordResetCode,
  savePasswordResetCode,
} from "./passwordReset";
import {
  ACUARIO_BLOB_PATH,
  ACUARIO_MAX_BYTES,
  acuarioUploadMode,
  replaceBlobAcuarioVideo,
  replaceLocalAcuarioVideo,
  resolveAcuarioVideoUrl,
  saveAcuarioVideoUrl,
} from "./acuario";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";

dotenv.config();

if (process.env.NODE_ENV === "production" && !process.env.AUTH_SECRET) {
  throw new Error("AUTH_SECRET es requerido en producción.");
}

const app = express();
const PORT = process.env.PORT || 3005;
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const uploadsDir = path.join(__dirname, "uploads");

let dbReady: Promise<void> | null = null;

async function ensureDatabase() {
  if (AppDataSource.isInitialized) return;
  if (!dbReady) {
    dbReady = AppDataSource.initialize()
      .then(async () => {
        await seedAuthUsers();
        const tableNames = AppDataSource.entityMetadatas
          .map((m) => m.tableName)
          .sort();
        console.log(
          "Database connected:",
          process.env.DB_DATABASE || process.env.DATABASE_URL ? "ok" : "FormyMore"
        );
        console.log(
          `Tables synced (${tableNames.length}):`,
          tableNames.join(", ")
        );
      })
      .catch((error) => {
        dbReady = null;
        throw error;
      });
  }
  await dbReady;
}

app.disable("x-powered-by");
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  if (!req.path.startsWith("/uploads")) {
    res.setHeader("Cache-Control", "no-store");
  }
  next();
});
app.use(
  cors({
    origin: (origin, callback) => {
      const allowedOrigins = (
        process.env.CORS_ORIGIN || "http://localhost:5175"
      )
        .split(",")
        .map((value) => value.trim());

      if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes("*")) {
        callback(null, true);
        return;
      }

      callback(new Error("Origen no permitido por CORS."));
    },
  })
);

app.use(async (_req, res, next) => {
  if (!process.env.VERCEL) {
    next();
    return;
  }
  try {
    await ensureDatabase();
    next();
  } catch (error) {
    console.error("Database init error:", error);
    res.status(500).json({ message: "Base de datos no disponible." });
  }
});
app.use(
  "/uploads",
  express.static(uploadsDir, {
    fallthrough: false,
    setHeaders(res) {
      res.setHeader("Cache-Control", "public, max-age=3600");
      res.setHeader("Accept-Ranges", "bytes");
    },
  })
);
app.use(express.json({ limit: "64kb" }));

const acuarioUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 30 * 1024 * 1024 },
  fileFilter(_req, file, cb) {
    if (!file.mimetype.startsWith("video/")) {
      cb(new Error("Solo se permiten videos (máx. 30 MB)."));
      return;
    }
    cb(null, true);
  },
});

function isLoginRateLimited(ip: string) {
  const now = Date.now();
  const attempt = loginAttempts.get(ip);

  if (!attempt || attempt.resetAt <= now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return false;
  }

  attempt.count += 1;
  return attempt.count > 8;
}

function getAuthPayload(req: express.Request) {
  const token = getBearerToken(req);
  return token ? verifyAuthToken(token) : null;
}

async function requireUsuario(req: express.Request, res: express.Response) {
  const payload = getAuthPayload(req);

  if (!payload) {
    res.status(401).json({ message: "Debes iniciar sesión." });
    return null;
  }

  const usuario = await AppDataSource.getRepository(Usuario).findOne({
    where: { id: payload.sub },
  });

  if (!usuario) {
    res.status(401).json({ message: "Sesión inválida o expirada." });
    return null;
  }

  return usuario;
}

async function getParejaUsuario(usuario: Usuario) {
  const usuariosPareja = await AppDataSource.getRepository(Usuario).find({
    where: { parejaId: usuario.parejaId },
    order: { id: "ASC" },
  });
  return usuariosPareja.find((otro) => otro.id !== usuario.id) || null;
}

function serializeMensaje(mensaje: MensajeChat) {
  return {
    id: mensaje.id,
    emisorId: mensaje.emisorId,
    receptorId: mensaje.receptorId,
    titulo: mensaje.titulo,
    contenido: mensaje.contenido,
    estado: mensaje.estado,
    leido: mensaje.leido,
    creadoEn: mensaje.creadoEn,
  };
}

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "formymore-backend",
    database: AppDataSource.isInitialized ? "connected" : "disconnected",
    entities: entities.length,
  });
});

app.post("/api/auth/login", async (req, res) => {
  const { username, password } = req.body as {
    username?: string;
    password?: string;
  };
  const ip = req.ip || "unknown";

  if (isLoginRateLimited(ip)) {
    return res.status(429).json({ message: "Demasiados intentos. Intenta más tarde." });
  }

  if (!username || !password) {
    return res.status(400).json({ message: "Usuario y contraseña son requeridos." });
  }

  const usuarioRepository = AppDataSource.getRepository(Usuario);
  const usuario = await usuarioRepository.findOne({
    where: [
      { nombre: ILike(username.trim()) },
      { correo: ILike(username.trim()) },
    ],
  });

  const dummyHash = hashPassword("invalid-password");
  const passwordMatches = verifyPassword(
    password,
    usuario?.contrasenaHash || dummyHash
  );

  if (!usuario || !passwordMatches) {
    return res.status(401).json({ message: "Usuario o contraseña incorrectos." });
  }

  loginAttempts.delete(ip);

  const token = createAuthToken({
    sub: usuario.id,
    nombre: usuario.nombre,
    correo: usuario.correo,
  });

  return res.json({
    token,
    user: {
      id: usuario.id,
      nombre: usuario.nombre,
      correo: usuario.correo,
      saldoTokens: usuario.saldoTokens,
      superTokens: usuario.superTokens,
    },
  });
});

app.get("/api/auth/me", async (req, res) => {
  const payload = getAuthPayload(req);

  if (!payload) {
    return res.status(401).json({ message: "Sesión inválida o expirada." });
  }

  const usuario = await AppDataSource.getRepository(Usuario).findOne({
    where: { id: payload.sub },
  });

  if (!usuario) {
    return res.status(401).json({ message: "Sesión inválida o expirada." });
  }

  return res.json({
    user: {
      id: usuario.id,
      nombre: usuario.nombre,
      correo: usuario.correo,
      saldoTokens: usuario.saldoTokens,
      superTokens: usuario.superTokens,
    },
  });
});

app.post("/api/tokens/assign", async (req, res) => {
  const payload = getAuthPayload(req);

  if (!payload) {
    return res.status(401).json({ message: "Debes iniciar sesión." });
  }

  const usuarioRepository = AppDataSource.getRepository(Usuario);
  const transaccionRepository = AppDataSource.getRepository(TransaccionToken);
  const emisor = await usuarioRepository.findOne({ where: { id: payload.sub } });

  if (!emisor) {
    return res.status(401).json({ message: "Sesión inválida o expirada." });
  }

  const usuariosPareja = await usuarioRepository.find({
    where: { parejaId: emisor.parejaId },
    order: { id: "ASC" },
  });
  const otroUsuario = usuariosPareja.find((usuario) => usuario.id !== emisor.id);

  if (!otroUsuario) {
    return res.status(400).json({ message: "No hay otro usuario para asignar tokens." });
  }

  otroUsuario.saldoTokens += 1;
  await usuarioRepository.save(otroUsuario);
  await transaccionRepository.save(
    transaccionRepository.create({
      emisorId: emisor.id,
      receptorId: otroUsuario.id,
      cantidad: 1,
      tipoTransaccion: "regalo",
      descripcion: `${emisor.nombre} asignó 1 token a ${otroUsuario.nombre}.`,
    })
  );

  return res.json({
    message: `Asignaste 1 token a ${otroUsuario.nombre}.`,
    user: {
      id: emisor.id,
      nombre: emisor.nombre,
      correo: emisor.correo,
      saldoTokens: emisor.saldoTokens,
      superTokens: emisor.superTokens,
    },
    recipient: {
      id: otroUsuario.id,
      nombre: otroUsuario.nombre,
      saldoTokens: otroUsuario.saldoTokens,
      superTokens: otroUsuario.superTokens,
    },
  });
});

app.post("/api/tokens/convert-super", async (req, res) => {
  const payload = getAuthPayload(req);

  if (!payload) {
    return res.status(401).json({ message: "Debes iniciar sesión." });
  }

  const usuarioRepository = AppDataSource.getRepository(Usuario);
  const usuario = await usuarioRepository.findOne({ where: { id: payload.sub } });

  if (!usuario) {
    return res.status(401).json({ message: "Sesión inválida o expirada." });
  }

  if (usuario.saldoTokens < 20) {
    return res.status(400).json({
      message: "Necesitas al menos 20 tokens para convertir 1 SuperToken.",
    });
  }

  usuario.saldoTokens -= 20;
  usuario.superTokens += 1;
  await usuarioRepository.save(usuario);

  return res.json({
    message: "Convertiste 20 tokens en 1 SuperToken.",
    user: {
      id: usuario.id,
      nombre: usuario.nombre,
      correo: usuario.correo,
      saldoTokens: usuario.saldoTokens,
      superTokens: usuario.superTokens,
    },
  });
});

app.get("/api/cartas", async (req, res) => {
  const usuario = await requireUsuario(req, res);
  if (!usuario) return;

  const pareja = await getParejaUsuario(usuario);
  if (!pareja) {
    return res.status(400).json({ message: "No hay pareja vinculada." });
  }

  const mensajeRepository = AppDataSource.getRepository(MensajeChat);
  const [propios, recibidos] = await Promise.all([
    mensajeRepository.find({
      where: { emisorId: usuario.id },
      order: { creadoEn: "DESC" },
    }),
    mensajeRepository.find({
      where: {
        receptorId: usuario.id,
        emisorId: pareja.id,
        estado: "enviado",
      },
      order: { creadoEn: "DESC" },
    }),
  ]);

  return res.json({
    pareja: { id: pareja.id, nombre: pareja.nombre },
    propios: propios.map(serializeMensaje),
    recibidos: recibidos.map(serializeMensaje),
  });
});

app.post("/api/cartas", async (req, res) => {
  const usuario = await requireUsuario(req, res);
  if (!usuario) return;

  const pareja = await getParejaUsuario(usuario);
  if (!pareja) {
    return res.status(400).json({ message: "No hay pareja vinculada." });
  }

  const { titulo, contenido, estado } = req.body as {
    titulo?: string;
    contenido?: string;
    estado?: string;
  };

  const estadoFinal = estado === "borrador" ? "borrador" : "enviado";
  const texto = typeof contenido === "string" ? contenido.trim() : "";
  const tituloFinal =
    typeof titulo === "string" && titulo.trim()
      ? titulo.trim().slice(0, 255)
      : "Sin título";

  if (!texto) {
    return res.status(400).json({ message: "El contenido de la carta es requerido." });
  }

  if (texto.length > 8000) {
    return res.status(400).json({ message: "La carta es demasiado larga." });
  }

  const mensajeRepository = AppDataSource.getRepository(MensajeChat);
  const mensaje = await mensajeRepository.save(
    mensajeRepository.create({
      emisorId: usuario.id,
      receptorId: pareja.id,
      titulo: tituloFinal,
      contenido: texto,
      estado: estadoFinal,
      leido: false,
    })
  );

  return res.status(201).json({
    message:
      estadoFinal === "borrador"
        ? "Borrador guardado."
        : `Carta enviada a ${pareja.nombre}.`,
    carta: serializeMensaje(mensaje),
  });
});

app.post("/api/auth/password/request-code", async (req, res) => {
  const { email, username } = req.body as { email?: string; username?: string };
  const lookup = (email || username || "").trim();
  if (!lookup) {
    return res.status(400).json({ message: "Indica tu correo o usuario." });
  }

  const usuario = await AppDataSource.getRepository(Usuario).findOne({
    where: [{ correo: ILike(lookup) }, { nombre: ILike(lookup) }],
  });

  // Misma respuesta para no filtrar usuarios existentes
  const generic = {
    message:
      "Si la cuenta existe, enviamos un código a tu correo. Revisa bandeja y spam.",
  };

  if (!usuario) {
    return res.json(generic);
  }

  if (!isSmtpConfigured()) {
    return res.status(503).json({
      message:
        "El correo SMTP no está configurado en el servidor. Avisa al administrador.",
    });
  }

  const code = generateVerificationCode();
  savePasswordResetCode(usuario.correo, usuario.id, code);

  try {
    await sendMail({
      to: usuario.correo,
      subject: "FormyMore · Código para cambiar contraseña",
      text: `Tu código es ${code}. Válido 15 minutos.`,
      html: `<p>Tu código de verificación es:</p><p style="font-size:24px;font-weight:bold;letter-spacing:4px">${code}</p><p>Válido 15 minutos.</p>`,
    });
  } catch (error) {
    console.error("SMTP error:", error);
    return res.status(502).json({
      message: "No se pudo enviar el correo. Revisa la configuración SMTP.",
    });
  }

  return res.json({
    ...generic,
    emailHint: usuario.correo.replace(/(.{2}).+(@.+)/, "$1***$2"),
  });
});

app.post("/api/auth/password/reset", async (req, res) => {
  const { email, username, code, newPassword } = req.body as {
    email?: string;
    username?: string;
    code?: string;
    newPassword?: string;
  };

  const lookup = (email || username || "").trim();
  if (!lookup || !code || !newPassword) {
    return res.status(400).json({
      message: "Correo/usuario, código y nueva contraseña son requeridos.",
    });
  }

  if (newPassword.length < 8) {
    return res.status(400).json({
      message: "La nueva contraseña debe tener al menos 8 caracteres.",
    });
  }

  const usuario = await AppDataSource.getRepository(Usuario).findOne({
    where: [{ correo: ILike(lookup) }, { nombre: ILike(lookup) }],
  });

  if (!usuario) {
    return res.status(400).json({ message: "Código inválido o expirado." });
  }

  const usuarioId = consumePasswordResetCode(usuario.correo, code);
  if (!usuarioId || usuarioId !== usuario.id) {
    return res.status(400).json({ message: "Código inválido o expirado." });
  }

  applyPassword(usuario, newPassword);
  await AppDataSource.getRepository(Usuario).save(usuario);

  return res.json({ message: "Contraseña actualizada. Ya puedes iniciar sesión." });
});

app.get("/api/settings/me", async (req, res) => {
  const usuario = await requireUsuario(req, res);
  if (!usuario) return;

  const pareja = await getParejaUsuario(usuario);
  const isSuperuser = usuario.nombre.toLowerCase() === "henry";
  return res.json({
    user: {
      id: usuario.id,
      nombre: usuario.nombre,
      correo: usuario.correo,
      saldoTokens: usuario.saldoTokens,
      superTokens: usuario.superTokens,
    },
    pareja: pareja
      ? { id: pareja.id, nombre: pareja.nombre, correo: pareja.correo }
      : null,
    smtpConfigured: isSmtpConfigured(),
    isSuperuser,
    acuarioUploadMode: acuarioUploadMode(),
  });
});

app.get("/api/acuario", async (req, res) => {
  const payload = getAuthPayload(req);
  let parejaId: number | null = null;
  if (payload) {
    const usuario = await AppDataSource.getRepository(Usuario).findOne({
      where: { id: payload.sub },
    });
    parejaId = usuario?.parejaId ?? null;
  }

  const proto = (req.headers["x-forwarded-proto"] as string) || req.protocol;
  const host = req.get("host") || `localhost:${PORT}`;
  const publicBase = process.env.PUBLIC_API_URL || `${proto}://${host}`;
  const resolved = await resolveAcuarioVideoUrl(parejaId, publicBase);
  const bust = Date.now();
  const sep = resolved.url.includes("?") ? "&" : "?";
  return res.json({
    url: `${resolved.url}${sep}v=${bust}`,
    storage: resolved.storage,
  });
});

app.post("/api/settings/superuser/reveal", async (req, res) => {
  const usuario = await requireUsuario(req, res);
  if (!usuario) return;

  if (usuario.nombre.toLowerCase() !== "henry") {
    return res.status(403).json({ message: "No autorizado." });
  }

  const { username, password } = req.body as {
    username?: string;
    password?: string;
  };

  if (!username?.trim() || !password) {
    return res.status(400).json({ message: "Usuario y contraseña requeridos." });
  }

  const matchesUser =
    username.trim().toLowerCase() === usuario.nombre.toLowerCase() ||
    username.trim().toLowerCase() === usuario.correo.toLowerCase();

  if (!matchesUser || !verifyPassword(password, usuario.contrasenaHash)) {
    return res.status(401).json({ message: "Credenciales incorrectas." });
  }

  const accounts = await AppDataSource.getRepository(Usuario).find({
    where: { parejaId: usuario.parejaId },
    order: { id: "ASC" },
  });

  const payload = accounts.map((account) => {
    let plain = "";
    try {
      plain = account.contrasenaVault
        ? unsealPassword(account.contrasenaVault)
        : "";
    } catch {
      plain = "";
    }
    return {
      nombre: account.nombre,
      correo: account.correo,
      password: plain || "(no disponible — vuelve a guardar la contraseña)",
    };
  });

  return res.json({ accounts: payload });
});

app.post("/api/settings/password/request-code", async (req, res) => {
  const usuario = await requireUsuario(req, res);
  if (!usuario) return;

  if (usuario.nombre.toLowerCase() === "henry") {
    return res.status(403).json({ message: "No autorizado." });
  }

  if (!isSmtpConfigured()) {
    return res.status(503).json({
      message:
        "SMTP no configurado. Añade SMTP_HOST, SMTP_USER y SMTP_PASS en el backend.",
    });
  }

  const code = generateVerificationCode();
  savePasswordResetCode(usuario.correo, usuario.id, code);

  try {
    await sendMail({
      to: usuario.correo,
      subject: "FormyMore · Código para cambiar contraseña",
      text: `Tu código es ${code}. Válido 15 minutos.`,
      html: `<p>Tu código de verificación es:</p><p style="font-size:24px;font-weight:bold;letter-spacing:4px">${code}</p><p>Válido 15 minutos.</p>`,
    });
  } catch (error) {
    console.error("SMTP error:", error);
    return res.status(502).json({ message: "No se pudo enviar el correo." });
  }

  return res.json({
    message: `Código enviado a ${usuario.correo.replace(/(.{2}).+(@.+)/, "$1***$2")}`,
  });
});

app.post("/api/settings/password/confirm", async (req, res) => {
  const usuario = await requireUsuario(req, res);
  if (!usuario) return;

  if (usuario.nombre.toLowerCase() === "henry") {
    return res.status(403).json({ message: "No autorizado." });
  }

  const { code, newPassword } = req.body as {
    code?: string;
    newPassword?: string;
  };

  if (!code || !newPassword) {
    return res.status(400).json({ message: "Código y nueva contraseña son requeridos." });
  }
  if (newPassword.length < 8) {
    return res.status(400).json({
      message: "La nueva contraseña debe tener al menos 8 caracteres.",
    });
  }

  const usuarioId = consumePasswordResetCode(usuario.correo, code);
  if (!usuarioId || usuarioId !== usuario.id) {
    return res.status(400).json({ message: "Código inválido o expirado." });
  }

  applyPassword(usuario, newPassword);
  await AppDataSource.getRepository(Usuario).save(usuario);

  return res.json({ message: "Contraseña actualizada." });
});

app.post(
  "/api/settings/acuario-video",
  (req, res, next) => {
    acuarioUpload.single("video")(req, res, (err) => {
      if (err) {
        return res.status(400).json({
          message:
            err.message ||
            "Video inválido. Máximo 30 MB y formato de video.",
        });
      }
      next();
    });
  },
  async (req, res) => {
    const usuario = await requireUsuario(req, res);
    if (!usuario) return;

    if (acuarioUploadMode() === "blob") {
      return res.status(400).json({
        message:
          "En producción sube el video con el modo Blob (cliente). Usa /api/settings/acuario-video/upload.",
        mode: "blob",
      });
    }

    const file = req.file;
    if (!file) {
      return res.status(400).json({ message: "Selecciona un video (máx. 30 MB)." });
    }

    try {
      // Reemplazo total: borra el mp4 anterior y escribe el nuevo (un solo archivo).
      await replaceLocalAcuarioVideo(file.buffer);
      await saveAcuarioVideoUrl(usuario.parejaId, null);
    } catch (error) {
      console.error("acuario video write error:", error);
      return res.status(500).json({ message: "No se pudo guardar el video." });
    }

    return res.json({
      message:
        "Video del acuario reemplazado. El anterior se eliminó para ahorrar espacio.",
      sizeMb: Number((file.size / (1024 * 1024)).toFixed(2)),
      mode: "local",
    });
  }
);

/** Client upload (Vercel Blob): token + callback. Reemplaza el mismo pathname. */
app.post("/api/settings/acuario-video/upload", async (req, res) => {
  const usuario = await requireUsuario(req, res);
  if (!usuario) return;

  if (acuarioUploadMode() !== "blob") {
    return res.status(400).json({
      message: "STORAGE_DRIVER no es vercel-blob.",
      mode: "local",
    });
  }

  const body = req.body as HandleUploadBody;
  try {
    const json = await handleUpload({
      body,
      request: req,
      token: process.env.BLOB_READ_WRITE_TOKEN,
      onBeforeGenerateToken: async () => ({
        allowedContentTypes: [
          "video/mp4",
          "video/webm",
          "video/quicktime",
          "video/*",
        ],
        maximumSizeInBytes: ACUARIO_MAX_BYTES,
        allowOverwrite: true,
        addRandomSuffix: false,
        cacheControlMaxAge: 60,
        tokenPayload: JSON.stringify({
          userId: usuario.id,
          parejaId: usuario.parejaId,
        }),
      }),
      onUploadCompleted: async ({ blob, tokenPayload }) => {
        let parejaId = usuario.parejaId;
        try {
          if (tokenPayload) {
            const parsed = JSON.parse(tokenPayload) as { parejaId?: number };
            if (parsed.parejaId) parejaId = parsed.parejaId;
          }
        } catch {
          // keep parejaId from session
        }
        await saveAcuarioVideoUrl(parejaId, blob.url);
      },
    });
    return res.json(json);
  } catch (error) {
    console.error("acuario blob upload error:", error);
    return res.status(400).json({
      message:
        error instanceof Error ? error.message : "No se pudo preparar la subida.",
    });
  }
});

/** Fallback server-side put a Blob (archivos pequeños / scripts). */
app.post(
  "/api/settings/acuario-video/blob",
  (req, res, next) => {
    acuarioUpload.single("video")(req, res, (err) => {
      if (err) {
        return res.status(400).json({
          message: err.message || "Video inválido. Máximo 30 MB.",
        });
      }
      next();
    });
  },
  async (req, res) => {
    const usuario = await requireUsuario(req, res);
    if (!usuario) return;
    if (acuarioUploadMode() !== "blob") {
      return res.status(400).json({ message: "Usa STORAGE_DRIVER=vercel-blob." });
    }
    const file = req.file;
    if (!file) {
      return res.status(400).json({ message: "Selecciona un video." });
    }
    try {
      const url = await replaceBlobAcuarioVideo(
        file.buffer,
        file.mimetype || "video/mp4"
      );
      await saveAcuarioVideoUrl(usuario.parejaId, url);
      return res.json({
        message:
          "Video del acuario reemplazado en Blob (un solo archivo, overwrite).",
        url,
        pathname: ACUARIO_BLOB_PATH,
        sizeMb: Number((file.size / (1024 * 1024)).toFixed(2)),
      });
    } catch (error) {
      console.error("acuario blob put error:", error);
      return res.status(500).json({ message: "No se pudo subir a Blob." });
    }
  }
);

app.get("/api/cartas/:id", async (req, res) => {
  const usuario = await requireUsuario(req, res);
  if (!usuario) return;

  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ message: "Carta inválida." });
  }

  const mensajeRepository = AppDataSource.getRepository(MensajeChat);
  const mensaje = await mensajeRepository.findOne({ where: { id } });

  if (!mensaje) {
    return res.status(404).json({ message: "Carta no encontrada." });
  }

  const esEmisor = mensaje.emisorId === usuario.id;
  const esReceptor =
    mensaje.receptorId === usuario.id && mensaje.estado === "enviado";

  if (!esEmisor && !esReceptor) {
    return res.status(403).json({ message: "No puedes ver esta carta." });
  }

  if (esReceptor && !mensaje.leido) {
    mensaje.leido = true;
    await mensajeRepository.save(mensaje);
  }

  return res.json({ carta: serializeMensaje(mensaje) });
});

app.use(
  createCoupleFeatureRoutes({
    requireUsuario,
    getParejaUsuario,
  })
);

export default app;

if (!process.env.VERCEL) {
  ensureDatabase()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
      });
    })
    .catch((error) => {
      console.error("Database connection error:", error);
      process.exit(1);
    });
}
