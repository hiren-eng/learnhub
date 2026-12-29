import { Header } from "@/components/layout/Header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import { getIntegrationStatus, getSchoolSettings } from "@/lib/school-settings";
import { DomainForm } from "./DomainForm";
import { GeneralForm } from "./GeneralForm";
import { IntegrationsPanel } from "./IntegrationsPanel";
import { NotificationsForm } from "./NotificationsForm";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export const metadata = { title: "Settings — LearnHub" };

export default async function SettingsPage() {
  const settings = await getSchoolSettings();
  const integrations = getIntegrationStatus();

  return (
    <div className={styles.page}>
      <Header title="Settings" description="Manage your school's configuration." />
      <div className={styles.content}>
        <Tabs defaultValue="general">
          <TabsList className={styles.tabsList}>
            <TabsTrigger value="general">General</TabsTrigger>
            <TabsTrigger value="domain">Domain</TabsTrigger>
            <TabsTrigger value="notifications">Notifications</TabsTrigger>
            <TabsTrigger value="integrations">Integrations</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
            <TabsTrigger value="billing">Billing</TabsTrigger>
          </TabsList>

          <TabsContent value="general" className={styles.tabPanel}>
            <GeneralForm settings={settings} />
          </TabsContent>

          <TabsContent value="domain" className={styles.tabPanel}>
            <DomainForm settings={settings} />
          </TabsContent>

          <TabsContent value="notifications" className={styles.tabPanel}>
            <NotificationsForm settings={settings} />
          </TabsContent>

          <TabsContent value="integrations" className={styles.tabPanel}>
            <IntegrationsPanel status={integrations} />
          </TabsContent>

          {/* Security and billing have no backing system yet. Rather than show
              a convincing but inert form, say plainly what's missing. */}
          <TabsContent value="security" className={styles.tabPanel}>
            <section className={styles.section}>
              <div className={styles.sectionHead}>
                <h2 className={styles.sectionTitle}>Security</h2>
              </div>
              <div className={styles.sectionBody}>
                <p className={styles.notConfigured}>Not set up yet.</p>
                <p className={styles.mutedText}>
                  Password changes, two-factor authentication and session management need
                  account-security endpoints that don&apos;t exist yet. Sign-in itself is handled by
                  NextAuth — members reset passwords from the sign-in page.
                </p>
              </div>
            </section>
          </TabsContent>

          <TabsContent value="billing" className={styles.tabPanel}>
            <section className={styles.section}>
              <div className={styles.sectionHead}>
                <h2 className={styles.sectionTitle}>Billing</h2>
              </div>
              <div className={styles.sectionBody}>
                <p className={styles.notConfigured}>Not set up yet.</p>
                <p className={styles.mutedText}>
                  There&apos;s no subscription for the school itself. Course payments from your
                  members run through Razorpay — connect it on the Integrations tab.
                </p>
              </div>
            </section>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
