"use client";

import { Fragment, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, Check, CheckCircle2, Loader2, Mail, MessageCircle } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Select } from "@/components/ui/Select";
import styles from "./page.module.css";

type Channel = "EMAIL" | "WHATSAPP" | "PUSH";
type SendMode = "now" | "later" | "draft";

export interface AudienceOption {
  id: string;
  label: string;
  recipients: number;
}

interface ChannelOption {
  id: Channel;
  name: string;
  description: string;
  icon: LucideIcon;
}

const channelOptions: ChannelOption[] = [
  { id: "EMAIL", name: "Email", description: "Send rich emails via Resend", icon: Mail },
  { id: "WHATSAPP", name: "WhatsApp", description: "Direct messages via Twilio", icon: MessageCircle },
  { id: "PUSH", name: "Push", description: "In-app push notifications", icon: Bell },
];

const stepLabels = ["Channel", "Content", "Review"] as const;

export function NewCampaignWizard({ audiences }: { audiences: AudienceOption[] }) {
  const router = useRouter();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [done, setDone] = useState<{ sent: boolean; simulated: boolean; count: number } | null>(null);
  const [channel, setChannel] = useState<Channel | null>(null);
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [audienceId, setAudienceId] = useState(audiences[0]?.id ?? "all");
  const [sendMode, setSendMode] = useState<SendMode>("draft");
  const [scheduledAt, setScheduledAt] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const audience = audiences.find((a) => a.id === audienceId) ?? audiences[0];
  const selectedChannel = channelOptions.find((c) => c.id === channel);
  const ChannelIcon = selectedChannel?.icon;
  const contentValid = name.trim().length > 0 && body.trim().length > 0;

  async function submit() {
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          type: channel ?? "EMAIL",
          subject: subject.trim() || null,
          body: body.trim(),
          scheduledAt:
            sendMode === "later" && scheduledAt ? new Date(scheduledAt).toISOString() : null,
        }),
      });
      const created = await res.json();
      if (!res.ok) {
        setError(created.error ?? "Could not create the campaign.");
        return;
      }

      // "Send now" is a second call: creation and delivery stay separate so a
      // failed send still leaves the campaign saved.
      if (sendMode === "now") {
        const sendRes = await fetch(`/api/admin/campaigns/${created.id}/send`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ audience: audienceId }),
        });
        const sendData = await sendRes.json();
        if (!sendRes.ok) {
          setError(
            `${sendData.error ?? "Send failed."} The campaign was saved as a draft.`
          );
          return;
        }
        setDone({ sent: true, simulated: Boolean(sendData.simulated), count: sendData.sent });
      } else {
        setDone({ sent: false, simulated: false, count: audience?.recipients ?? 0 });
      }
      router.refresh();
    } catch {
      setError("Network error — nothing was created.");
    } finally {
      setPending(false);
    }
  }

  if (done) {
    return (
      <div className={styles.success}>
        <CheckCircle2 size={48} className={styles.successIcon} />
        <h2 className={styles.successTitle}>{done.sent ? "Campaign sent" : "Campaign saved"}</h2>
        <p className={styles.successText}>
          {done.sent
            ? done.simulated
              ? `Simulated delivery to ${done.count} recipient(s). Set RESEND_API_KEY to send for real.`
              : `Delivered to ${done.count} recipient(s).`
            : sendMode === "later"
              ? "Your campaign is scheduled."
              : "Your campaign has been saved as a draft."}
        </p>
        <Button onClick={() => router.push("/admin/campaigns")}>Back to campaigns</Button>
      </div>
    );
  }

  return (
    <div className={styles.wizard}>
      <div className={styles.stepper}>
        {stepLabels.map((label, index) => {
          const n = index + 1;
          const isActive = n === step;
          const isCompleted = n < step;
          return (
            <Fragment key={label}>
              {index > 0 && (
                <span className={[styles.connector, n <= step ? styles.connectorDone : ""].filter(Boolean).join(" ")} />
              )}
              <div className={[styles.step, isActive ? styles.stepActive : ""].filter(Boolean).join(" ")}>
                <span className={[styles.stepNum, isCompleted ? styles.stepNumDone : ""].filter(Boolean).join(" ")}>
                  {isCompleted ? <Check /> : n}
                </span>
                <span className={[styles.stepLabel, isActive ? styles.stepLabelActive : ""].filter(Boolean).join(" ")}>
                  {label}
                </span>
              </div>
            </Fragment>
          );
        })}
      </div>

      {error && <p className={styles.errorNotice} role="alert">{error}</p>}

      {step === 1 && (
        <>
          <div className={styles.channelGrid}>
            {channelOptions.map((option) => {
              const OptionIcon = option.icon;
              const isSelected = channel === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  className={[styles.channelCard, isSelected ? styles.channelCardSelected : ""].filter(Boolean).join(" ")}
                  onClick={() => setChannel(option.id)}
                  aria-pressed={isSelected}
                >
                  {isSelected && (
                    <span className={styles.selectedMark} aria-hidden>
                      <Check />
                    </span>
                  )}
                  <span className={styles.channelIcon}>
                    <OptionIcon />
                  </span>
                  <span className={styles.channelName}>{option.name}</span>
                  <span className={styles.channelDesc}>{option.description}</span>
                </button>
              );
            })}
          </div>
          {channel && channel !== "EMAIL" && (
            <p className={styles.channelHint}>
              Only email is delivered today — {channel === "WHATSAPP" ? "WhatsApp" : "Push"} campaigns
              are saved and counted, but not dispatched yet.
            </p>
          )}
          <div className={[styles.actions, styles.actionsEnd].join(" ")}>
            <Button disabled={channel === null} onClick={() => setStep(2)}>
              Next
            </Button>
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <section className={styles.section}>
            <div className={styles.sectionHead}>
              <h2 className={styles.sectionTitle}>Campaign content</h2>
            </div>
            <div className={styles.formStack}>
              <div className={styles.field}>
                <Label htmlFor="campaignName">Campaign name</Label>
                <Input
                  id="campaignName"
                  placeholder="e.g. July cohort launch"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              {channel === "EMAIL" && (
                <div className={styles.field}>
                  <Label htmlFor="campaignSubject">Subject</Label>
                  <Input
                    id="campaignSubject"
                    placeholder="e.g. Doors open — enroll before Friday"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                  />
                </div>
              )}
              <div className={styles.field}>
                <Label htmlFor="campaignBody">Message</Label>
                <Textarea
                  id="campaignBody"
                  rows={8}
                  placeholder="Write your message…"
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                />
              </div>
              <div className={styles.field}>
                <Label htmlFor="campaignAudience">Audience</Label>
                <Select id="campaignAudience" value={audienceId} onChange={(e) => setAudienceId(e.target.value)}>
                  {audiences.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </Select>
                <p className={styles.recipientsHint}>
                  {(audience?.recipients ?? 0).toLocaleString("en-US")} recipient
                  {audience?.recipients === 1 ? "" : "s"}
                </p>
              </div>
            </div>
          </section>
          <div className={styles.actions}>
            <Button variant="outline" onClick={() => setStep(1)}>
              Back
            </Button>
            <Button disabled={!contentValid} onClick={() => setStep(3)}>
              Next
            </Button>
          </div>
        </>
      )}

      {step === 3 && (
        <>
          <section className={styles.section}>
            <div className={styles.sectionHead}>
              <h2 className={styles.sectionTitle}>Review campaign</h2>
            </div>
            <div className={styles.summaryStack}>
              <div className={styles.summaryRow}>
                <span className={styles.summaryLabel}>Channel</span>
                <span className={styles.summaryValue}>
                  {selectedChannel && ChannelIcon && (
                    <span className={styles.channelValue}>
                      <span className={styles.miniIcon}>
                        <ChannelIcon />
                      </span>
                      {selectedChannel.name}
                    </span>
                  )}
                </span>
              </div>
              <div className={styles.summaryRow}>
                <span className={styles.summaryLabel}>Name</span>
                <span className={styles.summaryValue}>{name}</span>
              </div>
              {channel === "EMAIL" && (
                <div className={styles.summaryRow}>
                  <span className={styles.summaryLabel}>Subject</span>
                  <span className={styles.summaryValue}>{subject || name}</span>
                </div>
              )}
              <div className={styles.summaryRow}>
                <span className={styles.summaryLabel}>Audience</span>
                <span className={styles.summaryValue}>{audience?.label}</span>
              </div>
              <div className={styles.summaryRow}>
                <span className={styles.summaryLabel}>Recipients</span>
                <span className={[styles.summaryValue, styles.summaryNum].join(" ")}>
                  {(audience?.recipients ?? 0).toLocaleString("en-US")}
                </span>
              </div>
              <div className={styles.previewBlock}>
                <span className={styles.summaryLabel}>Message preview</span>
                <div className={styles.messagePreview}>{body}</div>
              </div>
            </div>
          </section>

          <section className={styles.section}>
            <div className={styles.sectionHead}>
              <h2 className={styles.sectionTitle}>Delivery</h2>
            </div>
            <div className={styles.formStack}>
              <label className={styles.radioRow}>
                <input type="radio" name="sendMode" checked={sendMode === "draft"} onChange={() => setSendMode("draft")} />
                <span className={styles.radioDot} />
                <span className={styles.radioText}>
                  <span className={styles.radioTitle}>Save as draft</span>
                  <span className={styles.radioDesc}>Keep it for later — nothing is sent.</span>
                </span>
              </label>
              <label className={styles.radioRow}>
                <input type="radio" name="sendMode" checked={sendMode === "now"} onChange={() => setSendMode("now")} />
                <span className={styles.radioDot} />
                <span className={styles.radioText}>
                  <span className={styles.radioTitle}>Send now</span>
                  <span className={styles.radioDesc}>Deliver to the selected audience immediately.</span>
                </span>
              </label>
              <label className={styles.radioRow}>
                <input type="radio" name="sendMode" checked={sendMode === "later"} onChange={() => setSendMode("later")} />
                <span className={styles.radioDot} />
                <span className={styles.radioText}>
                  <span className={styles.radioTitle}>Schedule for later</span>
                  <span className={styles.radioDesc}>Save it with a send date.</span>
                </span>
              </label>
              {sendMode === "later" && (
                <div className={styles.scheduleField}>
                  <Label htmlFor="scheduleAt">Send at</Label>
                  <Input
                    id="scheduleAt"
                    type="datetime-local"
                    value={scheduledAt}
                    onChange={(e) => setScheduledAt(e.target.value)}
                  />
                </div>
              )}
            </div>
          </section>

          <div className={styles.actions}>
            <Button variant="outline" onClick={() => setStep(2)} disabled={pending}>
              Back
            </Button>
            <Button onClick={submit} disabled={pending || !contentValid}>
              {pending && <Loader2 className={styles.spin} />}
              {sendMode === "now" ? "Send campaign" : "Save campaign"}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
