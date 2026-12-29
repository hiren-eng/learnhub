/* ═══════════════════════════════════════════════════════════════════════════
   LOCAL DEVELOPMENT ONLY — never run this against staging or production.
   ═══════════════════════════════════════════════════════════════════════════

   Creates invented people (Aarav Sharma, Emily Chen, …) and generic tech/design
   courses that have nothing to do with what we teach. That content must not be
   what a reviewer or a real visitor sees, so it is no longer part of `npm run
   seed` — the launch seed (prisma/seed.mjs) creates only real structure.

   Use this to get a populated UI while building. To clear it out of a database
   that already has it: `npm run purge:demo`.

     npm run seed:demo

   Idempotent: members and courses are upserted by email/slug, and demo
   community content is wiped and recreated on each run. Real users' data is
   never touched.
   ═══════════════════════════════════════════════════════════════════════════ */

import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

// A demo dataset in production is a trust problem, not a convenience. Require an
// explicit override rather than trusting the caller to have read the banner.
if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO_SEED !== "1") {
  console.error(
    "\u274c Refusing to seed demo data with NODE_ENV=production.\n" +
      "   Run `npm run seed` for the launch seed, or set ALLOW_DEMO_SEED=1 if you\n" +
      "   genuinely mean to put placeholder members and courses in this database."
  );
  process.exit(1);
}


const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@learnhub.com";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "Admin@12345";

const SAMPLE_VIDEOS = [
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
];

const ARTICLE = (title) => `Welcome to "${title}".

In this lesson we break the topic down into practical, bite-sized steps you can apply immediately. Read through each section carefully, and don't rush — mastery comes from understanding, not speed.

Key takeaways:
1. Start with the fundamentals and build up gradually.
2. Practice each concept with a small, real project.
3. Revisit earlier lessons whenever something feels unclear.

When you're done reading, mark the lesson complete and continue to the next one. You can always come back later — your progress is saved automatically.`;

const COURSES = [
  {
    slug: "complete-web-development-bootcamp",
    title: "Complete Web Development Bootcamp",
    description:
      "Go from zero to full-stack developer. HTML, CSS, JavaScript, React and Node — with hands-on projects in every module.",
    category: "Development",
    level: "BEGINNER",
    price: 0,
    isFree: true,
    chapters: [
      {
        title: "Getting Started",
        lessons: [
          { title: "Welcome to the Bootcamp", type: "VIDEO", duration: 6 },
          { title: "How the Web Works", type: "ARTICLE", duration: 8 },
          { title: "Setting Up Your Tools", type: "VIDEO", duration: 12 },
        ],
      },
      {
        title: "HTML & CSS Foundations",
        lessons: [
          { title: "HTML Structure and Semantics", type: "VIDEO", duration: 18 },
          { title: "CSS Selectors and the Box Model", type: "ARTICLE", duration: 15 },
          { title: "Build Your First Web Page", type: "VIDEO", duration: 25 },
          {
            title: "Check Your Knowledge: HTML & CSS",
            type: "QUIZ",
            duration: 10,
            quiz: [
              {
                text: "Which HTML element is the correct container for the most important heading on a page?",
                options: ["<header>", "<h1>", "<title>", "<head>"],
                correctAnswer: 1,
                explanation: "<h1> marks the top-level heading in the document body.",
              },
              {
                text: "In the CSS box model, which property adds space INSIDE the element's border?",
                options: ["margin", "gap", "padding", "outline"],
                correctAnswer: 2,
                explanation: "Padding is inside the border; margin is outside it.",
              },
              {
                text: "Which selector targets an element with class=\"card\"?",
                options: ["#card", "card", "*card", ".card"],
                correctAnswer: 3,
                explanation: "Class selectors are prefixed with a dot.",
              },
            ],
          },
        ],
      },
      {
        title: "JavaScript Essentials",
        lessons: [
          { title: "Variables, Types and Functions", type: "VIDEO", duration: 22 },
          { title: "DOM Manipulation in Practice", type: "VIDEO", duration: 20 },
          { title: "Mini Project: Interactive To-Do List", type: "ARTICLE", duration: 30 },
        ],
      },
    ],
  },
  {
    slug: "ui-ux-design-fundamentals",
    title: "UI/UX Design Fundamentals",
    description:
      "Learn the principles behind beautiful, usable interfaces: layout, typography, color and user research — no design background needed.",
    category: "Design",
    level: "BEGINNER",
    price: 0,
    isFree: true,
    chapters: [
      {
        title: "Design Thinking",
        lessons: [
          { title: "What Makes Good Design?", type: "VIDEO", duration: 9 },
          { title: "Understanding Your Users", type: "ARTICLE", duration: 12 },
        ],
      },
      {
        title: "Visual Design Principles",
        lessons: [
          { title: "Layout, Spacing and Hierarchy", type: "VIDEO", duration: 16 },
          { title: "Typography that Works", type: "ARTICLE", duration: 14 },
          { title: "Color Theory Crash Course", type: "VIDEO", duration: 18 },
        ],
      },
    ],
  },
  {
    slug: "advanced-marketing-masterclass",
    title: "Advanced Marketing Masterclass",
    description:
      "Funnels, positioning, paid acquisition and retention loops — the complete playbook for scaling a digital product past its first 1,000 customers.",
    category: "Marketing",
    level: "ADVANCED",
    price: 89,
    isFree: false,
    chapters: [
      {
        title: "Positioning & Offer",
        lessons: [
          { title: "Finding Your Wedge", type: "VIDEO", duration: 14, isFree: true },
          { title: "Crafting an Irresistible Offer", type: "ARTICLE", duration: 18 },
        ],
      },
      {
        title: "Acquisition Engines",
        lessons: [
          { title: "Paid Ads that Pay for Themselves", type: "VIDEO", duration: 24 },
          { title: "Content Loops and SEO", type: "ARTICLE", duration: 20 },
          { title: "Email Sequences that Convert", type: "VIDEO", duration: 19 },
        ],
      },
    ],
  },
];


