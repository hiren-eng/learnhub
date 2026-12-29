import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import type { Privacy, SpaceMemberStatus, SpaceRole } from "@prisma/client";

// ─── Viewer ──────────────────────────────────────────────────────────────────

export interface Viewer {
  id: string;
  role: string;
  name: string;
  image: string | null;
}

export async function getViewer(): Promise<Viewer | null> {
  const session = await auth();
  if (!session?.user?.id) return null;
  return {
    id: session.user.id,
    role: session.user.role ?? "STUDENT",
    name: session.user.name ?? session.user.email ?? "Member",
    image: session.user.image ?? null,
  };
}

export async function requireViewer(): Promise<
  { viewer: Viewer; error: null } | { viewer: null; error: NextResponse }
> {
  const viewer = await getViewer();
  if (!viewer) {
    return { viewer: null, error: NextResponse.json({ error: "Not signed in." }, { status: 401 }) };
  }
  return { viewer, error: null };
}

export function isStaff(role?: string | null): boolean {
  return role === "ADMIN" || role === "INSTRUCTOR";
}

// ─── Space permissions (FRONTEND.md §8) ──────────────────────────────────────

export interface SpaceAccessInput {
  privacy: Privacy;
  isLocked: boolean;
}

export interface MembershipLite {
  role: SpaceRole;
  status: SpaceMemberStatus;
}

export async function getMembership(spaceId: string, userId: string): Promise<MembershipLite | null> {
  const m = await db.spaceMember.findUnique({
    where: { spaceId_userId: { spaceId, userId } },
    select: { role: true, status: true },
  });
  return m;
}

export function canViewSpace(space: SpaceAccessInput, membership: MembershipLite | null, viewer: Viewer | null): boolean {
  if (viewer && isStaff(viewer.role)) return true;
  if (membership?.status === "BLOCKED") return false;
  if (space.privacy === "PUBLIC") return true;
  return membership?.status === "APPROVED";
}

export function canModerateSpace(membership: MembershipLite | null, viewer: Viewer | null): boolean {
  if (!viewer) return false;
  if (isStaff(viewer.role)) return true;
  return membership?.status === "APPROVED" && membership.role === "MODERATOR";
}

export function canPostInSpace(space: SpaceAccessInput, membership: MembershipLite | null, viewer: Viewer | null): boolean {
  if (!viewer) return false;
  if (membership?.status === "BLOCKED") return false;
  if (canModerateSpace(membership, viewer)) return true;
  if (space.isLocked) return false;
  if (space.privacy === "PUBLIC") return true;
  return membership?.status === "APPROVED";
}

/** Space ids whose content the viewer may read (used to scope the home feed). */
export async function getVisibleSpaceIds(viewer: Viewer | null): Promise<string[]> {
  const spaces = await db.space.findMany({ select: { id: true, privacy: true } });
  if (viewer && isStaff(viewer.role)) return spaces.map((s) => s.id);
  const memberships = viewer
    ? await db.spaceMember.findMany({ where: { userId: viewer.id }, select: { spaceId: true, status: true } })
    : [];
  const approved = new Set(memberships.filter((m) => m.status === "APPROVED").map((m) => m.spaceId));
  const blocked = new Set(memberships.filter((m) => m.status === "BLOCKED").map((m) => m.spaceId));
  return spaces
    .filter((s) => !blocked.has(s.id) && (s.privacy === "PUBLIC" || approved.has(s.id)))
    .map((s) => s.id);
}

/** Space ids the viewer moderates (staff → every space). */
export async function getModeratedSpaceIds(viewer: Viewer | null): Promise<Set<string> | "all"> {
  if (!viewer) return new Set();
  if (isStaff(viewer.role)) return "all";
  const rows = await db.spaceMember.findMany({
    where: { userId: viewer.id, role: "MODERATOR", status: "APPROVED" },
    select: { spaceId: true },
  });
  return new Set(rows.map((r) => r.spaceId));
}
