import { CreditCard, KeyRound, Mail, Radio } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import type { IntegrationStatus } from "@/lib/school-settings";
import styles from "./page.module.css";

interface Row {
  id: keyof IntegrationStatus;
  name: string;
  description: string;
  icon: LucideIcon;
  envVar: string;
}

const ROWS: Row[] = [
  { id: "razorpay", name: "Razorpay", description: "Take payment for memberships, paid courses and paid workshops.", icon: CreditCard, envVar: "RAZORPAY_KEY_ID" },
  { id: "resend", name: "Resend", description: "Transactional and campaign email delivery.", icon: Mail, envVar: "RESEND_API_KEY" },
  { id: "pusher", name: "Pusher", description: "Realtime chat and live notifications.", icon: Radio, envVar: "PUSHER_APP_ID" },
  { id: "google", name: "Google sign-in", description: "One-click sign in with a Google account.", icon: KeyRound, envVar: "GOOGLE_CLIENT_ID" },
];

/**
 * Connection state is derived from which environment variables are actually
 * set — computed on the server and passed down as booleans, so no key value
 * ever reaches the browser.
 */
export function IntegrationsPanel({ status }: { status: IntegrationStatus }) {
  return (
    <>
      <div className={styles.integrationList}>
        {ROWS.map((row) => {
          const Icon = row.icon;
          const connected = status[row.id];
          return (
            <div key={row.id} className={styles.integrationRow}>
              <span className={styles.integrationIcon} aria-hidden>
                <Icon size={16} />
              </span>
              <div className={styles.integrationBody}>
                <p className={styles.integrationName}>
                  {row.name}
                  <Badge variant={connected ? "success" : "outline"}>
                    {connected ? "Connected" : "Not connected"}
                  </Badge>
                </p>
                <p className={styles.mutedText}>{row.description}</p>
              </div>
              <div className={styles.integrationAction}>
                <code className={styles.envChip}>{row.envVar}</code>
              </div>
            </div>
          );
        })}
      </div>
      <p className={styles.panelNote}>
        Integrations are configured with environment variables on the server, then the app is
        restarted. Set the variable named beside a service to connect it.
      </p>
    </>
  );
}
