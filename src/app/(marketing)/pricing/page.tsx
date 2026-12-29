import type { Metadata } from "next";
import { Check } from "lucide-react";
import { FaqList } from "@/components/marketing/FaqList";
import { WinsStrip } from "@/components/marketing/WinsStrip";
import { AUDIT_TRIPWIRE_NOTE, BRAND, GUARANTEE } from "@/lib/site-content";
import { getPlans } from "@/lib/site";
import { formatCurrency } from "@/lib/utils";
import { JoinButton } from "./JoinButton";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Pricing — ${BRAND.name}`,
  description:
    "Two plans, the same access. The only difference is how long you want continued access to the courses, the community and every live session.",
};

/* Two plans, identical access — the offer is commitment length, not a feature
 * ladder (feedback §4). So:
 *   · the monthly equivalent sits next to every headline total, because that is
 *     the comparison that actually moves people to the longer term;
 *   · the shared features render from one list, so both columns are provably
 *     identical rather than two hand-maintained tables that can drift;
 *   · the 12-month bonus is the one visually distinct row, never a bullet
 *     buried among the rest.
 *
 * The highlight uses weight and a sunk ground, not the accent — ember is
 * reserved for the buttons (DESIGN.md §1). */

export default async function PricingPage() {
  const plans = await getPlans();
  const features = plans[0]?.features ?? [];
  const hasBonus = plans.some((p) => p.bonus);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Membership</p>
        <h1 className={styles.title}>Same access. You choose how long.</h1>
        <p className={styles.lead}>
          We update the courses weekly to monthly as search changes, so the offer isn&apos;t
          a tier — it&apos;s how long you want to keep receiving the updates. Nothing is
          feature-gated between the two plans.
        </p>
      </header>

      <section className={styles.plans} aria-label="Plans">
        {plans.map((plan) => (
          <article key={plan.name} className={styles.plan}>
            <h2 className={styles.planName}>{plan.name}</h2>

            <p className={styles.priceBlock}>
              <span className={styles.price}>{formatCurrency(plan.price)}</span>
              <span className={styles.monthly}>
                {formatCurrency(plan.monthlyEquivalent)}/month
              </span>
            </p>

            <JoinButton planId={plan.id} planName={plan.name} price={plan.price} />

            <ul className={styles.features}>
              {features.map((f) => (
                <li key={f} className={styles.feature}>
                  <Check />
                  {f}
                </li>
              ))}
            </ul>

            {/* One highlighted differentiator, or an explicit blank so the two
                columns still line up row for row. */}
            {hasBonus && (
              <div className={plan.bonus ? styles.bonus : styles.bonusEmpty}>
                {plan.bonus ? (
                  <>
                    <span className={styles.bonusLabel}>Only on this plan</span>
                    <span className={styles.bonusText}>{plan.bonus}</span>
                  </>
                ) : (
                  <span className={styles.bonusNone}>—</span>
                )}
              </div>
            )}
          </article>
        ))}
      </section>

      {/* Rendered only when there is a real policy to state (site-content.ts). */}
      {GUARANTEE && <p className={styles.guarantee}>{GUARANTEE}</p>}
      {AUDIT_TRIPWIRE_NOTE && <p className={styles.tripwire}>{AUDIT_TRIPWIRE_NOTE}</p>}

      <WinsStrip heading="What members are shipping" take={6} />

      <section className={styles.faq} aria-labelledby="pricing-faq">
        <h2 className={styles.sectionHead} id="pricing-faq">
          Before you decide
        </h2>
        <FaqList />
      </section>
    </div>
  );
}
