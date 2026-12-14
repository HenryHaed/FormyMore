import fs from "fs/promises";
import path from "path";

export type StoredObject = {
  key: string;
  size: number;
};

function localRoot() {
  return path.join(__dirname, "uploads", "objects");
}

async function ensureDir(dir: string) {
  await fs.mkdir(dir, { recursive: true });
}

/**
 * Abstraction for local disk (dev) or Vercel Blob (prod later).
 * Private photos must never be exposed via public static URLs.
 */
export async function putObject(
  key: string,
  data: Buffer,
  _contentType?: string
): Promise<StoredObject> {
  const driver = process.env.STORAGE_DRIVER || "local";

  if (driver === "vercel-blob") {
    throw new Error(
      "STORAGE_DRIVER=vercel-blob aún no configurado. Usa local en desarrollo o añade @vercel/blob."
    );
  }

  const fullPath = path.join(localRoot(), key);
  await ensureDir(path.dirname(fullPath));
  await fs.writeFile(fullPath, data);
  return { key, size: data.length };
}

export async function getObject(key: string): Promise<Buffer> {
  const driver = process.env.STORAGE_DRIVER || "local";

  if (driver === "vercel-blob") {
    throw new Error("STORAGE_DRIVER=vercel-blob aún no configurado.");
  }

  const fullPath = path.join(localRoot(), key);
  return fs.readFile(fullPath);
}

export async function deleteObject(key: string): Promise<void> {
  const driver = process.env.STORAGE_DRIVER || "local";

  if (driver === "vercel-blob") {
    throw new Error("STORAGE_DRIVER=vercel-blob aún no configurado.");
  }

  const fullPath = path.join(localRoot(), key);
  try {
    await fs.unlink(fullPath);
  } catch (error) {
    const err = error as NodeJS.ErrnoException;
    if (err.code !== "ENOENT") throw error;
  }
}
