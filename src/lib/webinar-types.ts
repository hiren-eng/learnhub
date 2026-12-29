// Webinar DTOs — importable from "use client" components (no Prisma here).

import type { TopicDTO } from "@/lib/topic-types";

export interface WebinarHostDTO {
  id: string;
  name: string;
  image: string | null;
  headline: string | null;
}

export interface WebinarDTO {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  promise: string | null;
  /** ISO string — formatted at the edge so server and client agree. */
  startsAt: string;
  durationMins: number;
  hosts: WebinarHostDTO[];
  isFree: boolean;
  price: number;
  /** null = uncapped: no seats indicator, no urgency theatre. */
  capacity: number | null;
  registrationsCount: number;
  seatsLeft: number | null;
  isFull: boolean;
  /** True once the session's end time has passed. */
  isPast: boolean;
  /** A replay exists. Whether this viewer may watch it is `replayUrl`. */
  hasReplay: boolean;
  /** Populated only for viewers allowed to watch — members, never the public. */
  replayUrl: string | null;
  topics: TopicDTO[];
  ogImage: string | null;
}

export function formatSessionDate(iso: string, timeZone = "Asia/Kolkata"): string {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone,
  }).format(new Date(iso));
}

export function formatSessionTime(iso: string, timeZone = "Asia/Kolkata"): string {
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone,
    timeZoneName: "short",
  }).format(new Date(iso));
}

export function formatDuration(mins: number): string {
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h} hr` : `${h} hr ${m} min`;
}
