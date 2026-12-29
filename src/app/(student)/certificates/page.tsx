import Link from "next/link";
import { redirect } from "next/navigation";
import { Award } from "lucide-react";
import { auth } from "@/lib/auth";
import { certificateSerial, formatIssuedDate, getMyCertificates } from "@/lib/certificates";
import { Button } from "@/components/ui/Button";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export const metadata = { title: "My certificates — LearnHub" };

export default async function MyCertificatesPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/certificates");

  const certificates = await getMyCertificates(session.user.id);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Learning</p>
        <h1 className={styles.title}>My certificates</h1>
        <p className={styles.subtitle}>
          Every course you finish earns one. Open a certificate to print it or save it as a PDF.
        </p>
      </header>

      {certificates.length === 0 ? (
        <div className={styles.empty}>
          <Award className={styles.emptyIcon} />
          <p className={styles.emptyTitle}>No certificates yet</p>
          <p className={styles.emptyHint}>
            Finish every lesson in a course and your certificate appears here automatically.
          </p>
          <Link href="/courses">
            <Button variant="primary">Browse courses</Button>
          </Link>
        </div>
      ) : (
        <ul className={styles.list}>
          {certificates.map((cert) => (
            <li key={cert.id}>
              <Link href={`/certificates/${cert.id}`} className={styles.row}>
                <span className={styles.rowIcon}>
                  <Award />
                </span>
                <span className={styles.rowBody}>
                  <span className={styles.rowTitle}>{cert.course.title}</span>
                  <span className={styles.rowMeta}>
                    {certificateSerial(cert.id)} · issued {formatIssuedDate(cert.issuedAt)}
                  </span>
                </span>
                <span className={styles.rowAction}>View</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
