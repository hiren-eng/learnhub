import { NextResponse } from "next/server";
import crypto from "crypto";
import { db } from "@/lib/db";
import { z } from "zod";

const schema = z.object({
  email: z.string().email(),
});

const TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

export async function POST(req: Request) {
  try {
    const { email } = schema.parse(await req.json());

    const user = await db.user.findUnique({ where: { email } });
    // Always respond success so the endpoint can't be used to probe for accounts.
    if (user) {
      const token = crypto.randomBytes(32).toString("hex");
      await db.verificationToken.deleteMany({ where: { identifier: email } });
      await db.verificationToken.create({
        data: { identifier: email, token, expires: new Date(Date.now() + TOKEN_TTL_MS) },
      });

      const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
      const resetUrl = `${baseUrl}/reset-password?token=${token}`;

      const apiKey = process.env.RESEND_API_KEY;
      if (apiKey && !apiKey.includes("placeholder") && apiKey !== "re_xxxx") {
        const { Resend } = await import("resend");
        const resend = new Resend(apiKey);
        await resend.emails.send({
          from: process.env.EMAIL_FROM ?? "LearnHub <onboarding@resend.dev>",
          to: email,
          subject: "Reset your LearnHub password",
          html: `
            <p>Hi${user.name ? ` ${user.name}` : ""},</p>
            <p>We received a request to reset your LearnHub password. This link expires in 1 hour:</p>
            <p><a href="${resetUrl}">Reset your password</a></p>
            <p>If you didn't request this, you can safely ignore this email.</p>
          `,
        });
      } else {
        // Resend not configured yet — surface the link in server logs (pm2 logs learnhub)
        console.log(`[password-reset] Reset link for ${email}: ${resetUrl}`);
      }
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
