import { Award, CalendarCheck, FileText } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { getIssuedCertificates, getTemplates } from "@/lib/certificates";
import { CertificatesClient } from "./CertificatesClient";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export const metadata = { title: "Certificates — LearnHub" };

export default async function CertificatesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const { q, page } = await searchParams;
  const [templates, issued] = await Promise.all([
    getTemplates(),
    getIssuedCertificates({ q: q ?? null, page: Number(page ?? 1) || 1 }),
  ]);

  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);
  const thisMonth = issued.items.filter((c) => new Date(c.issuedAt) >= startOfMonth).length;

  const figures = [
    { label: "Templates", value: String(templates.length), Icon: FileText },
    { label: "Certificates issued", value: issued.total.toLocaleString("en-US"), Icon: Award },
    { label: "Issued this month", value: String(thisMonth), Icon: CalendarCheck },
  ];

  return (
    <div className={styles.page}>
      <Header
        title="Certificates"
        description="Issue and manage course completion certificates."
      />
      <div className={styles.content}>
        <div className={styles.figures}>
          {figures.map(({ label, value, Icon }) => (
            <div key={label} className={styles.figure}>
              <span className={styles.figureLabel}>
                <Icon />
                {label}
              </span>
              <span className={styles.figureValue}>{value}</span>
            </div>
          ))}
        </div>

        <CertificatesClient templates={templates} issued={issued.items} />
      </div>
    </div>
  );
}
