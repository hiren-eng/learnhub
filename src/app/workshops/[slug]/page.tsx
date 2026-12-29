import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { BRAND } from "@/lib/site-content";
import { getWebinarBySlug } from "@/lib/webinars";
import { formatDuration, formatSessionDate, formatSessionTime } from "@/lib/webinar-types";
import { formatCurrency, initials } from "@/lib/utils";
import { getWorkshopContent } from "@/lib/workshop-content";
import { BrandStop } from "./BrandStop";
import { Countdown } from "./Countdown";
import { Photo } from "./Photo";
import { RegisterForm } from "./RegisterForm";
import { WorkshopSections } from "./WorkshopSections";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

/* One workshop, one URL — the destination for Meta/Instagram traffic.
 *
 * No navigation and no related links: the only thing to click is the register
 * form (feedback §6). The header answers "what, from whom, and when" beside the
 * form; the sections under it make the case, for workshops that have copy in
 * src/lib/workshop-content.ts.
 *
 * A workshop with copy but no published session still renders, with the date
 * marked as being set and no form, and stays out of search until it's real. */

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const webinar = await getWebinarBySlug(slug);
  const content = getWorkshopContent(slug);
  if (!webinar) {
    return content
      ? { title: `${content.title} — ${BRAND.name}`, description: content.promise, robots: { index: false } }
      : { title: `Workshop — ${BRAND.name}` };
  }

  const when = `${formatSessionDate(webinar.startsAt)} · ${formatSessionTime(webinar.startsAt)}`;
  const description = webinar.summary || webinar.promise || content?.promise || when;

  // Every workshop gets its own share preview: an uploaded image when there is
  // one, otherwise a generated card (see ./og/route.tsx) — a bare link in an
  // ad or a WhatsApp forward should still look like something.
  const image = webinar.ogImage ?? `/workshops/${webinar.slug}/og`;

  return {
    title: `${webinar.title} — ${when}`,
    description,
    alternates: { canonical: `/workshops/${webinar.slug}` },
    openGraph: {
      title: webinar.title,
      description,
      type: "website",
      url: `/workshops/${webinar.slug}`,
      images: [{ url: image, width: 1200, height: 630, alt: webinar.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: webinar.title,
      description,
      images: [image],
    },
  };
}

export default async function WorkshopPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ src?: string }>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const webinar = await getWebinarBySlug(slug);
  const content = getWorkshopContent(slug);
  if (!webinar && !content) notFound();

  const title = webinar?.title ?? content?.title ?? "";
  const promise = webinar?.promise || content?.promise;
  const isOpen = !!webinar && !webinar.isPast && !webinar.isFull;
  const filledPct =
    webinar?.capacity && webinar.capacity > 0
      ? Math.min(100, Math.round((webinar.registrationsCount / webinar.capacity) * 100))
      : null;

  // Beside the short "date is being set" panel the photo fills the gap under it;
  // once there's a form, the panel is tall and the gap is under the header.
  const photo = content?.photo && (
    <Photo
      photo={content.photo}
      sizes="(max-width: 860px) 100vw, 600px"
      priority
      className={styles.heroPhoto}
    />
  );

  return (
    <main>
      <div className={styles.hero}>
        <div className={styles.heroInner}>
          <header>
            <p className={styles.eyebrow}>{BRAND.name} live workshop</p>
            <h1 className={styles.title}><BrandStop text={title} /></h1>
            {promise && <p className={styles.promise}>{promise}</p>}

            {webinar && webinar.hosts.length > 0 && (
              <section className={styles.hosts} aria-label="Hosted by">
                {webinar.hosts.map((host) => (
                  <div key={host.id} className={styles.host}>
                    <Avatar src={host.image ?? undefined} initials={initials(host.name)} size="lg" />
                    <div className={styles.hostText}>
                      <p className={styles.hostName}>{host.name}</p>
                      {host.headline && <p className={styles.hostRole}>{host.headline}</p>}
                    </div>
                  </div>
                ))}
              </section>
            )}
            {webinar && photo}
          </header>

          <div>
            <div className={styles.panel} id="register">
              {webinar ? (
                <>
                  <p className={styles.when}>
                    <span className={styles.whenDate}>{formatSessionDate(webinar.startsAt)}</span>
                    <span>{formatSessionTime(webinar.startsAt)}</span>
                    <span>{formatDuration(webinar.durationMins)}</span>
                    {webinar.isFree ? (
                      <Badge variant="success">Free</Badge>
                    ) : (
                      <span className={styles.price}>{formatCurrency(webinar.price)}</span>
                    )}
                  </p>

                  {!webinar.isPast && <Countdown startsAt={webinar.startsAt} />}

                  {/* Urgency only where it's true: a capped session shows how full
                      it is, an uncapped one shows nothing. */}
                  {filledPct !== null && !webinar.isPast && (
                    <section className={styles.seats} aria-label="Seats remaining">
                      <p className={styles.seatsLine}>
                        <span className={styles.seatsCount}>
                          {webinar.registrationsCount}/{webinar.capacity}
                        </span>
                        <span>registered</span>
                      </p>
                      <div className={styles.seatsTrack}>
                        <div className={styles.seatsFill} style={{ width: `${filledPct}%` }} />
                      </div>
                    </section>
                  )}

                  {webinar.isPast ? (
                    <p className={styles.closed}>
                      This session has finished. The replay is in the member library.
                    </p>
                  ) : webinar.isFull ? (
                    <p className={styles.closed}>
                      Every seat is taken. Registration for this session is closed.
                    </p>
                  ) : (
                    <RegisterForm
                      slug={webinar.slug}
                      source={sp.src ?? null}
                      isFree={webinar.isFree}
                      price={webinar.price}
                    />
                  )}
                </>
              ) : (
                <>
                  <h2 className={styles.formTitle}>The date is being set</h2>
                  <p className={styles.pending}>
                    Join the community and you&apos;ll hear when registration opens.
                  </p>
                  <Link href="/community" className={styles.cta}>Go to the community</Link>
                </>
              )}
            </div>
            {!webinar && photo}
          </div>
        </div>
      </div>

      {content && <WorkshopSections content={content} />}

      {content?.closing && isOpen && (
        <section className={styles.closing}>
          <h2 className={styles.closingTitle}><BrandStop text={content.closing} /></h2>
          <a href="#register" className={styles.cta}>Save your seat</a>
        </section>
      )}
    </main>
  );
}
