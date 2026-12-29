import { Badge } from "@/components/ui/Badge";

// Staff only (DESIGN.md §5) — members get no chip, which keeps rows quiet and
// makes the staff marker actually mean something. Muted variants only: role is
// not important enough to spend the accent on (§1).
const LABELS: Record<string, { label: string; variant: "default" | "outline" }> = {
  ADMIN: { label: "Admin", variant: "default" },
  INSTRUCTOR: { label: "Instructor", variant: "default" },
};

export function RoleBadge({ role, spaceRole, className }: { role: string; spaceRole?: string | null; className?: string }) {
  const meta = LABELS[role];
  if (meta) return <Badge variant={meta.variant} className={className}>{meta.label}</Badge>;
  if (spaceRole === "MODERATOR") return <Badge variant="outline" className={className}>Moderator</Badge>;
  return null;
}
