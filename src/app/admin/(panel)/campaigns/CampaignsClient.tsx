"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";
import {
  Bell,
  Loader2,
  Mail,
  MessageCircle,
  Send,
  Trash2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import type { CampaignRow } from "@/lib/campaigns";
import styles from "./page.module.css";

type BadgeVariant = ComponentProps<typeof Badge>["variant"];

const typeMeta: Record<string, { label: string; icon: LucideIcon }> = {
  EMAIL: { label: "Email", icon: Mail },
  WHATSAPP: { label: "WhatsApp", icon: MessageCircle },
  PUSH: { label: "Push", icon: Bell },
};

const statusMeta: Record<string, { label: string; variant: BadgeVariant }> = {
  DRAFT: { label: "Draft", variant: "default" },
  SCHEDULED: { label: "Scheduled", variant: "info" },
  SENT: { label: "Sent", variant: "success" },
  FAILED: { label: "Failed", variant: "danger" },
};

const dateFmt = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

function whenLabel(c: CampaignRow): string {
  const iso = c.sentAt ?? c.scheduledAt;
  return iso ? dateFmt.format(new Date(iso)) : "—";
}

interface TableProps {
list: CampaignRow[];
busy: string | null;
confirming: string | null;
onSend: (id: string) => void;
onDelete: (id: string) => void;
onConfirm: (id: string | null) => void;
}

function CampaignTable({ list, busy, confirming, onSend, onDelete, onConfirm }: TableProps) {
  if (list.length === 0) {
    return (
      <div className={styles.emptyPanel}>
        <p className={styles.emptyTitle}>No campaigns here yet</p>
        <p className={styles.emptyHint}>Create one to reach your members by email.</p>
      </div>
    );
  }
  return (
    <div className={styles.tableCard}>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Campaign</th>
              <th>Type</th>
              <th>Status</th>
              <th className={styles.thNum}>Recipients</th>
              <th className={styles.thNum}>Open rate</th>
              <th className={styles.thNum}>Click rate</th>
              <th>Date</th>
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {list.map((c) => {
              const meta = typeMeta[c.type] ?? typeMeta.EMAIL;
              const status = statusMeta[c.status] ?? statusMeta.DRAFT;
              const TypeIcon = meta.icon;
              const working = busy === c.id;
              return (
                <tr key={c.id}>
                  <td>
                    <div className={styles.campaignCell}>
                      <span className={styles.typeIcon}>
                        <TypeIcon />
                      </span>
                      <span className={styles.campaignText}>
                        <span className={styles.campaignName}>{c.name}</span>
                        <span className={styles.campaignSubject}>{c.subject ?? c.body.slice(0, 80)}</span>
                      </span>
                    </div>
                  </td>
                  <td>
                    <Badge variant="outline">{meta.label}</Badge>
                  </td>
                  <td>
                    <Badge variant={status.variant}>{status.label}</Badge>
                  </td>
                  <td className={styles.numCell}>{c.recipients.toLocaleString("en-US")}</td>
                  <td className={[styles.numCell, c.openRate === null ? styles.numMuted : ""].filter(Boolean).join(" ")}>
                    {c.openRate === null ? "—" : `${c.openRate}%`}
                  </td>
                  <td className={[styles.numCell, c.clickRate === null ? styles.numMuted : ""].filter(Boolean).join(" ")}>
                    {c.clickRate === null ? "—" : `${c.clickRate}%`}
                  </td>
                  <td className={styles.dateCell}>{whenLabel(c)}</td>
                  <td className={styles.actionCell}>
                    {confirming === c.id ? (
                      <span className={styles.confirmRow}>
                        <Button variant="danger" size="sm" disabled={working} onClick={() => onDelete(c.id)}>
                          Delete
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => onConfirm(null)}>
                          Cancel
                        </Button>
                      </span>
                    ) : (
                      <span className={styles.rowActions}>
                        {c.status !== "SENT" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={working}
                            onClick={() => onSend(c.id)}
                            aria-label={`Send ${c.name}`}
                          >
                            {working ? <Loader2 className={styles.spin} /> : <Send size={14} />}
                            Send
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete ${c.name}`}
                          onClick={() => onConfirm(c.id)}
                        >
                          <Trash2 size={15} />
                        </Button>
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function CampaignsClient({ initial }: { initial: CampaignRow[] }) {
  const router = useRouter();
  const [rows, setRows] = useState<CampaignRow[]>(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: "ok" | "bad"; text: string } | null>(null);

  // Re-sync when the server sends a fresh list (after router.refresh()).
  const [seen, setSeen] = useState(initial);
  if (seen !== initial) {
    setSeen(initial);
    setRows(initial);
  }

  const byType = useMemo(
    () => ({
      all: rows,
      EMAIL: rows.filter((r) => r.type === "EMAIL"),
      WHATSAPP: rows.filter((r) => r.type === "WHATSAPP"),
      PUSH: rows.filter((r) => r.type === "PUSH"),
    }),
    [rows]
  );

  async function send(id: string) {
    setBusy(id);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/campaigns/${id}/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audience: "all" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ tone: "bad", text: data.error ?? "Send failed." });
      } else {
        setMessage({
          tone: "ok",
          text: data.simulated
            ? `Simulated send to ${data.sent} recipient(s) — set RESEND_API_KEY to deliver for real.`
            : `Sent to ${data.sent} recipient(s).`,
        });
        router.refresh();
      }
    } catch {
      setMessage({ tone: "bad", text: "Network error — the campaign was not sent." });
    } finally {
      setBusy(null);
    }
  }

  async function remove(id: string) {
    setBusy(id);
    try {
      const res = await fetch(`/api/admin/campaigns/${id}`, { method: "DELETE" });
      if (res.ok) {
        setRows((prev) => prev.filter((r) => r.id !== id));
        setConfirming(null);
        router.refresh();
      } else {
        const data = await res.json().catch(() => ({}));
        setMessage({ tone: "bad", text: data.error ?? "Could not delete the campaign." });
      }
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      {message && (
        <p className={message.tone === "ok" ? styles.noticeOk : styles.noticeBad} role="status">
          {message.text}
        </p>
      )}

      <Tabs defaultValue="all">
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="email">Email</TabsTrigger>
          <TabsTrigger value="whatsapp">WhatsApp</TabsTrigger>
          <TabsTrigger value="push">Push</TabsTrigger>
        </TabsList>
        <TabsContent value="all" className={styles.tabPanel}>
          <CampaignTable list={byType.all} busy={busy} confirming={confirming}
            onSend={send} onDelete={remove} onConfirm={setConfirming} />
        </TabsContent>
        <TabsContent value="email" className={styles.tabPanel}>
          <CampaignTable list={byType.EMAIL} busy={busy} confirming={confirming}
            onSend={send} onDelete={remove} onConfirm={setConfirming} />
        </TabsContent>
        <TabsContent value="whatsapp" className={styles.tabPanel}>
          <CampaignTable list={byType.WHATSAPP} busy={busy} confirming={confirming}
            onSend={send} onDelete={remove} onConfirm={setConfirming} />
        </TabsContent>
        <TabsContent value="push" className={styles.tabPanel}>
          <CampaignTable list={byType.PUSH} busy={busy} confirming={confirming}
            onSend={send} onDelete={remove} onConfirm={setConfirming} />
        </TabsContent>
      </Tabs>
    </>
  );
}
