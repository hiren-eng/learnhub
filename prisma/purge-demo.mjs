/* ═══════════════════════════════════════════════════════════════════════════
   Remove placeholder content from a database that already has it.

   Feedback §3: every invented member account and post has to be gone before any
   real traffic arrives — "empty/placeholder is not launch-ready state: real or
   genuinely empty, not fake." §1 says the same for the three placeholder
   courses.

   This deletes:
     · the demo member accounts (*.demo@learnhub.com) and everything they wrote
       — posts, comments, reactions, bookmarks, polls, DMs, notifications, points
     · the three placeholder courses and their curricula
     · any leftover demo enrolments those courses had

   It never touches a real account, a real post, or a course you created in the
   admin panel. Run with --dry to see the counts without deleting anything.

   Everything it is about to remove is written to backups/purge-<timestamp>.json
   first. The delete is irreversible; the snapshot is what makes it survivable.

     npm run purge:demo -- --dry             counts only, no file, no delete
     npm run purge:demo -- --snapshot-only   write the backup, delete nothing
     npm run purge:demo
   ═══════════════════════════════════════════════════════════════════════════ */
import "dotenv/config";
import { createInterface } from "node:readline/promises";
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { PrismaClient } from "@prisma/client";
import { deleteCommentTrees } from "./comment-trees.mjs";

const db = new PrismaClient();
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const DRY = process.argv.includes("--dry");
const YES = process.argv.includes("--yes");
/** Write the backup and stop — useful to keep a copy before anyone deletes. */
const SNAPSHOT_ONLY = process.argv.includes("--snapshot-only");

/** The accounts prisma/seed-demo.mjs creates. */
const DEMO_EMAIL_SUFFIX = ".demo@learnhub.com";

/** The three placeholder courses named in the feedback doc. */
const PLACEHOLDER_COURSE_SLUGS = [
  "complete-web-development-bootcamp",
  "ui-ux-design-fundamentals",
  "advanced-marketing-masterclass",
];

async function main() {
  const demoUsers = await db.user.findMany({
    where: { email: { endsWith: DEMO_EMAIL_SUFFIX } },
    select: { id: true, email: true, name: true },
  });
  const userIds = demoUsers.map((u) => u.id);

  const courses = await db.course.findMany({
    where: { slug: { in: PLACEHOLDER_COURSE_SLUGS } },
    select: { id: true, slug: true, title: true },
  });
  const courseIds = courses.map((c) => c.id);

  const posts = userIds.length
    ? await db.post.findMany({ where: { authorId: { in: userIds } }, select: { id: true } })
    : [];
  const postIds = posts.map((p) => p.id);

  console.log("Placeholder content found:");
  console.log(`  · ${demoUsers.length} demo member accounts${demoUsers.length ? ` — ${demoUsers.map((u) => u.name ?? u.email).join(", ")}` : ""}`);
  console.log(`  · ${postIds.length} posts by those accounts`);
  console.log(`  · ${courses.length} placeholder courses${courses.length ? ` — ${courses.map((c) => c.title).join(", ")}` : ""}`);

  if (demoUsers.length === 0 && courses.length === 0) {
    console.log("\n✅ Nothing to remove — this database is already clean.");
    return;
  }

  if (DRY) {
    console.log("\n(dry run — nothing was deleted)");
    return;
  }

  const snapshot = await writeSnapshot(userIds, courseIds, postIds);
  console.log(`\nSnapshot written: ${snapshot}`);

  if (SNAPSHOT_ONLY) {
    console.log("(--snapshot-only — nothing was deleted)");
    return;
  }

  if (!YES && process.stdin.isTTY) {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    const answer = await rl.question("\nDelete all of the above? This can't be undone. [y/N] ");
    rl.close();
    if (answer.trim().toLowerCase() !== "y") {
      console.log("Aborted — nothing was deleted.");
      return;
    }
  }

  // ── Content authored by demo members ──────────────────────────────────────
  if (userIds.length) {
    await db.notification.deleteMany({
      where: { OR: [{ userId: { in: userIds } }, { actorId: { in: userIds } }] },
    });

    const participations = await db.conversationParticipant.findMany({
      where: { userId: { in: userIds } },
      select: { conversationId: true },
    });
    const convIds = Array.from(new Set(participations.map((p) => p.conversationId)));
    if (convIds.length) {
      await db.message.deleteMany({ where: { conversationId: { in: convIds } } });
      await db.conversationParticipant.deleteMany({ where: { conversationId: { in: convIds } } });
      await db.conversation.deleteMany({ where: { id: { in: convIds } } });
    }

    if (postIds.length) {
      const polls = await db.poll.findMany({ where: { postId: { in: postIds } }, select: { id: true } });
      const pollIds = polls.map((p) => p.id);
      await db.pollVote.deleteMany({ where: { OR: [{ pollId: { in: pollIds } }, { userId: { in: userIds } }] } });
      await db.pollOption.deleteMany({ where: { pollId: { in: pollIds } } });
      await db.poll.deleteMany({ where: { id: { in: pollIds } } });
    }

    await db.commentLike.deleteMany({ where: { userId: { in: userIds } } });
    // Whole reply trees, leaf-first — a reply a real member left under a
    // placeholder comment has to go with it (see comment-trees.mjs).
    await deleteCommentTrees(db, {
      OR: [{ postId: { in: postIds } }, { authorId: { in: userIds } }],
    });

    await db.reaction.deleteMany({ where: { OR: [{ postId: { in: postIds } }, { userId: { in: userIds } }] } });
    await db.bookmark.deleteMany({ where: { OR: [{ postId: { in: postIds } }, { userId: { in: userIds } }] } });
    await db.post.deleteMany({ where: { id: { in: postIds } } });

    await db.pointEvent.deleteMany({ where: { userId: { in: userIds } } });
    await db.leaderboardEntry.deleteMany({ where: { userId: { in: userIds } } });
    await db.spaceMember.deleteMany({ where: { userId: { in: userIds } } });
    await db.lessonProgress.deleteMany({ where: { userId: { in: userIds } } });
    await db.enrollment.deleteMany({ where: { userId: { in: userIds } } });
    await db.certificate.deleteMany({ where: { userId: { in: userIds } } });
    // The accounts themselves last, so nothing above orphans mid-run.
    await db.user.deleteMany({ where: { id: { in: userIds } } });
  }

  // ── Placeholder courses ───────────────────────────────────────────────────
  if (courseIds.length) {
    const lessons = await db.lesson.findMany({
      where: { chapter: { courseId: { in: courseIds } } },
      select: { id: true },
    });
    const lessonIds = lessons.map((l) => l.id);
    if (lessonIds.length) {
      const discussions = await db.post.findMany({
        where: { lessonId: { in: lessonIds } },
        select: { id: true },
      });
      const discussionIds = discussions.map((p) => p.id);
      if (discussionIds.length) {
        await deleteCommentTrees(db, { postId: { in: discussionIds } });
        await db.reaction.deleteMany({ where: { postId: { in: discussionIds } } });
        await db.bookmark.deleteMany({ where: { postId: { in: discussionIds } } });
        await db.post.deleteMany({ where: { id: { in: discussionIds } } });
      }
      await db.lessonProgress.deleteMany({ where: { lessonId: { in: lessonIds } } });
    }
    await db.certificate.deleteMany({ where: { courseId: { in: courseIds } } });
    await db.enrollment.deleteMany({ where: { courseId: { in: courseIds } } });
    // Chapters cascade to lessons, quizzes and resources.
    await db.chapter.deleteMany({ where: { courseId: { in: courseIds } } });
    // Any topic pointing at one of these courses loses its deep link, not its row.
    await db.topic.updateMany({ where: { courseId: { in: courseIds } }, data: { courseId: null } });
    await db.course.deleteMany({ where: { id: { in: courseIds } } });
  }

  console.log("\n✅ Placeholder content removed. Run `npm run seed` to (re)create the launch structure.");
}

