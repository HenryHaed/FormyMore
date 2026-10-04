import "reflect-metadata";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { ILike } from "typeorm";
import { AppDataSource } from "./data-source";
import { entities } from "./entities";
import { Usuario } from "./entities/Usuario";
import { TransaccionToken } from "./entities/TransaccionToken";
import {
  createAuthToken,
  getBearerToken,
  hashPassword,
  verifyAuthToken,
  verifyPassword,
} from "./auth";
import { seedAuthUsers } from "./seed";

dotenv.config();

if (process.env.NODE_ENV === "production" && !process.env.AUTH_SECRET) {
  throw new Error("AUTH_SECRET es requerido en producción.");
}

const app = express();
const PORT = process.env.PORT || 3001;
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

app.disable("x-powered-by");
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Cache-Control", "no-store");
  next();
});
app.use(
  cors({
    origin: (origin, callback) => {
      const allowedOrigins = (
        process.env.CORS_ORIGIN || "http://localhost:5173,http://localhost:5174"
      )
        .split(",")
        .map((value) => value.trim());

      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error("Origen no permitido por CORS."));
    },
  })
);
app.use(express.json({ limit: "32kb" }));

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

AppDataSource.initialize()
  .then(async () => {
    await seedAuthUsers();
    const tableNames = AppDataSource.entityMetadatas.map((m) => m.tableName).sort();
    console.log("Database connected:", process.env.DB_DATABASE || "FormyMore");
    console.log(`Tables synced (${tableNames.length}):`, tableNames.join(", "));
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error("Database connection error:", error);
    process.exit(1);
  });
