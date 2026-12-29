import Link from "next/link";
import { CalendarClock, MailOpen, MousePointerClick, Plus, Send } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/Button";
import { getCampaignSummary, getCampaigns } from "@/lib/campaigns";
import { CampaignsClient } from "./CampaignsClient";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export const metadata = { title: "Campaigns — LearnHub" };

function pct(value: number | null): string {
  return value === null ? "—" : `${value}%`;
}

export default async function CampaignsPage() {
  const campaigns = await getCampaigns();
  const summary = await getCampaignSummary(campaigns);

  const figures = [
    { label: "Total sent", value: summary.totalSent.toLocaleString("en-US"), hint: "All campaigns", Icon: Send },
    { label: "Avg. open rate", value: pct(summary.avgOpenRate), hint: "Across sent campaigns", Icon: MailOpen },
    { label: "Avg. click rate", value: pct(summary.avgClickRate), hint: "Across sent campaigns", Icon: MousePointerClick },
    { label: "Scheduled", value: String(summary.scheduled), hint: `${summary.drafts} draft${summary.drafts === 1 ? "" : "s"}`, Icon: CalendarClock },
  ];

  return (
    <div className={styles.page}>
      <Header
        title="Campaigns"
        description="Email, WhatsApp and push campaigns."
        action={
          <Link href="/admin/campaigns/new">
            <Button>
              <Plus size={16} /> New campaign
            </Button>
          </Link>
        }
      />
      <div className={styles.content}>
        {/* Figures — one surface, hairline-divided, no tinted icon chips. */}
        <div className={styles.figures}>
          {figures.map(({ label, value, hint, Icon }) => (
            <div key={label} className={styles.figure}>
              <span className={styles.figureLabel}>
                <Icon />
                {label}
              </span>
              <span className={styles.figureValue}>{value}</span>
              <span className={styles.figureHint}>{hint}</span>
            </div>
          ))}
        </div>

        <CampaignsClient initial={campaigns} />
      </div>
    </div>
  );
}
