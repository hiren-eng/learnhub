import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

// Media storage behind a small driver interface (FRONTEND.md §10).
// `local` is implemented; `s3` / `r2` share the same contract and can be
// added without touching the upload route.

export interface StoredFile {
  url: string;
  type: "image" | "video";
  size: number;
  mime: string;
}

export interface StorageDriver {
  save(buffer: Buffer, opts: { ext: string; mime: string; kind: "image" | "video" }): Promise<{ url: string }>;
}

export const IMAGE_MIMES = new Set(["image/jpeg", "image/png", "image/gif", "image/webp", "image/avif"]);
export const VIDEO_MIMES = new Set(["video/mp4", "video/webm", "video/quicktime"]);
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

const EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/gif": "gif", "image/webp": "webp", "image/avif": "avif",
  "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov",
};

export function uploadRoot(): string {
  return path.resolve(process.cwd(), process.env.UPLOAD_DIR || "uploads");
}

const localDriver: StorageDriver = {
  async save(buffer, { ext }) {
    const now = new Date();
    const yyyy = String(now.getFullYear());
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dir = path.join(uploadRoot(), yyyy, mm);
    await mkdir(dir, { recursive: true });
    const name = `${randomUUID()}.${ext}`;
    await writeFile(path.join(dir, name), buffer);
    return { url: `/api/uploads/${yyyy}/${mm}/${name}` };
  },
};

function getDriver(): StorageDriver {
  const driver = process.env.STORAGE_DRIVER || "local";
  if (driver !== "local") {
    console.warn(`[storage] STORAGE_DRIVER=${driver} is not implemented yet — falling back to local.`);
  }
  return localDriver;
}

export function validateUpload(file: File): { ok: true; kind: "image" | "video"; ext: string } | { ok: false; error: string } {
  const mime = file.type;
  if (IMAGE_MIMES.has(mime)) {
    if (file.size > MAX_IMAGE_BYTES) return { ok: false, error: "Images must be 10 MB or smaller." };
    return { ok: true, kind: "image", ext: EXT_BY_MIME[mime] };
  }
  if (VIDEO_MIMES.has(mime)) {
    if (file.size > MAX_VIDEO_BYTES) return { ok: false, error: "Videos must be 50 MB or smaller." };
    return { ok: true, kind: "video", ext: EXT_BY_MIME[mime] };
  }
  return { ok: false, error: "Unsupported file type. Upload a JPG, PNG, GIF, WebP image or an MP4/WebM video." };
}

export async function saveUpload(file: File): Promise<StoredFile | { error: string }> {
  const v = validateUpload(file);
  if (!v.ok) return { error: v.error };
  const buffer = Buffer.from(await file.arrayBuffer());
  const { url } = await getDriver().save(buffer, { ext: v.ext, mime: file.type, kind: v.kind });
  return { url, type: v.kind, size: file.size, mime: file.type };
}

export const MIME_BY_EXT: Record<string, string> = Object.fromEntries(
  Object.entries(EXT_BY_MIME).map(([mime, ext]) => [ext, mime])
);
