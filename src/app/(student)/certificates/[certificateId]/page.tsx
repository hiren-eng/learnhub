import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { auth } from "@/lib/auth";
import { certificateSerial, getCertificateFor } from "@/lib/certificates";
import { PrintButton } from "./PrintButton";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export default async function CertificatePage({
  params,
}: {
  params: Promise<{ certificateId: string }>;
}) {
  const session = await auth();
  const { certificateId } = await params;
  if (!session?.user?.id) redirect(`/login?callbackUrl=/certificates/${certificateId}`);

  const cert = await getCertificateFor(certificateId, {
    id: session.user.id,
    role: session.user.role,
  });
  // Missing and not-yours are the same answer, so a certificate can't be probed for.
  if (!cert) notFound();

  return (
    <div className={styles.page}>
      <div className={styles.toolbar}>
        <Link href="/certificates" className={styles.back}>
          <ArrowLeft />
          All certificates
        </Link>
        <span className={styles.serial}>{certificateSerial(cert.id)}</span>
        <PrintButton />
      </div>

      {/* Template HTML is authored by staff; the learner-supplied values inside
          it are escaped in renderCertificateHtml. */}
      <article
        className={styles.sheet}
        dangerouslySetInnerHTML={{ __html: cert.html }}
      />
    </div>
  );
}
