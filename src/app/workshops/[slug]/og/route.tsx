import { ImageResponse } from "next/og";
import { BRAND } from "@/lib/site-content";
import { getWebinarBySlug } from "@/lib/webinars";
import { formatSessionDate, formatSessionTime } from "@/lib/webinar-types";

export const runtime = "nodejs";

/* Per-workshop social preview, generated from the session's own details.
 *
 * These pages are shared into ads, WhatsApp and DMs, so a bare link has to look
 * like something. Used only when the webinar has no uploaded ogImage — see
 * generateMetadata in ../page.tsx.
 *
 * Paper-and-ink palette, hard-coded: the token values live in CSS custom
 * properties the satori renderer can't resolve. */

const PAPER = "#e8e4dd"; // --brand-paper
const INK = "#161412"; // --brand-ink
const MUTED = "#6e675f"; // --color-text-muted (light)
const EMBER = "#d2531f"; // --brand-rust

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const webinar = await getWebinarBySlug(slug);

  if (!webinar) {
    return new Response("Not found", { status: 404 });
  }

  const when = `${formatSessionDate(webinar.startsAt)} · ${formatSessionTime(webinar.startsAt)}`;
  const hosts = webinar.hosts.map((h) => h.name).join(" & ");

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: PAPER,
          padding: 72,
          borderTop: `14px solid ${EMBER}`,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div
            style={{
              display: "flex",
              fontSize: 22,
              letterSpacing: 4,
              textTransform: "uppercase",
              color: MUTED,
            }}
          >
            {BRAND.name} live workshop
          </div>
          <div
            style={{
              display: "flex",
              fontSize: webinar.title.length > 58 ? 56 : 68,
              lineHeight: 1.1,
              fontWeight: 700,
              color: INK,
            }}
          >
            {webinar.title}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", fontSize: 30, color: INK }}>{when}</div>
          {hosts && (
            <div style={{ display: "flex", fontSize: 26, color: MUTED }}>with {hosts}</div>
          )}
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
