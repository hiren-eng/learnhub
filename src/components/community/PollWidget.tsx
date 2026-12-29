"use client";

import { useState } from "react";
import { BarChart2, Check, Loader2 } from "lucide-react";
import type { PollDTO } from "@/lib/community-types";
import { timeAgo } from "@/lib/text";
import styles from "./PollWidget.module.css";

interface Props {
  poll: PollDTO;
  onChange?: (poll: PollDTO) => void;
}

function closesLabel(poll: PollDTO): string | null {
  if (!poll.closesAt) return null;
  if (poll.isClosed) return `Closed ${timeAgo(poll.closesAt)}`;
  const ms = new Date(poll.closesAt).getTime() - Date.now();
  const hours = Math.round(ms / 3600000);
  if (hours < 1) return "Closes in less than an hour";
  if (hours < 48) return `Closes in ${hours}h`;
  return `Closes in ${Math.round(hours / 24)} days`;
}

export function PollWidget({ poll: initial, onChange }: Props) {
  const [poll, setPoll] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [syncedInitial, setSyncedInitial] = useState(initial);
  if (initial !== syncedInitial) {
    setSyncedInitial(initial);
    setPoll(initial);
  }

  const showResults = poll.viewerOptionId !== null || poll.isClosed;

  const vote = async (optionId: string) => {
    if (poll.isClosed || busy || optionId === poll.viewerOptionId) return;
    setBusy(optionId);
    setError(null);
    try {
      const res = await fetch(`/api/community/polls/${poll.id}/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ optionId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not record your vote.");
      if (json) {
        setPoll(json as PollDTO);
        onChange?.(json as PollDTO);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const closes = closesLabel(poll);

  return (
    <div className={styles.poll}>
      <div className={styles.head}>
        <BarChart2 className={styles.headIcon} />
        <p className={styles.question}>{poll.question}</p>
      </div>
      <ul className={styles.options}>
        {poll.options.map((o) => {
          const pct = poll.totalVotes ? Math.round((o.votes / poll.totalVotes) * 100) : 0;
          const mine = o.id === poll.viewerOptionId;
          return (
            <li key={o.id}>
              <button
                type="button"
                className={[styles.option, showResults ? styles.optionResult : "", mine ? styles.optionMine : ""].filter(Boolean).join(" ")}
                onClick={() => vote(o.id)}
                disabled={poll.isClosed || busy !== null}
                aria-pressed={mine}
              >
                {showResults && <span className={styles.bar} style={{ width: `${pct}%` }} />}
                <span className={styles.optionLabel}>
                  <span className={styles.radio}>{mine ? <Check /> : busy === o.id ? <Loader2 className={styles.spin} /> : null}</span>
                  {o.text}
                </span>
                {showResults && <span className={styles.pct}>{pct}%</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <div className={styles.foot}>
        <span>{poll.totalVotes} {poll.totalVotes === 1 ? "vote" : "votes"}</span>
        {closes && <><span className={styles.dot}>·</span><span>{closes}</span></>}
        {!showResults && !poll.isClosed && <><span className={styles.dot}>·</span><span>Pick an option to see results</span></>}
        {showResults && !poll.isClosed && poll.viewerOptionId && <><span className={styles.dot}>·</span><span>Tap another option to change your vote</span></>}
      </div>
      {error && <p className={styles.error}>{error}</p>}
    </div>
  );
}