// ═══════════════════════════════════════════════════════════════════════════════
// COMMUNITY DEMO DATA (FRONTEND.md) — spaces, members, posts, comments, reactions,
// polls, bookmarks, points/leaderboard, DMs and notifications.
// Idempotent: demo members are upserted by email and all community content
// authored by demo members (+ the admin) is wiped and recreated on every run.
// Real users' content is never touched.
// ═══════════════════════════════════════════════════════════════════════════════

const MEMBER_PASSWORD = process.env.MEMBER_PASSWORD || "Member@12345";

const POINTS = { POST: 10, COMMENT: 5, REACTION_RECEIVED: 2, POLL_VOTE: 1 };

// Mirrors src/lib/gamification.ts periodKey()
function isoWeek(d) {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return { year: date.getUTCFullYear(), week };
}
function periodKey(kind, date = new Date()) {
  if (kind === "all") return "all_time";
  if (kind === "month") return `month:${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
  const { year, week } = isoWeek(date);
  return `week:${year}-W${String(week).padStart(2, "0")}`;
}

// Mirrors src/lib/text.ts extractHashtags()
const HASHTAG_RE = /(^|[\s(])#([\p{L}\p{N}_]{2,40})/gu;
function extractHashtags(content, max = 10) {
  const tags = new Set();
  for (const m of content.matchAll(HASHTAG_RE)) {
    tags.add(m[2].toLowerCase());
    if (tags.size >= max) break;
  }
  return Array.from(tags);
}

const daysAgo = (days, hours = 0) => new Date(Date.now() - days * 86400000 - hours * 3600000);

const SPACES = [
  { slug: "general", name: "General", emoji: "💬", color: "#bf4315", privacy: "PUBLIC", sortOrder: 0, description: "Introduce yourself, share what you're working on and chat with other learners." },
  { slug: "announcements", name: "Announcements", emoji: "📣", color: "#5b5391", privacy: "PUBLIC", isLocked: true, sortOrder: 1, description: "Official updates from the LearnHub team. Only moderators can post here." },
  { slug: "wins", name: "Wins", emoji: "🎉", color: "#6f7f4a", privacy: "PUBLIC", sortOrder: 2, description: "Celebrate milestones — finished a course, landed a job, shipped a project?" },
  { slug: "questions", name: "Questions", emoji: "❓", color: "#3d6b8f", privacy: "PUBLIC", sortOrder: 3, description: "Stuck on a lesson? Ask here and help others when you can." },
  { slug: "feedback", name: "Feedback", emoji: "🔒", color: "#8f4a72", privacy: "PRIVATE", sortOrder: 4, description: "Members-only feedback on courses and the platform." },
  { slug: "book-club", name: "Book Club", emoji: "📚", color: "#3f7a6d", privacy: "SECRET", sortOrder: 5, description: "One tech book a month. Invite-only reading circle." },
];

const DEMO_MEMBERS = [
  { key: "emily", name: "Emily Chen", email: "emily.demo@learnhub.com", username: "emilychen", headline: "Frontend developer · React & design systems", bio: "Self-taught frontend dev who switched careers from accounting. I finished the Web Dev Bootcamp in 2025 and now mentor the weekly React study group.", location: "Singapore", website: "https://emilychen.dev", interests: ["React", "Design systems", "Accessibility", "Figma"], coverColor: "#6366f1", online: true },
  { key: "aarav", name: "Aarav Sharma", email: "aarav.demo@learnhub.com", username: "aarav", headline: "Data analyst in training", bio: "Working through the SQL and Python tracks while holding down a day job in ops. Ask me about spreadsheets — I'm trying to escape them.", location: "Bengaluru, India", website: null, interests: ["SQL", "Python", "Analytics", "Productivity"], coverColor: "#0ea5e9", online: true },
  { key: "fatima", name: "Fatima Al-Rashid", email: "fatima.demo@learnhub.com", username: "fatima_r", headline: "Product designer → product builder", bio: "Designer learning to ship my own ideas end to end. Currently deep in the marketing masterclass.", location: "Dubai, UAE", website: "https://fatima.design", interests: ["UX", "No-code", "Marketing", "Books"], coverColor: "#ec4899", online: false },
  { key: "lucas", name: "Lucas Meyer", email: "lucas.demo@learnhub.com", username: "lucasm", headline: "Career switcher · ex-teacher", bio: "Former high-school teacher retraining as a developer. Big fan of study groups and mock interviews.", location: "Berlin, Germany", website: null, interests: ["JavaScript", "Interview prep", "Teaching"], coverColor: "#10b981", online: false },
  { key: "kavya", name: "Kavya Reddy", email: "kavya.demo@learnhub.com", username: "kavya", headline: "Marketing lead learning to code", bio: "I run growth for a small SaaS and I'm learning enough code to stop bugging our engineers.", location: "Hyderabad, India", website: "https://kavya.marketing", interests: ["Marketing", "SEO", "HTML & CSS", "Email"], coverColor: "#f59e0b", online: true },
  { key: "david", name: "David Kim", email: "david.demo@learnhub.com", username: "davidkim", headline: "Backend curious", bio: "Node, databases and everything that runs on a server. Slowly building a habit tracker as my capstone.", location: "Seoul, South Korea", website: null, interests: ["Node.js", "MongoDB", "APIs"], coverColor: "#14b8a6", online: false },
  { key: "sofia", name: "Sofia Martínez", email: "sofia.demo@learnhub.com", username: "sofiam", headline: "Freelance web designer", bio: "Turning client websites into something I'm proud of. Here for the CSS deep-dives and the accountability.", location: "Madrid, Spain", website: "https://sofiamartinez.es", interests: ["CSS", "Freelancing", "Portfolio", "Typography"], coverColor: "#8b5cf6", online: false },
  { key: "sarah", name: "Sarah Thompson", email: "sarah.demo@learnhub.com", username: "sarah_t", headline: "Instructor · Web Development Bootcamp", bio: "I teach the Web Development Bootcamp and host the monthly live workshops. Ten years in the industry, still learning every week.", location: "Austin, TX", website: "https://sarahteaches.dev", interests: ["Teaching", "React", "Career coaching", "Workshops"], coverColor: "#f97316", role: "INSTRUCTOR", online: true },
];

async function seedCommunity(admin) {
  const now = new Date();

  // ── Community + spaces ────────────────────────────────────────────────────
  const communityData = {
    name: "LearnHub Community",
    tagline: "Learn together, win together.",
    description: "A community for LearnHub students to share wins, ask questions and grow together — one lesson at a time.",
    welcomeMessage: "👋 Welcome to the LearnHub community! Introduce yourself in #general, share your first win, and don't be shy about asking questions.",
    sidebarLinks: [
      { label: "Browse courses", url: "/courses" },
      { label: "Help center", url: "https://example.com/help" },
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

  // ── Demo members ──────────────────────────────────────────────────────────
  const memberHash = await bcrypt.hash(MEMBER_PASSWORD, 12);
  const users = { admin };
  for (const m of DEMO_MEMBERS) {
    const profile = {
      name: m.name,
      username: m.username,
      headline: m.headline,
      bio: m.bio,
      location: m.location,
      website: m.website,
      interests: m.interests,
      coverColor: m.coverColor,
      role: m.role || "STUDENT",
      lastSeenAt: m.online ? now : daysAgo(1 + Math.floor(Math.random() * 5)),
    };
    users[m.key] = await db.user.upsert({
      where: { email: m.email },
      update: profile,
      create: { email: m.email, password: memberHash, ...profile },
    });
  }
  const ids = Object.values(users).map((u) => u.id);
  const U = (key) => users[key].id;

  // ── Cleanup (only demo members + admin) ───────────────────────────────────
  await db.notification.deleteMany({ where: { OR: [{ userId: { in: ids } }, { actorId: { in: ids } }] } });

  const myParticipations = await db.conversationParticipant.findMany({ where: { userId: { in: ids } }, select: { conversationId: true } });
  const convIds = Array.from(new Set(myParticipations.map((p) => p.conversationId)));
  if (convIds.length) {
    await db.message.deleteMany({ where: { conversationId: { in: convIds } } });
    await db.conversationParticipant.deleteMany({ where: { conversationId: { in: convIds } } });
    await db.conversation.deleteMany({ where: { id: { in: convIds } } });
  }

  const oldPosts = await db.post.findMany({ where: { authorId: { in: ids } }, select: { id: true } });
  const oldPostIds = oldPosts.map((p) => p.id);
  const oldPolls = await db.poll.findMany({ where: { postId: { in: oldPostIds } }, select: { id: true } });
  const oldPollIds = oldPolls.map((p) => p.id);
  await db.pollVote.deleteMany({ where: { OR: [{ pollId: { in: oldPollIds } }, { userId: { in: ids } }] } });
  await db.pollOption.deleteMany({ where: { pollId: { in: oldPollIds } } });
  await db.poll.deleteMany({ where: { id: { in: oldPollIds } } });

  const commentWhere = { OR: [{ postId: { in: oldPostIds } }, { authorId: { in: ids } }] };
  const oldComments = await db.comment.findMany({ where: commentWhere, select: { id: true } });
  await db.commentLike.deleteMany({ where: { OR: [{ commentId: { in: oldComments.map((c) => c.id) } }, { userId: { in: ids } }] } });
  await db.comment.deleteMany({ where: { ...commentWhere, parentId: { not: null } } }); // replies first (NoAction self-relation)
  await db.comment.deleteMany({ where: commentWhere });

  await db.reaction.deleteMany({ where: { OR: [{ postId: { in: oldPostIds } }, { userId: { in: ids } }] } });
  await db.bookmark.deleteMany({ where: { OR: [{ postId: { in: oldPostIds } }, { userId: { in: ids } }] } });
  await db.post.deleteMany({ where: { id: { in: oldPostIds } } });

  await db.pointEvent.deleteMany({ where: { userId: { in: ids } } });
  await db.leaderboardEntry.deleteMany({ where: { userId: { in: ids } } });
  await db.spaceMember.deleteMany({ where: { userId: { in: ids } } });
  await db.user.updateMany({ where: { id: { in: ids } }, data: { xp: 0 } });

  // ── Memberships ───────────────────────────────────────────────────────────
  const memberships = [];
  for (const slug of ["general", "announcements", "wins", "questions"]) {
    for (const key of Object.keys(users)) {
      const role = key === "admin" || (key === "sarah" && slug === "questions") ? "MODERATOR" : "MEMBER";
      memberships.push({ spaceId: spaces[slug].id, userId: U(key), role, status: "APPROVED" });
    }
  }
  memberships.push(
    { spaceId: spaces.feedback.id, userId: U("admin"), role: "MODERATOR", status: "APPROVED" },
    { spaceId: spaces.feedback.id, userId: U("emily"), role: "MEMBER", status: "APPROVED" },
    { spaceId: spaces.feedback.id, userId: U("aarav"), role: "MEMBER", status: "APPROVED" },
    { spaceId: spaces.feedback.id, userId: U("lucas"), role: "MEMBER", status: "PENDING", createdAt: daysAgo(0, 5) },
    { spaceId: spaces["book-club"].id, userId: U("admin"), role: "MODERATOR", status: "APPROVED" },
    { spaceId: spaces["book-club"].id, userId: U("fatima"), role: "MEMBER", status: "APPROVED" }
  );
  await db.spaceMember.createMany({ data: memberships });

  // ── Lesson for lesson discussions (+ enrol the discussing members) ───────
  const bootcamp = await db.course.findUnique({
    where: { slug: "complete-web-development-bootcamp" },
    include: { chapters: { where: { position: 1 }, include: { lessons: { where: { position: 1 } } } } },
  });
  const firstLesson = bootcamp?.chapters[0]?.lessons[0] ?? null;
  if (bootcamp) {
    for (const key of ["emily", "aarav", "lucas", "david"]) {
      await db.enrollment.upsert({
        where: { userId_courseId: { userId: U(key), courseId: bootcamp.id } },
        update: {},
        create: { userId: U(key), courseId: bootcamp.id },
      });
    }
  }

  // ── Posts ─────────────────────────────────────────────────────────────────
  const events = []; // { userId, points, reason, refId, createdAt }
  const adminName = admin.name || "LearnHub Admin";

  const POSTS = [
    { key: "welcome", author: "admin", space: "announcements", pinned: true, days: 6, title: "Welcome to the August cohort 🎉",
      content: "Welcome to the August cohort! 🎉 Our live onboarding call is this Friday at 6 PM IST — the replay will be posted right here.\n\nTo get started:\n1. Introduce yourself in #general\n2. Grab the starter checklist from the Resources tab\n3. Pick your first course on the Explore page\n\nSee you on Friday! #announcements #cohort" },
    { key: "poll", author: "sarah", space: "general", days: 3, hours: 4,
      content: "Quick poll for next month's live workshop — what should we cover? Vote below and drop extra ideas in the comments. #workshop #studygroup",
      poll: { question: "What should next month's live workshop cover?", options: ["Design systems in Figma", "API design fundamentals", "Portfolio & interview prep"], votes: { emily: 2, aarav: 1, lucas: 2, kavya: 0, david: 1 } } },
    { key: "emily-win", author: "emily", space: "wins", days: 2, hours: 3, title: "Passed the Advanced React assessment with 94%!",
      content: "Just passed the final assessment for Advanced React Patterns with a 94% score! 🚀 Huge thanks to everyone in the study group — the weekly mock reviews made all the difference.\n\nCertificate is going straight on my LinkedIn. #react #wins #studygroup",
      mediaUrls: ["https://picsum.photos/seed/learnhub1/900/560"] },
    { key: "sofia-portfolio", author: "sofia", space: "wins", days: 5, hours: 8, title: "Portfolio v3 is live",
      content: "Shipped the third version of my portfolio this weekend. Rebuilt from scratch with the layout techniques from the CSS module — grid, container queries, the works. Feedback very welcome! #portfolio #css #wins",
      mediaUrls: ["https://picsum.photos/seed/learnhub2/900/560", "https://picsum.photos/seed/learnhub3/900/560"] },
    { key: "david-sql", author: "david", space: "questions", days: 0, hours: 9,
      content: "Has anyone taken the SQL for Analytics module yet? Wondering if I should finish the Python basics track first or if they can be done in parallel. #sql #python" },
    { key: "aarav-intro", author: "aarav", space: "general", days: 9, hours: 2,
      content: "Hi everyone! Aarav here from Bengaluru. Ops analyst by day, learning SQL and Python by night so I can finally stop living inside spreadsheets. Looking for an accountability buddy for the analytics track — anyone? #introductions #sql #studygroup" },
    { key: "kavya-mention", author: "kavya", space: "questions", days: 0, hours: 7,
      content: `@[${adminName}](${admin.id}) is there a way to download the workshop slides after the session? I can only find the recording in the Resources tab. #workshop`, mentionAdmin: true },
    { key: "lucas-interview", author: "lucas", space: "general", days: 4, hours: 1, title: "Mock interview group — Thursdays 7 PM CET",
      content: "Starting a weekly mock-interview group for anyone job-hunting. 45 minutes, two rounds each, honest feedback. First session is this Thursday at 7 PM CET on the community call link. Reply if you're in! #interviewprep #studygroup" },
    { key: "fatima-marketing", author: "fatima", space: "wins", days: 7, hours: 5,
      content: "Applied the positioning framework from the marketing masterclass to my side project's landing page. Sign-ups doubled in a week — turns out talking about the customer instead of the features actually works 😅 #marketing #wins" },
    { key: "emily-react-tip", author: "emily", space: "general", days: 8, hours: 6, title: "Tiny React tip that saved me hours",
      content: "If your component re-renders for no reason, log `Object.is` comparisons on each prop before reaching for useMemo. Nine times out of ten it's an inline object or array in the parent. #react #tips" },
    { key: "sarah-announce", author: "sarah", space: "announcements", days: 10, hours: 3, title: "New quiz added to HTML & CSS Foundations",
      content: "Added a knowledge check at the end of the HTML & CSS chapter. It's short (3 questions) and unlocks the rest of the module. If you already finished the chapter, it's optional — but worth 10 minutes. #announcements #course" },
    { key: "sofia-css-q", author: "sofia", space: "questions", days: 3, hours: 10,
      content: "Container queries vs media queries — when would you still reach for media queries? I keep defaulting to @container and it feels like cheating. #css" },
    { key: "emily-feedback", author: "emily", space: "feedback", days: 2, hours: 12,
      content: "The new lesson player is much snappier — nice work. One request: a 1.75x playback speed option. 1.5x is slightly slow, 2x is chipmunk territory. #feedback #player" },
    { key: "fatima-bookclub", author: "fatima", space: "book-club", days: 6, hours: 9, title: "September pick: “Refactoring UI”",
      content: "Voting closed — September's book is Refactoring UI. Short chapters, lots of pictures, perfect for the busy month. Discussion thread opens on the 15th. #bookclub" },
    { key: "david-node", author: "david", space: "general", days: 11, hours: 4,
      content: "Capstone progress: the habit tracker API now has auth, streaks and a daily summary email. Next up — the frontend, which terrifies me slightly. #nodejs #capstone" },
    { key: "kavya-seo", author: "kavya", space: "wins", days: 12, hours: 7, title: "First page on Google 🎉",
      content: "Our docs site hit page one for its main keyword after I applied the content-loop lesson from the marketing course. Four months of consistent publishing. Patience pays. #seo #marketing #wins" },
  ];
  if (firstLesson) {
    POSTS.push(
      { key: "lesson-q1", author: "lucas", lesson: true, days: 1, hours: 2,
        content: "Quick question on the tooling section — do we need Node installed before the next lesson, or is the browser enough for now?" },
      { key: "lesson-q2", author: "aarav", lesson: true, days: 0, hours: 4,
        content: "Loved this intro. The mental model of \"request → response\" finally clicked for me. Bookmarking for a rewatch before the HTML chapter. #webdev" }
    );
  }

  const posts = {};
  for (const p of POSTS) {
    const createdAt = daysAgo(p.days, p.hours ?? 0);
    const mediaUrls = p.mediaUrls ?? [];
    const type = p.poll ? "POLL" : mediaUrls.length ? "IMAGE" : p.space === "announcements" ? "ANNOUNCEMENT" : "TEXT";
    const post = await db.post.create({
      data: {
        authorId: U(p.author),
        communityId: community.id,
        spaceId: p.lesson ? null : spaces[p.space].id,
        lessonId: p.lesson ? firstLesson.id : null,
        type,
        title: p.title ?? null,
        content: p.content,
        mediaUrls,
        hashtags: extractHashtags(`${p.title ?? ""} ${p.content}`),
        mentionIds: p.mentionAdmin ? [admin.id] : [],
        isPinned: !!p.pinned,
        createdAt,
        updatedAt: createdAt,
      },
    });
    posts[p.key] = post;
    events.push({ userId: U(p.author), points: POINTS.POST, reason: "POST", refId: post.id, createdAt });

    if (p.poll) {
      const poll = await db.poll.create({
        data: {
          postId: post.id,
          question: p.poll.question,
          closesAt: daysAgo(-7),
          options: { create: p.poll.options.map((text, i) => ({ text, position: i })) },
        },
        include: { options: { orderBy: { position: "asc" } } },
      });
      const tally = new Map();
      let voteIdx = 0;
      for (const [voter, optIdx] of Object.entries(p.poll.votes)) {
        const option = poll.options[optIdx];
        const votedAt = new Date(createdAt.getTime() + (++voteIdx) * 3600000 * 2);
        await db.pollVote.create({ data: { pollId: poll.id, optionId: option.id, userId: U(voter), createdAt: votedAt } });
        tally.set(option.id, (tally.get(option.id) ?? 0) + 1);
        events.push({ userId: U(voter), points: POINTS.POLL_VOTE, reason: "POLL_VOTE", refId: poll.id, createdAt: votedAt });
      }
      for (const [optionId, votesCount] of tally) await db.pollOption.update({ where: { id: optionId }, data: { votesCount } });
    }
  }

  // ── Comments (+ replies + likes) ──────────────────────────────────────────
  const COMMENTS = [
    { key: "c1", post: "welcome", author: "aarav", hours: 3, content: "Excited to be here! See everyone on Friday." },
    { key: "c2", post: "welcome", author: "sofia", hours: 5, content: "Will the replay have subtitles? Timezones are tough for me.", likes: ["emily", "lucas"] },
    { key: "c3", post: "welcome", author: "admin", hours: 6, replyTo: "c2", content: "Yes — auto-captions are on, and we'll post a cleaned-up transcript too." },
    { key: "c4", post: "poll", author: "lucas", hours: 2, content: "C, without a doubt. Interview prep is gold." },
    { key: "c5", post: "poll", author: "emily", hours: 4, content: "Torn between A and C, went with A — design systems come up in every frontend interview anyway." },
    { key: "c6", post: "poll", author: "sarah", hours: 6, replyTo: "c5", content: "Good point — maybe a combined session: build a small design system, then practise presenting it." , likes: ["emily", "aarav", "kavya"] },
    { key: "c7", post: "emily-win", author: "aarav", hours: 1, content: "Massive congrats Emily! Well deserved." },
    { key: "c8", post: "emily-win", author: "kavya", hours: 2, content: "94% is wild. What did you use for revision?", likes: ["emily"] },
    { key: "c9", post: "emily-win", author: "emily", hours: 3, replyTo: "c8", content: "Mostly rebuilding the course examples from memory, then diffing against the originals. Painful but it sticks." },
    { key: "c10", post: "emily-win", author: "sarah", hours: 5, content: "So proud — you helped half the study group get there too." },
    { key: "c11", post: "sofia-portfolio", author: "fatima", hours: 2, content: "The typography is 🔥. Which typeface pairing is that?" },
    { key: "c12", post: "sofia-portfolio", author: "sofia", hours: 4, replyTo: "c11", content: "Fraunces for headings, Inter for body. Stole the pairing from the design lesson." },
    { key: "c13", post: "david-sql", author: "aarav", hours: 2, content: "They pair really well together — I did both in the same month.", likes: ["david", "emily"] },
    { key: "c14", post: "david-sql", author: "sarah", hours: 5, content: "Parallel is fine. SQL first if you have to choose — it pays off sooner at work." },
    { key: "c15", post: "aarav-intro", author: "emily", hours: 3, content: "Welcome Aarav! The analytics group meets Tuesdays — I'll DM you the link." },
    { key: "c16", post: "aarav-intro", author: "david", hours: 6, content: "Fellow spreadsheet escapee here. Count me in for accountability." },
    { key: "c17", post: "kavya-mention", author: "admin", hours: 1, content: "Slides are attached to the recording now — refresh the Resources tab. Thanks for flagging!" },
    { key: "c18", post: "lucas-interview", author: "kavya", hours: 4, content: "In! Do we need to prep anything?" },
    { key: "c19", post: "lucas-interview", author: "lucas", hours: 5, replyTo: "c18", content: "Just one project you can talk about for 5 minutes. I'll bring the question bank." },
    { key: "c20", post: "fatima-marketing", author: "kavya", hours: 3, content: "This is exactly the lesson that changed how I write copy too. Congrats on the 2x!" },
    { key: "c21", post: "sofia-css-q", author: "emily", hours: 2, content: "Anything tied to the viewport itself — print styles, prefers-reduced-motion, hover capability. Container queries can't see those.", likes: ["sofia", "david", "lucas"] },
    { key: "c22", post: "emily-feedback", author: "admin", hours: 4, content: "Noted — 1.75x is a two-line change, it'll ship this week." },
  ];
  if (firstLesson) {
    COMMENTS.push(
      { key: "c23", post: "lesson-q1", author: "sarah", hours: 1, content: "Browser only for this chapter — Node comes in \"Setting Up Your Tools\", and that lesson walks you through the install." },
      { key: "c24", post: "lesson-q1", author: "lucas", hours: 2, replyTo: "c23", content: "Perfect, thanks!" }
    );
  }

  const comments = {};
  const commentCount = new Map();
  for (const c of COMMENTS) {
    const post = posts[c.post];
    const createdAt = new Date(post.createdAt.getTime() + c.hours * 3600000);
    const comment = await db.comment.create({
      data: {
        postId: post.id,
        authorId: U(c.author),
        parentId: c.replyTo ? comments[c.replyTo].id : null,
        content: c.content,
        likesCount: c.likes?.length ?? 0,
        createdAt,
        updatedAt: createdAt,
      },
    });
    comments[c.key] = comment;
    commentCount.set(post.id, (commentCount.get(post.id) ?? 0) + 1);
    events.push({ userId: U(c.author), points: POINTS.COMMENT, reason: "COMMENT", refId: comment.id, createdAt });
    for (const liker of c.likes ?? []) {
      await db.commentLike.create({ data: { commentId: comment.id, userId: U(liker), createdAt: new Date(createdAt.getTime() + 1800000) } });
    }
  }

  // ── Reactions ─────────────────────────────────────────────────────────────
  const REACTIONS = {
    welcome: [["emily", "CELEBRATE"], ["aarav", "LIKE"], ["fatima", "CELEBRATE"], ["lucas", "LIKE"], ["kavya", "LOVE"], ["david", "LIKE"], ["sofia", "CELEBRATE"], ["sarah", "LOVE"]],
    poll: [["emily", "INSIGHTFUL"], ["lucas", "LIKE"], ["admin", "LIKE"]],
    "emily-win": [["aarav", "CELEBRATE"], ["fatima", "CELEBRATE"], ["lucas", "LOVE"], ["kavya", "CELEBRATE"], ["david", "LIKE"], ["sofia", "LOVE"], ["sarah", "CELEBRATE"], ["admin", "CELEBRATE"]],
    "sofia-portfolio": [["emily", "LOVE"], ["fatima", "LOVE"], ["kavya", "LIKE"], ["admin", "LIKE"]],
    "david-sql": [["aarav", "LIKE"], ["emily", "INSIGHTFUL"]],
    "aarav-intro": [["emily", "LOVE"], ["david", "LIKE"], ["lucas", "LIKE"], ["sarah", "LOVE"]],
    "kavya-mention": [["admin", "LIKE"]],
    "lucas-interview": [["kavya", "LIKE"], ["emily", "CELEBRATE"], ["david", "LIKE"]],
    "fatima-marketing": [["kavya", "INSIGHTFUL"], ["emily", "CELEBRATE"], ["admin", "LOVE"]],
    "emily-react-tip": [["david", "INSIGHTFUL"], ["sofia", "INSIGHTFUL"], ["lucas", "LIKE"], ["sarah", "INSIGHTFUL"], ["aarav", "LIKE"]],
    "sarah-announce": [["emily", "LIKE"], ["lucas", "LIKE"]],
    "sofia-css-q": [["emily", "LIKE"], ["fatima", "LAUGH"]],
    "emily-feedback": [["admin", "LIKE"], ["aarav", "LIKE"]],
    "fatima-bookclub": [["admin", "LOVE"]],
    "david-node": [["emily", "CELEBRATE"], ["aarav", "LIKE"], ["lucas", "LAUGH"]],
    "kavya-seo": [["fatima", "CELEBRATE"], ["emily", "CELEBRATE"], ["admin", "LIKE"]],
    "lesson-q2": [["sarah", "LOVE"], ["lucas", "LIKE"]],
  };
  const reactionCount = new Map();
  let reactionsCreated = 0;
  for (const [postKey, list] of Object.entries(REACTIONS)) {
    const post = posts[postKey];
    if (!post) continue;
    for (let i = 0; i < list.length; i++) {
      const [who, type] = list[i];
      const createdAt = new Date(post.createdAt.getTime() + (i + 1) * 5400000);
      await db.reaction.create({ data: { postId: post.id, userId: U(who), type, createdAt } });
      reactionsCreated++;
      reactionCount.set(post.id, (reactionCount.get(post.id) ?? 0) + 1);
      events.push({ userId: post.authorId, points: POINTS.REACTION_RECEIVED, reason: "REACTION_RECEIVED", refId: post.id, createdAt });
    }
  }
  for (const post of Object.values(posts)) {
    await db.post.update({
      where: { id: post.id },
      data: { reactionsCount: reactionCount.get(post.id) ?? 0, commentsCount: commentCount.get(post.id) ?? 0, updatedAt: post.createdAt },
    });
  }

  // ── Bookmarks ─────────────────────────────────────────────────────────────
  const BOOKMARKS = [
    ["admin", "emily-win"], ["admin", "sofia-css-q"], ["admin", "lucas-interview"],
    ["emily", "sofia-css-q"], ["emily", "lucas-interview"],
    ["aarav", "emily-react-tip"],
  ];
  for (const [who, postKey] of BOOKMARKS) {
    await db.bookmark.create({ data: { userId: U(who), postId: posts[postKey].id } });
  }

  // ── Points → PointEvent + User.xp + LeaderboardEntry ──────────────────────
  await db.pointEvent.createMany({ data: events });
  const monthKey = periodKey("month", now);
  const weekKey = periodKey("week", now);
  const totals = new Map(); // userId -> { all, month, week }
  for (const e of events) {
    const t = totals.get(e.userId) ?? { all: 0, month: 0, week: 0 };
    t.all += e.points;
    if (periodKey("month", e.createdAt) === monthKey) t.month += e.points;
    if (periodKey("week", e.createdAt) === weekKey) t.week += e.points;
    totals.set(e.userId, t);
  }
  for (const [userId, t] of totals) {
    await db.user.update({ where: { id: userId }, data: { xp: t.all } });
    for (const [period, points] of [["all_time", t.all], [monthKey, t.month], [weekKey, t.week]]) {
      if (points <= 0) continue;
      await db.leaderboardEntry.upsert({
        where: { userId_period: { userId, period } },
        update: { points },
        create: { userId, period, points },
      });
    }
  }

  // ── Conversations ─────────────────────────────────────────────────────────
  const dm1Messages = [
    { from: "emily", hours: 40, content: "Hi! Quick one — is the React study group still Tuesdays at 7?" },
    { from: "admin", hours: 38, content: "Yes, same slot. Sarah's hosting this week, I'll share the link in #general." },
    { from: "emily", hours: 30, content: "Perfect. Also, would you be open to me running a lightning talk on design tokens next month?" },
    { from: "admin", hours: 28, content: "Absolutely — send me an outline whenever you're ready and we'll slot it in." },
    { from: "emily", hours: 3, content: "Outline is in your inbox! Let me know if 20 minutes is too long. 🙏" },
  ];
  const dm1Last = daysAgo(0, dm1Messages[dm1Messages.length - 1].hours);
  const dm1 = await db.conversation.create({
    data: {
      lastMessageAt: dm1Last,
      lastMessagePreview: dm1Messages[dm1Messages.length - 1].content.slice(0, 80),
      participants: {
        create: [
          { userId: U("admin"), lastReadAt: new Date(dm1Last.getTime() - 3600000) }, // 1 unread for the admin
          { userId: U("emily"), lastReadAt: dm1Last },
        ],
      },
    },
  });
  for (const m of dm1Messages) {
    await db.message.create({ data: { conversationId: dm1.id, senderId: U(m.from), content: m.content, createdAt: daysAgo(0, m.hours) } });
  }
  const dm2Messages = [
    { from: "aarav", hours: 60, content: "Hey Emily — is the analytics group open to a total SQL beginner?" },
    { from: "emily", hours: 58, content: "Totally! Half of us started this year. See you Tuesday 🙂" },
  ];
  const dm2Last = daysAgo(0, dm2Messages[dm2Messages.length - 1].hours);
  const dm2 = await db.conversation.create({
    data: {
      lastMessageAt: dm2Last,
      lastMessagePreview: dm2Messages[dm2Messages.length - 1].content.slice(0, 80),
      participants: { create: [{ userId: U("aarav"), lastReadAt: dm2Last }, { userId: U("emily"), lastReadAt: dm2Last }] },
    },
  });
  for (const m of dm2Messages) {
    await db.message.create({ data: { conversationId: dm2.id, senderId: U(m.from), content: m.content, createdAt: daysAgo(0, m.hours) } });
  }

  // ── Notifications (admin inbox) ───────────────────────────────────────────
  await db.notification.createMany({
    data: [
      { userId: U("admin"), type: "WELCOME", title: "Welcome to LearnHub Community 👋", body: "You're all set. Pin an announcement, create a space or say hi in #general.", link: "/community", isRead: true, createdAt: daysAgo(13) },
      { userId: U("admin"), actorId: U("aarav"), type: "COMMENT", title: "Aarav Sharma commented on your post", body: "Excited to be here! See everyone on Friday.", link: `/community/post/${posts.welcome.id}`, isRead: true, createdAt: new Date(posts.welcome.createdAt.getTime() + 3 * 3600000) },
      { userId: U("admin"), actorId: U("emily"), type: "REACTION", title: "Emily Chen reacted 🎉 to your post", body: "Welcome to the August cohort 🎉", link: `/community/post/${posts.welcome.id}`, isRead: false, createdAt: new Date(posts.welcome.createdAt.getTime() + 5400000) },
      { userId: U("admin"), actorId: U("kavya"), type: "MENTION", title: "Kavya Reddy mentioned you", body: "is there a way to download the workshop slides after the session?", link: `/community/post/${posts["kavya-mention"].id}`, isRead: false, createdAt: posts["kavya-mention"].createdAt },
      { userId: U("admin"), actorId: U("lucas"), type: "SPACE_REQUEST", title: "Lucas Meyer requested to join Feedback", body: "Review the request in the space's Members tab.", link: "/community/space/feedback?tab=requests", isRead: false, createdAt: daysAgo(0, 5) },
      { userId: U("admin"), actorId: U("emily"), type: "MESSAGE", title: "New message from Emily Chen", body: "Outline is in your inbox! Let me know if 20 minutes is too long. 🙏", link: `/community/messages/${dm1.id}`, isRead: false, createdAt: dm1Last },
    ],
  });

  console.log(`✔ Community seeded: ${Object.keys(spaces).length} spaces · ${DEMO_MEMBERS.length} demo members · ${Object.keys(posts).length} posts · ${Object.keys(comments).length} comments · ${reactionsCreated} reactions · ${events.length} point events · 2 conversations`);
  console.log(`  Demo member login: <first>.demo@learnhub.com (e.g. emily.demo@learnhub.com) / ${process.env.MEMBER_PASSWORD ? "from MEMBER_PASSWORD env" : MEMBER_PASSWORD}`);
}

