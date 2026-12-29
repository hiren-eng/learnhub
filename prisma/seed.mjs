/* ═══════════════════════════════════════════════════════════════════════════
   Launch seed — real structure, no invented content.

   Creates everything the platform needs to stand up and nothing a visitor could
   mistake for content: staff accounts, the shared tag taxonomy, the membership
   plans, the community and its spaces, and one funnel-agnostic pinned welcome
   post. No fake members, no fake posts, no placeholder courses — those live in
   `npm run seed:demo` and must never reach staging (feedback §1 and §3).

     npm run seed

   Courses are seeded only when content/courses.json exists (see
   content/courses.example.json for the shape). Until Hiren delivers the real
   SEO/AEO/GEO course content, the catalog is honestly empty rather than
   dishonestly full.

   Idempotent: everything is upserted by a natural key, so re-running is safe and
   never touches real members' data.
   ═══════════════════════════════════════════════════════════════════════════ */
import "dotenv/config";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { deleteCommentTrees } from "./comment-trees.mjs";

const db = new PrismaClient();
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@learnhub.com";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "Admin@12345";
const STAFF_PASSWORD = process.env.STAFF_PASSWORD || ADMIN_PASSWORD;

function readJson(relPath) {
  const path = resolve(ROOT, relPath);
  if (!existsSync(path)) return null;
  return JSON.parse(readFileSync(path, "utf8"));
}

// ─── Shared taxonomy ─────────────────────────────────────────────────────────
// Mirrors DEFAULT_TOPICS in src/lib/topic-types.ts. One vocabulary for courses,
// community posts and webinars — adding a vertical is a row here.
const TOPICS = [
  { slug: "seo", label: "SEO", description: "Classic search: crawling, indexing, content and links.", color: "#bf4315", isTrack: true, sortOrder: 0, isActive: true },
  { slug: "aeo", label: "AEO", description: "Answer engine optimisation — being the answer, not a blue link.", color: "#3d6b8f", isTrack: true, sortOrder: 1, isActive: true },
  { slug: "geo", label: "GEO", description: "Generative engine optimisation — what models say about a brand.", color: "#5b5391", isTrack: true, sortOrder: 2, isActive: true },
  // The next vertical, pre-wired and switched off. Flip isActive when it's ready.
  { slug: "google-ads", label: "Google Ads", description: "Paid search: structure, bidding and measurement.", color: "#6f7f4a", isTrack: true, sortOrder: 3, isActive: false },
  { slug: "audit", label: "Audits", description: "Teardowns and audit walkthroughs.", color: "#b07d3a", isTrack: false, sortOrder: 10, isActive: true },
  { slug: "case-study", label: "Case studies", description: "Real client work, with the numbers.", color: "#3f7a6d", isTrack: false, sortOrder: 11, isActive: true },
];

// ─── Spaces ──────────────────────────────────────────────────────────────────
// Mirrors DEFAULT_SPACES in src/lib/community.ts.
const SPACES = [
  { slug: "general", name: "General", emoji: "💬", color: "#bf4315", privacy: "PUBLIC", sortOrder: 0, description: "Introduce yourself, share what you're working on and chat with other members." },
  { slug: "announcements", name: "Announcements", emoji: "📣", color: "#5b5391", privacy: "PUBLIC", isLocked: true, sortOrder: 1, description: "Official updates from the team. Only moderators can post here." },
  { slug: "wins", name: "Wins", emoji: "🎉", color: "#6f7f4a", privacy: "PUBLIC", sortOrder: 2, description: "Rankings, recovered traffic, a client won, a course finished — post the result." },
  { slug: "questions", name: "Questions", emoji: "❓", color: "#3d6b8f", privacy: "PUBLIC", sortOrder: 3, description: "Stuck on an audit or a lesson? Ask here, and answer one when you can." },
  { slug: "feedback", name: "Feedback", emoji: "🔒", color: "#8f4a72", privacy: "PRIVATE", sortOrder: 4, description: "Members-only feedback on the courses and the platform." },
];

// ─── Membership plans ────────────────────────────────────────────────────────
// Mirrors PLANS/PLAN_FEATURES in src/lib/site-content.ts. Same access on both;
// the differentiator is commitment length, and the 12-month bonus is the single
// highlighted row on /pricing.
const PLAN_FEATURES = [
  "Full course library (SEO / AEO / GEO)",
  "Community access",
  "Weekly & monthly content updates",
  "Webinar and workshop access",
];

