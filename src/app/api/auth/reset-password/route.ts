import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { z } from "zod";

const schema = z.object({
  token:    z.string().min(32),
  password: z.string().min(8),
});

export async function POST(req: Request) {
  try {
    const { token, password } = schema.parse(await req.json());

    const record = await db.verificationToken.findUnique({ where: { token } });
    if (!record || record.expires < new Date()) {
      if (record) await db.verificationToken.delete({ where: { token } });
      return NextResponse.json(
        { error: "This reset link is invalid or has expired. Please request a new one." },
        { status: 400 }
      );
    }

    const hashed = await bcrypt.hash(password, 12);
    await db.user.update({
      where: { email: record.identifier },
      data: { password: hashed },
    });
    await db.verificationToken.deleteMany({ where: { identifier: record.identifier } });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
