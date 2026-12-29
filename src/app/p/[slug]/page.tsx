import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLandingPageBySlug, type Block } from "@/lib/landing-pages";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const page = await getLandingPageBySlug(slug);
  if (!page) return { title: "Page not found" };
  return {
    title: page.seoTitle || page.title,
    description: page.seoDesc ?? undefined,
    openGraph: {
      title: page.seoTitle || page.title,
      description: page.seoDesc ?? undefined,
    },
  };
}

/** Internal links stay client-side; anything external gets rel/target. */
function Cta({ href, label }: { href: string; label: string }) {
  const external = /^https?:\/\//i.test(href);
  if (external) {
    return (
      <a className={styles.cta} href={href} target="_blank" rel="noopener noreferrer">
        {label}
      </a>
    );
  }
  return (
    <Link className={styles.cta} href={href}>
      {label}
    </Link>
  );
}

function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case "hero":
      return (
        <section className={styles.hero}>
          <h1 className={styles.heroHeading}>{block.heading}</h1>
          {block.subheading && <p className={styles.heroSub}>{block.subheading}</p>}
          {block.ctaLabel && block.ctaHref && (
            <div className={styles.heroActions}>
              <Cta href={block.ctaHref} label={block.ctaLabel} />
            </div>
          )}
        </section>
      );

    case "text":
      return (
        <section className={styles.textBlock}>
          {block.body.split(/\n{2,}/).map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </section>
      );

    case "features":
      return (
        <section className={styles.features}>
          {block.items.map((item, i) => (
            <div key={i} className={styles.feature}>
              <span className={styles.featureIndex}>{String(i + 1).padStart(2, "0")}</span>
              <h2 className={styles.featureTitle}>{item.title}</h2>
              {item.body && <p className={styles.featureBody}>{item.body}</p>}
            </div>
          ))}
        </section>
      );

    case "cta":
      return (
        <section className={styles.ctaBlock}>
          <h2 className={styles.ctaHeading}>{block.heading}</h2>
          <Cta href={block.ctaHref} label={block.ctaLabel} />
        </section>
      );
  }
}

export default async function PublicLandingPage({ params }: Params) {
  const { slug } = await params;
  const page = await getLandingPageBySlug(slug);
  if (!page) notFound();

  return (
    <main className={styles.page}>
      <article className={styles.inner}>
        {page.content.blocks.length === 0 ? (
          <section className={styles.hero}>
            <h1 className={styles.heroHeading}>{page.title}</h1>
          </section>
        ) : (
          page.content.blocks.map((block, i) => <BlockView key={i} block={block} />)
        )}
      </article>

      <footer className={styles.footer}>
        <Link href="/courses" className={styles.footerLink}>
          LearnHub
        </Link>
      </footer>
    </main>
  );
}
