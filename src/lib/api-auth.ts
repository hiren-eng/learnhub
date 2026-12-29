import { NextResponse } from "next/server";
import type { Session } from "next-auth";
import { auth } from "@/lib/auth";

// Guard for instructor-level API routes (handoff §17 "Admin role guard").
// Returns the session when the caller is ADMIN or INSTRUCTOR, otherwise a
// ready-to-return error response.
export async function requireStaff(): Promise<
  { session: Session; error: null } | { session: null; error: NextResponse }
> {
  const session = await auth();
  if (!session?.user?.id) {
    return { session: null, error: NextResponse.json({ error: "Not signed in." }, { status: 401 }) };
  }
  const role = session.user.role ?? "STUDENT";
  if (role !== "ADMIN" && role !== "INSTRUCTOR") {
    return { session: null, error: NextResponse.json({ error: "Requires instructor access." }, { status: 403 }) };
  }
  return { session, error: null };
}

// Guard for any signed-in member (community routes). Mirrors requireStaff().
export async function requireUser(): Promise<
  { session: Session; error: null } | { session: null; error: NextResponse }
> {
  const session = await auth();
  if (!session?.user?.id) {
    return { session: null, error: NextResponse.json({ error: "Not signed in." }, { status: 401 }) };
  }
  return { session, error: null };
}