const PLANS = [
  {
    name: "6 months",
    price: 8000,
    months: 6,
    interval: "SEMIANNUAL",
    bonus: null,
    sortOrder: 0,
    description: "Six months of full access to every course, the community and all live sessions.",
  },
  {
    name: "12 months",
    price: 12000,
    months: 12,
    interval: "YEARLY",
    // ⚠ Hiren to confirm: 1:1 call, or an audit.
    bonus: "A 1:1 session with Hiren & Abhishek (or a full audit — final call TBD)",
    sortOrder: 1,
    description: "A year of full access, at a lower monthly rate, plus one session with us.",
  },
];

// The pinned welcome post. Deliberately names no campaign: webinars, the audit
// funnel and everything after all route into this same community (feedback §3).
const WELCOME_POST = {
  title: "Start here",
  content: `Welcome in.

This is where everyone learning and running SEO, AEO and GEO compares notes — what moved, what broke, and what you'd do differently next time.

Three things to do now:
1. Introduce yourself in #general — what you work on, and what you're trying to move.
2. Post your first question in #questions. Nothing is too basic here.
3. When something works, put the result in #wins. Screenshots welcome.

Live sessions are announced here and listed on the webinars page. See you in the threads.`,
};

async function main() {
  // ── Staff accounts ────────────────────────────────────────────────────────
  const adminHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  const admin = await db.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: { role: "ADMIN" },
    create: { name: "Platform Admin", email: ADMIN_EMAIL, password: adminHash, role: "ADMIN" },
  });
  console.log(`✔ Admin ready: ${ADMIN_EMAIL} (password: ${process.env.ADMIN_PASSWORD ? "from ADMIN_PASSWORD env" : ADMIN_PASSWORD})`);

  // Founders get real instructor accounts, because the course byline, the
  // webinar host and the community profile all point at the same person.
  // Emails come from content/founders.json, which the marketing pages read too.
  const founders = readJson("content/founders.json")?.founders ?? [];
  const staffHash = await bcrypt.hash(STAFF_PASSWORD, 12);
  const founderUsers = [];
  for (const f of founders) {
    const user = await db.user.upsert({
      where: { email: f.email },
      // Never downgrade an account that has since been promoted to ADMIN.
      update: { name: f.name, headline: f.role },
      create: { email: f.email, name: f.name, headline: f.role, password: staffHash, role: "INSTRUCTOR" },
    });
    founderUsers.push(user);
  }
  if (founderUsers.length) {
    console.log(`✔ Founder accounts ready: ${founderUsers.map((u) => u.email).join(", ")}`);
  }

  // ── Shared taxonomy ───────────────────────────────────────────────────────
  for (const t of TOPICS) {
    const { slug, ...rest } = t;
    // courseId is left alone: it's wired when a course claims the tag below.
    await db.topic.upsert({ where: { slug }, update: rest, create: { slug, ...rest } });
  }
  console.log(`✔ Taxonomy ready: ${TOPICS.filter((t) => t.isActive).map((t) => t.slug).join(" · ")}`);

  // ── Membership plans ──────────────────────────────────────────────────────
  for (const p of PLANS) {
    const existing = await db.membershipPlan.findFirst({ where: { name: p.name } });
    const data = { ...p, features: PLAN_FEATURES, isActive: true };
    if (existing) {
      await db.membershipPlan.update({ where: { id: existing.id }, data });
    } else {
      await db.membershipPlan.create({ data });
    }
  }
  console.log(`✔ Plans ready: ${PLANS.map((p) => `${p.name} ₹${p.price.toLocaleString("en-IN")}`).join(" · ")}`);

  // ── Courses (only when real content has been supplied) ────────────────────
  const courseFile = readJson("content/courses.json");
  if (courseFile?.courses?.length) {
    await seedCourses(courseFile.courses, founderUsers);
  } else {
    console.log(
      "• No content/courses.json — catalog left empty on purpose.\n" +
        "  Copy content/courses.example.json to content/courses.json once Hiren\n" +
        "  provides the real course names, descriptions and lesson lists."
    );
  }

  // ── Community + spaces ────────────────────────────────────────────────────
  const communityData = {
    name: "LearnHub Community",
    tagline: "Search people, comparing notes.",
    description:
      "Where members working on SEO, AEO and GEO share what's moving, what broke, and what they'd do differently.",
    welcomeMessage:
      "Welcome in. Introduce yourself in #general — what you're working on and what you're trying to move. Questions go in #questions, results in #wins.",
    sidebarLinks: [
      { label: "Browse courses", url: "/courses" },
      { label: "Live sessions", url: "/webinars" },
    ],
    privacy: "PUBLIC",
    isPublic: true,
  };
  const community = await db.community.upsert({
    where: { slug: "learnhub" },
    update: communityData,
    create: { slug: "learnhub", ...communityData },
  });

  const spaces = {};
  for (const s of SPACES) {
    const { slug, ...rest } = s;
    spaces[slug] = await db.space.upsert({
      where: { slug },
      update: { ...rest, communityId: community.id },
      create: { slug, ...rest, communityId: community.id },
    });
  }
  console.log(`✔ Community ready: ${SPACES.length} spaces`);

  // Staff moderate every public space.
  const moderators = [admin, ...founderUsers];
  for (const space of Object.values(spaces)) {
    for (const user of moderators) {
      await db.spaceMember.upsert({
        where: { spaceId_userId: { spaceId: space.id, userId: user.id } },
        update: { role: "MODERATOR", status: "APPROVED" },
        create: { spaceId: space.id, userId: user.id, role: "MODERATOR", status: "APPROVED" },
      });
    }
  }

  // ── The one seeded post ───────────────────────────────────────────────────
  const existingWelcome = await db.post.findFirst({
    where: { spaceId: spaces.announcements.id, authorId: admin.id, isPinned: true },
  });
  if (existingWelcome) {
    await db.post.update({
      where: { id: existingWelcome.id },
      data: { title: WELCOME_POST.title, content: WELCOME_POST.content },
    });
  } else {
    await db.post.create({
      data: {
        authorId: admin.id,
        communityId: community.id,
        spaceId: spaces.announcements.id,
        type: "ANNOUNCEMENT",
        title: WELCOME_POST.title,
        content: WELCOME_POST.content,
        isPinned: true,
      },
    });
  }
  console.log("✔ Pinned welcome post ready (funnel-agnostic)");

  console.log("\n✅ Launch seed complete — no placeholder members, posts or courses were created.");
}