/**
 * Dumps every row the purge is about to touch to backups/, so a mistaken run can
 * be reconstructed. Written before the first delete, never after.
 */
async function writeSnapshot(userIds, courseIds, postIds) {
  const lessons = await db.lesson.findMany({
    where: { chapter: { courseId: { in: courseIds } } },
    select: { id: true },
  });
  const lessonIds = lessons.map((l) => l.id);

  const data = {
    takenAt: new Date().toISOString(),
    users: await db.user.findMany({ where: { id: { in: userIds } } }),
    courses: await db.course.findMany({ where: { id: { in: courseIds } } }),
    chapters: await db.chapter.findMany({ where: { courseId: { in: courseIds } } }),
    lessons: await db.lesson.findMany({ where: { id: { in: lessonIds } } }),
    posts: await db.post.findMany({
      where: { OR: [{ id: { in: postIds } }, { lessonId: { in: lessonIds } }] },
    }),
    comments: await db.comment.findMany({
      where: { OR: [{ postId: { in: postIds } }, { authorId: { in: userIds } }] },
    }),
    reactions: await db.reaction.findMany({
      where: { OR: [{ postId: { in: postIds } }, { userId: { in: userIds } }] },
    }),
    bookmarks: await db.bookmark.findMany({ where: { userId: { in: userIds } } }),
    polls: await db.poll.findMany({ where: { postId: { in: postIds } } }),
    notifications: await db.notification.findMany({
      where: { OR: [{ userId: { in: userIds } }, { actorId: { in: userIds } }] },
    }),
    pointEvents: await db.pointEvent.findMany({ where: { userId: { in: userIds } } }),
    leaderboardEntries: await db.leaderboardEntry.findMany({ where: { userId: { in: userIds } } }),
    spaceMembers: await db.spaceMember.findMany({ where: { userId: { in: userIds } } }),
    enrollments: await db.enrollment.findMany({
      where: { OR: [{ userId: { in: userIds } }, { courseId: { in: courseIds } }] },
    }),
    certificates: await db.certificate.findMany({
      where: { OR: [{ userId: { in: userIds } }, { courseId: { in: courseIds } }] },
    }),
  };

  const dir = resolve(ROOT, "backups");
  mkdirSync(dir, { recursive: true });
  const path = resolve(dir, `purge-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  writeFileSync(path, JSON.stringify(data, null, 2));
  return path.replace(`${ROOT}/`, "");
}

main()
  .catch((e) => {
    console.error("❌ Purge failed:", e.message);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
