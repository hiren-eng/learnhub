import { NextResponse } from "next/server";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { MIME_BY_EXT, uploadRoot } from "@/lib/storage";

export const runtime = "nodejs";

// Serves files written by the local storage driver. Files live outside
// `public/` because Next only serves public assets that existed at build time.
export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path: parts } = await params;
  if (!parts?.length || parts.some((p) => !/^[A-Za-z0-9._-]+$/.test(p) || p.includes(".."))) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  const filePath = path.join(uploadRoot(), ...parts);
  if (!filePath.startsWith(uploadRoot())) return NextResponse.json({ error: "Not found." }, { status: 404 });

  try {
    const info = await stat(filePath);
    if (!info.isFile()) throw new Error("not a file");
    const ext = path.extname(filePath).slice(1).toLowerCase();
    const stream = Readable.toWeb(createReadStream(filePath)) as ReadableStream;
    return new Response(stream, {
      headers: {
        "Content-Type": MIME_BY_EXT[ext] ?? "application/octet-stream",
        "Content-Length": String(info.size),
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
}
