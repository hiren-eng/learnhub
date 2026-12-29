"use client";

import type { Session } from "next-auth";
import { SessionProvider as NextAuthSessionProvider } from "next-auth/react";

// Pass the server's `auth()` result where a layout has it: useSession() then
// starts resolved, so the first HTML already carries the right nav CTAs.
export function SessionProvider({ children, session }: { children: React.ReactNode; session?: Session | null }) {
  return <NextAuthSessionProvider session={session}>{children}</NextAuthSessionProvider>;
}
