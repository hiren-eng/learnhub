import type { WorkshopContent } from "@/lib/workshop-content";
import { BrandStop } from "./BrandStop";
import { Photo } from "./Photo";
import styles from "./sections.module.css";

/* Everything below the register form: the case for turning up. Each section
 * renders only when the workshop has copy for it (src/lib/workshop-content.ts). */

export function WorkshopSections({ content }: { content: WorkshopContent }) {
  const { flow, statement, agenda, audience, takeaways } = content;

  return (
    <>
      {flow && (
        <section className={styles.section}>
          <div className={styles.inner}>
            <h2 className={styles.heading}><BrandStop text={flow.heading} /></h2>
            <ol className={styles.flow}>
              {flow.steps.map((step, i) => (
                <li key={step.title} className={styles.flowStep}>
                  <span className={styles.number} aria-hidden>{i + 1}</span>
                  <h3 className={styles.itemTitle}>{step.title}</h3>
                  <p className={styles.itemBody}>{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {statement && (
        <section className={`${styles.section} ${styles.band}`}>
          <div className={styles.inner}>
            <h2 className={styles.statement}><BrandStop text={statement.heading} /></h2>
            <dl className={styles.points}>
              {statement.points.map((point) => (
                <div key={point.label} className={styles.point}>
                  <dt className={styles.pointLabel}>{point.label}</dt>
                  <dd className={styles.pointBody}>{point.body}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      )}

      {agenda && (
        <section className={styles.section}>
          <div className={styles.inner}>
            <div className={agenda.photo && styles.split}>
              <div>
                <h2 className={styles.heading}><BrandStop text={agenda.heading} /></h2>
                {agenda.intro && <p className={styles.intro}>{agenda.intro}</p>}
              </div>
              {agenda.photo && <Photo photo={agenda.photo} sizes="(max-width: 860px) 100vw, 550px" />}
            </div>
            <ol className={styles.agenda}>
              {agenda.steps.map((step, i) => (
                <li key={step.title} className={styles.agendaStep}>
                  <span className={styles.number} aria-hidden>{i + 1}</span>
                  <div>
                    <h3 className={styles.itemTitle}>{step.title}</h3>
                    <p className={styles.itemBody}>{step.body}</p>
                  </div>
                  {step.live && (
                    <p className={styles.live}>
                      <span className={styles.liveTag}>Live demo</span>
                      {step.live}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {takeaways && (
        <section className={`${styles.section} ${styles.sunk}`}>
          <div className={styles.inner}>
            <h2 className={styles.heading}><BrandStop text={takeaways.heading} /></h2>
            {takeaways.intro && <p className={styles.intro}>{takeaways.intro}</p>}
            <ul className={styles.kit}>
              {takeaways.items.map((item) => (
                <li key={item.title} className={styles.ruled}>
                  <h3 className={styles.itemTitle}>{item.title}</h3>
                  <p className={styles.itemBody}>{item.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {audience && (
        <section className={styles.section}>
          <div className={styles.inner}>
            <div className={audience.photo && styles.split}>
              <h2 className={styles.heading}><BrandStop text={audience.heading} /></h2>
              {audience.photo && <Photo photo={audience.photo} sizes="(max-width: 860px) 100vw, 550px" />}
            </div>
            <div className={styles.audience}>
              {audience.groups.map((group) => (
                <div key={group.title} className={styles.ruled}>
                  <h3 className={styles.itemTitle}>{group.title}</h3>
                  <p className={styles.itemBody}>{group.body}</p>
                </div>
              ))}
            </div>
            {audience.note && <p className={styles.note}>{audience.note}</p>}
          </div>
        </section>
      )}
    </>
  );
}
