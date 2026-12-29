import { NextResponse } from "next/server";
import { requireViewer } from "@/lib/community-access";
import { saveUpload } from "@/lib/storage";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const { error } = await requireViewer();
  if (error) return error;
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
    const result = await saveUpload(file);
    if ("error" in result) return NextResponse.json({ error: result.error }, { status: 400 });
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    console.error("[upload] failed:", (err as Error).message);
    return NextResponse.json({ error: "Upload failed." }, { status: 500 });
  }
}