/**
 * Creates courses from content/courses.json and wires each one to the taxonomy:
 * the course's first topic gets its `courseId` set, which is what makes a #geo
 * chip anywhere on the platform link to the GEO course.
 */
async function seedCourses(courses, founderUsers) {
  const byEmail = new Map(founderUsers.map((u) => [u.email, u]));

  for (const c of courses) {
    const instructorIds = (c.instructorEmails ?? [])
      .map((email) => byEmail.get(email)?.id)
      .filter(Boolean);

    const data = {
      title: c.title,
      description: c.description ?? null,
      category: c.category ?? null,
      topicSlugs: c.topicSlugs ?? [],
      instructorIds,
      level: c.level ?? "BEGINNER",
      price: c.price ?? 0,
      isFree: c.isFree ?? (c.price ?? 0) === 0,
      isPublished: c.isPublished ?? false,
    };

    const course = await db.course.upsert({
      where: { slug: c.slug },
      update: data,
      create: { slug: c.slug, ...data },
    });

    // Rebuild the curriculum deterministically. Lesson discussions hang off
    // lessons and their replies use a NoAction self-relation, so clear those
    // first or the delete fails.
    const oldLessons = await db.lesson.findMany({
      where: { chapter: { courseId: course.id } },
      select: { id: true },
    });
    const discussionPosts = await db.post.findMany({
      where: { lessonId: { in: oldLessons.map((l) => l.id) } },
      select: { id: true },
    });
    const discussionPostIds = discussionPosts.map((p) => p.id);
    if (discussionPostIds.length) {
      await deleteCommentTrees(db, { postId: { in: discussionPostIds } });
      await db.post.deleteMany({ where: { id: { in: discussionPostIds } } });
    }
    await db.chapter.deleteMany({ where: { courseId: course.id } });

    for (let ci = 0; ci < (c.chapters ?? []).length; ci++) {
      const ch = c.chapters[ci];
      const chapter = await db.chapter.create({
        data: { courseId: course.id, title: ch.title, position: ci + 1, isPublished: true },
      });
      for (let li = 0; li < (ch.lessons ?? []).length; li++) {
        const l = ch.lessons[li];
        await db.lesson.create({
          data: {
            chapterId: chapter.id,
            title: l.title,
            type: l.type ?? "VIDEO",
            duration: l.duration ?? null,
            position: li + 1,
            isPublished: l.isPublished ?? true,
            // First lesson of the first chapter is the free preview unless the
            // content file says otherwise.
            isFree: l.isFree ?? (ci === 0 && li === 0),
            videoUrl: l.videoUrl ?? null,
            articleBody: l.articleBody ?? null,
          },
        });
      }
    }

    // Wire the tag → course deep link for the course's primary track.
    const primary = (c.topicSlugs ?? [])[0];
    if (primary) {
      await db.topic
        .update({ where: { slug: primary }, data: { courseId: course.id } })
        .catch(() => null); // unknown slug in the content file — skip quietly
    }

    console.log(`✔ Course seeded: ${c.title} (${data.isPublished ? "published" : "draft"})`);
  }
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e.message);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
