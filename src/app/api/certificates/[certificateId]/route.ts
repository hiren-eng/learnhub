import { NextResponse } from "next/server";
import { requireUser } from "@/lib/api-auth";
import { getCertificateFor } from "@/lib/certificates";

type Params = { params: Promise<{ certificateId: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { session, error } = await requireUser();
  if (error) return error;
  const { certificateId } = await params;

  // getCertificateFor returns null for both "missing" and "not yours", so a
  // certificate can't be probed for existence by a stranger.
  const cert = await getCertificateFor(certificateId, {
    id: session.user.id,
    role: session.user.role,
  });
  if (!cert) return NextResponse.json({ error: "Certificate not found." }, { status: 404 });
  return NextResponse.json(cert);
}
