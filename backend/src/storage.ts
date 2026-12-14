import fs from "fs/promises";
import path from "path";
import { del, put } from "@vercel/blob";

export type StoredObject = {
  key: string;
  size: number;
  url?: string;
};

function storageDriver() {
  return (process.env.STORAGE_DRIVER || "local").toLowerCase();
}

function localRoot() {
  return path.join(__dirname, "uploads", "objects");
}

async function ensureDir(dir: string) {
  await fs.mkdir(dir, { recursive: true });
}

function requireBlobToken() {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error(
      "BLOB_READ_WRITE_TOKEN es requerido con STORAGE_DRIVER=vercel-blob."
    );
  }
}

/**
 * Abstraction for local disk (dev) or Vercel Blob (prod).
 * Photos are encrypted before storage; served only via authenticated API.
 */
export async function putObject(
  key: string,
  data: Buffer,
  contentType = "application/octet-stream"
): Promise<StoredObject> {
  if (storageDriver() === "vercel-blob") {
    requireBlobToken();
    const blob = await put(key, data, {
      access: "public",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType,
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });
    return { key: blob.url, size: data.length, url: blob.url };
  }

  const fullPath = path.join(localRoot(), key);
  await ensureDir(path.dirname(fullPath));
  await fs.writeFile(fullPath, data);
  return { key, size: data.length };
}

export async function getObject(key: string): Promise<Buffer> {
  if (storageDriver() === "vercel-blob" || /^https?:\/\//i.test(key)) {
    const response = await fetch(key);
    if (!response.ok) {
      throw new Error("Objeto no encontrado en Blob.");
    }
    return Buffer.from(await response.arrayBuffer());
  }

  const fullPath = path.join(localRoot(), key);
  return fs.readFile(fullPath);
}

export async function deleteObject(key: string): Promise<void> {
  if (storageDriver() === "vercel-blob" || /^https?:\/\//i.test(key)) {
    requireBlobToken();
    try {
      await del(key, { token: process.env.BLOB_READ_WRITE_TOKEN });
    } catch {
      // ignore missing
    }
    return;
  }

  const fullPath = path.join(localRoot(), key);
  try {
    await fs.unlink(fullPath);
  } catch (error) {
    const err = error as NodeJS.ErrnoException;
    if (err.code !== "ENOENT") throw error;
  }
}

export function isBlobStorage() {
  return storageDriver() === "vercel-blob";
}
