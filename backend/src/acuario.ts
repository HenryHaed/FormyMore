import fs from "fs/promises";
import path from "path";
import { put } from "@vercel/blob";
import { AppDataSource } from "./data-source";
import { ConfiguracionHabitacion } from "./entities/ConfiguracionHabitacion";
import { isBlobStorage } from "./storage";

export const ACUARIO_BLOB_PATH = "acuario/acuario.mp4";
export const ACUARIO_MAX_BYTES = 30 * 1024 * 1024;

function uploadsDir() {
  return path.join(__dirname, "uploads");
}

export function localAcuarioPath() {
  return path.join(uploadsDir(), "acuario.mp4");
}

/** Reemplaza por completo el video local (borra el anterior y escribe el nuevo). */
export async function replaceLocalAcuarioVideo(data: Buffer) {
  const dir = uploadsDir();
  const target = localAcuarioPath();
  await fs.mkdir(dir, { recursive: true });
  try {
    await fs.unlink(target);
  } catch (error) {
    const err = error as NodeJS.ErrnoException;
    if (err.code !== "ENOENT") throw error;
  }
  await fs.writeFile(target, data);
}

/** Sube al mismo pathname en Blob (overwrite = un solo archivo, sin acumular). */
export async function replaceBlobAcuarioVideo(
  data: Buffer,
  contentType = "video/mp4"
) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error("BLOB_READ_WRITE_TOKEN no configurado.");
  }
  const blob = await put(ACUARIO_BLOB_PATH, data, {
    access: "public",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType,
    cacheControlMaxAge: 60,
    token: process.env.BLOB_READ_WRITE_TOKEN,
  });
  return blob.url;
}

export async function saveAcuarioVideoUrl(parejaId: number, url: string | null) {
  const repo = AppDataSource.getRepository(ConfiguracionHabitacion);
  let config = await repo.findOne({ where: { parejaId } });
  if (!config) {
    config = repo.create({
      parejaId,
      urlVideoAcuario: url,
    });
  } else {
    config.urlVideoAcuario = url;
  }
  await repo.save(config);
  return config;
}

export async function resolveAcuarioVideoUrl(
  parejaId: number | null,
  publicBaseUrl: string
): Promise<{ url: string; storage: "local" | "vercel-blob" }> {
  if (parejaId) {
    const config = await AppDataSource.getRepository(
      ConfiguracionHabitacion
    ).findOne({ where: { parejaId } });
    if (config?.urlVideoAcuario) {
      return { url: config.urlVideoAcuario, storage: "vercel-blob" };
    }
  }

  if (isBlobStorage()) {
    // Sin URL guardada aún: pathname fijo público (si existe en el store).
    const base = process.env.BLOB_PUBLIC_BASE_URL?.replace(/\/$/, "");
    if (base) {
      return {
        url: `${base}/${ACUARIO_BLOB_PATH}`,
        storage: "vercel-blob",
      };
    }
  }

  return {
    url: `${publicBaseUrl.replace(/\/$/, "")}/uploads/acuario.mp4`,
    storage: "local",
  };
}

export function acuarioUploadMode(): "local" | "blob" {
  return isBlobStorage() ? "blob" : "local";
}
