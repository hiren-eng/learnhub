"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Award, Eye, Loader2, Plus, Star, Trash2 } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import {
  CERTIFICATE_PLACEHOLDERS,
  certificateSerial,
  formatIssuedDate,
  type IssuedCertificate,
  type TemplateRow,
} from "@/lib/certificates";
import { initials } from "@/lib/utils";
import styles from "./page.module.css";

const TONES = [styles.tone0, styles.tone1, styles.tone2, styles.tone3];

function toneClass(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return TONES[hash % TONES.length];
}

interface Draft {
  id: string | null;
  name: string;
  htmlBody: string;
}

export function CertificatesClient({
  templates,
  issued,
}: {
  templates: TemplateRow[];
  issued: IssuedCertificate[];
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (!draft) return;
    setBusy("save");
    setError(null);
    try {
      const url = draft.id
        ? `/api/admin/certificate-templates/${draft.id}`
        : "/api/admin/certificate-templates";
      const res = await fetch(url, {
        method: draft.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: draft.name.trim(), htmlBody: draft.htmlBody }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Could not save the template.");
        return;
      }
      setDraft(null);
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  async function makeDefault(id: string) {
    setBusy(id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/certificate-templates/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isDefault: true }),
      });
      if (res.ok) router.refresh();
      else setError("Could not set the default template.");
    } finally {
      setBusy(null);
    }
  }

  async function remove(id: string) {
    setBusy(id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/certificate-templates/${id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setConfirming(null);
        router.refresh();
      } else {
        setError(data.error ?? "Could not delete the template.");
        setConfirming(null);
      }
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      {error && <p className={styles.errorNotice} role="alert">{error}</p>}

      <Tabs defaultValue="templates">
        <TabsList>
          <TabsTrigger value="templates">Templates</TabsTrigger>
          <TabsTrigger value="issued">Issued</TabsTrigger>
        </TabsList>

        <TabsContent value="templates">
          {draft && (
            <section className={styles.editor}>
              <div className={styles.editorHead}>
                <h2 className={styles.editorTitle}>
                  {draft.id ? "Edit template" : "New template"}
                </h2>
              </div>
              <div className={styles.editorBody}>
                <div className={styles.field}>
                  <Label htmlFor="tplName">Template name</Label>
                  <Input
                    id="tplName"
                    value={draft.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                    placeholder="e.g. Classic"
                  />
                </div>
                <div className={styles.field}>
                  <Label htmlFor="tplHtml">Certificate HTML</Label>
                  <Textarea
                    id="tplHtml"
                    rows={10}
                    value={draft.htmlBody}
                    onChange={(e) => setDraft({ ...draft, htmlBody: e.target.value })}
                  />
                  <p className={styles.placeholderHint}>
                    Placeholders:{" "}
                    {CERTIFICATE_PLACEHOLDERS.map((p) => (
                      <code key={p} className={styles.placeholder}>{p}</code>
                    ))}
                  </p>
                </div>
              </div>
              <div className={styles.editorFooter}>
                <Button variant="ghost" onClick={() => setDraft(null)} disabled={busy === "save"}>
                  Cancel
                </Button>
                <Button onClick={save} disabled={busy === "save" || draft.name.trim().length < 2}>
                  {busy === "save" && <Loader2 className={styles.spin} />}
                  Save template
                </Button>
              </div>
            </section>
          )}

          <div className={styles.templatesGrid}>
            {templates.map((template) => (
              <div key={template.id} className={styles.templateCard}>
                <div className={[styles.preview, toneClass(template.id)].join(" ")}>
                  <div className={styles.previewBorder} />
                  <div className={styles.previewIconCircle}>
                    <Award />
                  </div>
                  <div className={styles.previewTitle}>Certificate of completion</div>
                  <div className={styles.previewSub}>This certifies that</div>
                </div>
                <div className={styles.templateBody}>
                  <div className={styles.templateInfo}>
                    <span className={styles.templateName}>{template.name}</span>
                    <span className={styles.templateUsage}>
                      Used {template.usedCount} time{template.usedCount === 1 ? "" : "s"}
                    </span>
                  </div>
                  {template.isDefault && <Badge variant="outline">Default</Badge>}
                </div>
                <div className={styles.templateFooter}>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setDraft({ id: template.id, name: template.name, htmlBody: template.htmlBody })
                    }
                  >
                    Edit
                  </Button>
                  <div className={styles.templateSpacer} />
                  {!template.isDefault && (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Make ${template.name} the default`}
                      title="Set as default"
                      disabled={busy === template.id}
                      onClick={() => makeDefault(template.id)}
                    >
                      <Star size={15} />
                    </Button>
                  )}
                  {confirming === template.id ? (
                    <span className={styles.confirmRow}>
                      <Button variant="danger" size="sm" onClick={() => remove(template.id)}>
                        Delete
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setConfirming(null)}>
                        Cancel
                      </Button>
                    </span>
                  ) : (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${template.name}`}
                      onClick={() => setConfirming(template.id)}
                    >
                      <Trash2 size={15} />
                    </Button>
                  )}
                </div>
              </div>
            ))}

            <button
              type="button"
              className={styles.addCard}
              onClick={() => setDraft({ id: null, name: "", htmlBody: "" })}
            >
              <span className={styles.addIcon}>
                <Plus size={18} />
              </span>
              <span className={styles.addLabel}>Create template</span>
            </button>
          </div>
        </TabsContent>

        <TabsContent value="issued">
          {issued.length === 0 ? (
            <div className={styles.emptyPanel}>
              <p className={styles.emptyTitle}>No certificates issued yet</p>
              <p className={styles.emptyHint}>
                Certificates are issued automatically when a learner completes every lesson in a course.
              </p>
            </div>
          ) : (
            <div className={styles.tableCard}>
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Certificate ID</th>
                      <th>Member</th>
                      <th>Course</th>
                      <th>Template</th>
                      <th>Issued</th>
                      <th aria-label="Actions" />
                    </tr>
                  </thead>
                  <tbody>
                    {issued.map((cert) => (
                      <tr key={cert.id}>
                        <td className={styles.certId}>{certificateSerial(cert.id)}</td>
                        <td>
                          <div className={styles.memberCell}>
                            <Avatar
                              src={cert.user.image ?? undefined}
                              initials={initials(cert.user.name)}
                              size="sm"
                            />
                            <span className={styles.memberName}>{cert.user.name}</span>
                          </div>
                        </td>
                        <td className={styles.courseCell}>{cert.course.title}</td>
                        <td className={styles.templateCell}>{cert.template.name}</td>
                        <td className={styles.issuedCell}>{formatIssuedDate(cert.issuedAt)}</td>
                        <td className={styles.actionsCell}>
                          <Link href={`/certificates/${cert.id}`} target="_blank">
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`View ${certificateSerial(cert.id)}`}
                            >
                              <Eye size={15} />
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </>
  );
}