async function main() {
  // ── Admin user ───────────────────────────────────────────────────────────
  const hashed = await bcrypt.hash(ADMIN_PASSWORD, 12);
  const admin = await db.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: { role: "ADMIN" },
    create: { name: "LearnHub Admin", email: ADMIN_EMAIL, password: hashed, role: "ADMIN" },
  });
  console.log(`✔ Admin user ready: ${ADMIN_EMAIL} (password: ${process.env.ADMIN_PASSWORD ? "from ADMIN_PASSWORD env" : ADMIN_PASSWORD})`);

  // ── Courses ──────────────────────────────────────────────────────────────
  let videoIdx = 0;
  for (const c of COURSES) {
    const course = await db.course.upsert({
      where: { slug: c.slug },
      update: {
        title: c.title,
        description: c.description,
        category: c.category,
        level: c.level,
        price: c.price,
        isFree: c.isFree,
        isPublished: true,
      },
      create: {
        slug: c.slug,
        title: c.title,
        description: c.description,
        category: c.category,
        level: c.level,
        price: c.price,
        isFree: c.isFree,
        isPublished: true,
      },
    });

    // Recreate curriculum for a clean, deterministic result.
    // Lesson discussions hang off lessons (Post.lessonId, cascade) and their
    // reply comments use a NoAction self-relation, so clear them first.
    const oldLessons = await db.lesson.findMany({ where: { chapter: { courseId: course.id } }, select: { id: true } });
    const discussionPosts = await db.post.findMany({ where: { lessonId: { in: oldLessons.map((l) => l.id) } }, select: { id: true } });
    const discussionPostIds = discussionPosts.map((p) => p.id);
    if (discussionPostIds.length) {
      await db.comment.deleteMany({ where: { postId: { in: discussionPostIds }, parentId: { not: null } } });
      await db.comment.deleteMany({ where: { postId: { in: discussionPostIds } } });
      await db.post.deleteMany({ where: { id: { in: discussionPostIds } } });
    }
    await db.chapter.deleteMany({ where: { courseId: course.id } });

    for (let ci = 0; ci < c.chapters.length; ci++) {
      const ch = c.chapters[ci];
      const chapter = await db.chapter.create({
        data: { courseId: course.id, title: ch.title, position: ci + 1, isPublished: true },
      });

      for (let li = 0; li < ch.lessons.length; li++) {
        const l = ch.lessons[li];
        const lesson = await db.lesson.create({
          data: {
            chapterId: chapter.id,
            title: l.title,
            type: l.type,
            duration: l.duration ?? null,
            position: li + 1,
            isPublished: true,
            isFree: l.isFree ?? (ci === 0 && li === 0), // first lesson is a free preview
            videoUrl: l.type === "VIDEO" ? SAMPLE_VIDEOS[videoIdx++ % SAMPLE_VIDEOS.length] : null,
            articleBody: l.type === "ARTICLE" ? ARTICLE(l.title) : null,
          },
        });

        if (l.type === "QUIZ" && l.quiz) {
          await db.quiz.create({
            data: {
              lessonId: lesson.id,
              questions: {
                create: l.quiz.map((q, qi) => ({
                  text: q.text,
                  options: q.options,
                  correctAnswer: q.correctAnswer,
                  explanation: q.explanation ?? null,
                  position: qi + 1,
                })),
              },
            },
          });
        }
      }
    }
    console.log(`✔ Course seeded: ${c.title} (${c.isFree ? "free" : `$${c.price}`})`);
  }

  // ── Community ────────────────────────────────────────────────────────────
  await seedCommunity(admin);

  console.log("✅ Seed complete.");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e.message);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
