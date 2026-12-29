import NextAuth from "next-auth";
import { NextResponse } from "next/server";

// Next 16 proxy (replaces middleware.ts). Edge-safe NextAuth instance: no
// adapter or providers are needed just to decode the session JWT and gate
// protected routes.
const { auth } = NextAuth({
  session: { strategy: "jwt" },
  trustHost: true, // self-hosted behind nginx — host comes from the proxy headers
  pages: { signIn: "/login" },
  providers: [],
  callbacks: {
    session({ session, token }) {
      if (token) {
        session.user.id = (token.id as string) ?? session.user.id;
        session.user.role = token.role as string | undefined;
      }
      return session;
    },
  },
});

// Two separate front doors:
//
//   /admin            staff sign-in (public); the creator panel lives beneath it
//   /admin/**         ADMIN + INSTRUCTOR only
//   /login            member sign-in (public)
//   /community/**,
//   /my-learning,
//   /learn/**         any signed-in member
//
// `/community` is intentionally a member route: the community portal is for
// everyone, and staff moderate inside it (FRONTEND.md §1).

const ADMIN_LOGIN = "/admin";
const MEMBER_LOGIN = "/login";

function isStaff(role?: string) {
  return role === "ADMIN" || role === "INSTRUCTOR";
}

export default auth((req) => {
  const { nextUrl } = req;
  const path = nextUrl.pathname;
  const user = req.auth?.user;
  const role = user?.role ?? "STUDENT";

  // ── The admin sign-in page itself is public ──────────────────────────────
  if (path === ADMIN_LOGIN) {
    // Already signed in as staff? Skip the form.
    if (user && isStaff(role)) {
      return NextResponse.redirect(new URL("/admin/dashboard", nextUrl));
    }
    return NextResponse.next();
  }

  const isAdminArea = path.startsWith("/admin/");

  // ── Not signed in ────────────────────────────────────────────────────────
  if (!user) {
    const loginUrl = new URL(isAdminArea ? ADMIN_LOGIN : MEMBER_LOGIN, nextUrl);
    loginUrl.searchParams.set("callbackUrl", path + nextUrl.search);
    return NextResponse.redirect(loginUrl);
  }

  // ── Signed in, but not staff, inside the panel ───────────────────────────
  // Send them to the admin door with a reason rather than bouncing them
  // somewhere unrelated — they may simply need the other account.
  if (isAdminArea && !isStaff(role)) {
    const denied = new URL(ADMIN_LOGIN, nextUrl);
    denied.searchParams.set("error", "forbidden");
    return NextResponse.redirect(denied);
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/admin",
    "/admin/:path*",
    "/community",
    "/community/:path*",
    "/learn/:path*",
    "/my-learning",
  ],
};
