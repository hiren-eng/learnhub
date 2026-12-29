# LearnHub — Full Developer Handoff

> Complete source code, setup instructions, and deployment guide for the LearnHub LMS platform.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Tech Stack](#2-tech-stack)
3. [File Structure](#3-file-structure)
4. [Environment Variables](#4-environment-variables)
5. [Local Setup](#5-local-setup)
6. [External Services Setup](#6-external-services-setup)
7. [Database Schema (Prisma + MongoDB)](#7-database-schema-prisma--mongodb)
8. [Source Code — Config Files](#8-source-code--config-files)
9. [Source Code — Globals & Layout](#9-source-code--globals--layout)
10. [Source Code — UI Components](#10-source-code--ui-components)
11. [Source Code — Layout Components](#11-source-code--layout-components)
12. [Source Code — Auth Pages](#12-source-code--auth-pages)
13. [Source Code — Dashboard Pages](#13-source-code--dashboard-pages)
14. [Source Code — API Routes](#14-source-code--api-routes)
15. [Deployment to Vercel](#15-deployment-to-vercel)
16. [Post-Deploy Checklist](#16-post-deploy-checklist)
17. [What to Build Next (Roadmap)](#17-what-to-build-next-roadmap)

---

## 1. Project Overview

**LearnHub** is a full-featured Learning Management System (LMS) similar to Skool.com and TagMango. It is built as a multi-module SaaS platform for course creators and educators.

### Modules Included

| Module | Description |
|--------|-------------|
| **Dashboard** | KPI stats, top courses, recent enrollments, campaign overview, leaderboard |
| **Courses** | Course listing, course builder (chapters + lessons), drag-and-drop ordering |
| **Members** | Student management, plan badges, progress tracking |
| **Community** | Posts, rooms/channels, comments, leaderboard |
| **Campaigns** | Email / WhatsApp / Push campaigns with open & click stats |
| **Certificates** | Issue and manage completion certificates |
| **Landing Pages** | Page builder with templates (UI ready, builder to be wired) |
| **Analytics** | Revenue charts, enrollments over time, top courses, geo breakdown |
| **Settings** | General, Domain, Security, Billing, Notifications, Integrations |
| **Auth** | Email + password login, Google OAuth, registration |

---

## 2. Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16.2.4 (App Router) |
| Language | TypeScript 5 |
| Styling | CSS Modules + CSS Custom Properties (no Tailwind) |
| Database | MongoDB (via MongoDB Atlas) |
| ORM | Prisma v7 |
| Auth | NextAuth v5 (Credentials + Google OAuth) |
| Charts | Recharts |
| Icons | Lucide React |
| Payments | Stripe (wired, needs activation) |
| Email | Resend |
| Real-time | Pusher |
| Hosting | Vercel (recommended) |

---

## 3. File Structure

```
lms-platform/
├── prisma/
│   └── schema.prisma          # MongoDB data models
├── prisma.config.ts           # Prisma v7 config (DB URL lives here)
├── src/
│   ├── app/
│   │   ├── layout.tsx         # Root layout (Inter font)
│   │   ├── globals.css        # Design tokens + CSS reset
│   │   ├── page.tsx           # Redirects / → /dashboard
│   │   ├── (auth)/
│   │   │   ├── auth.module.css
│   │   │   ├── login/page.tsx
│   │   │   └── register/page.tsx
│   │   ├── (dashboard)/
│   │   │   ├── layout.tsx     # Sidebar + main shell
│   │   │   ├── layout.module.css
│   │   │   ├── dashboard/page.tsx
│   │   │   ├── courses/
│   │   │   │   ├── page.tsx
│   │   │   │   ├── new/page.tsx
│   │   │   │   └── [courseId]/page.tsx   # Course builder
│   │   │   ├── members/page.tsx
│   │   │   ├── community/page.tsx
│   │   │   ├── campaigns/
│   │   │   │   ├── page.tsx
│   │   │   │   └── new/page.tsx
│   │   │   ├── certificates/page.tsx
│   │   │   ├── landing-pages/page.tsx
│   │   │   ├── analytics/page.tsx
│   │   │   └── settings/page.tsx
│   │   └── api/
│   │       ├── auth/register/route.ts
│   │       └── courses/route.ts
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Sidebar.tsx + .module.css
│   │   │   └── Header.tsx + .module.css
│   │   └── ui/
│   │       ├── Button.tsx + .module.css
│   │       ├── Card.tsx + .module.css
│   │       ├── Badge.tsx + .module.css
│   │       ├── Input.tsx + .module.css
│   │       ├── Label.tsx + .module.css
│   │       ├── Select.tsx + .module.css
│   │       ├── Tabs.tsx + .module.css
│   │       ├── Avatar.tsx + .module.css
│   │       └── Progress.tsx + .module.css
│   └── lib/
│       ├── auth.ts            # NextAuth config
│       ├── db.ts              # Prisma client singleton
│       └── utils.ts
└── .env                       # Environment variables (never commit)
```

---

## 4. Environment Variables

Create a `.env` file in the project root with these values. **Never commit this file to git.**

```env
# ─── Database ─────────────────────────────────────────────────────────────────
# Get from MongoDB Atlas → Connect → Drivers
DATABASE_URL="mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/learnhub?retryWrites=true&w=majority"

# ─── NextAuth ─────────────────────────────────────────────────────────────────
# Generate with: openssl rand -base64 32
AUTH_SECRET="your-random-secret-here"
NEXTAUTH_URL="http://localhost:3000"        # Change to production URL when deploying

# ─── Google OAuth ─────────────────────────────────────────────────────────────
# Get from: https://console.cloud.google.com → APIs & Services → Credentials
GOOGLE_CLIENT_ID="xxxx.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="GOCSPX-xxxx"

# ─── Stripe (Payments) ────────────────────────────────────────────────────────
# Get from: https://dashboard.stripe.com/apikeys
STRIPE_SECRET_KEY="sk_live_xxxx"           # Use sk_test_xxxx for testing
STRIPE_WEBHOOK_SECRET="whsec_xxxx"         # From Stripe → Webhooks

# ─── Resend (Email) ───────────────────────────────────────────────────────────
# Get from: https://resend.com/api-keys
RESEND_API_KEY="re_xxxx"

# ─── Pusher (Real-time) ───────────────────────────────────────────────────────
# Get from: https://dashboard.pusher.com
PUSHER_APP_ID="xxxxxx"
PUSHER_KEY="xxxx"
PUSHER_SECRET="xxxx"
PUSHER_CLUSTER="ap2"
NEXT_PUBLIC_PUSHER_KEY="xxxx"
NEXT_PUBLIC_PUSHER_CLUSTER="ap2"
```

---

## 5. Local Setup

Run these commands in order after cloning the project.

```bash
# 1. Install dependencies
npm install

# 2. Copy the environment template and fill in values
cp .env.example .env
# Edit .env with your actual credentials

# 3. Generate Prisma client (required before first run)
npx prisma generate

# 4. Start the dev server
npm run dev
```

The app will be available at `http://localhost:3000`.

> **Note:** You do NOT run `prisma migrate` with MongoDB. Prisma uses the schema for type generation only. MongoDB creates collections automatically on first write.

---

## 6. External Services Setup

### 6.1 MongoDB Atlas

1. Go to [cloud.mongodb.com](https://cloud.mongodb.com) and create a free account.
2. Create a **new Project** → **Build a Cluster** (M0 Free Tier is fine for development).
3. In **Database Access**, create a user with **Read and Write** permissions.
4. In **Network Access**, add `0.0.0.0/0` (allow from anywhere) — or your server IP for production.
5. Click **Connect → Drivers** and copy the connection string. Replace `<password>` with your user's password.
6. Paste it as `DATABASE_URL` in `.env`.

### 6.2 Google OAuth

1. Go to [console.cloud.google.com](https://console.cloud.google.com).
2. Create a new project or select existing.
3. Go to **APIs & Services → Credentials → Create Credentials → OAuth Client ID**.
4. Application type: **Web application**.
5. Authorized redirect URIs:
   - `http://localhost:3000/api/auth/callback/google` (development)
   - `https://yourdomain.com/api/auth/callback/google` (production)
6. Copy **Client ID** and **Client Secret** into `.env`.

### 6.3 Stripe

1. Go to [dashboard.stripe.com](https://dashboard.stripe.com).
2. Copy **Secret Key** (use `sk_test_` for development) into `STRIPE_SECRET_KEY`.
3. Go to **Developers → Webhooks → Add endpoint**.
4. Endpoint URL: `https://yourdomain.com/api/webhooks/stripe`.
5. Select events: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`.
6. Copy the **Signing secret** into `STRIPE_WEBHOOK_SECRET`.

### 6.4 Resend (Email)

1. Go to [resend.com](https://resend.com) and create an account.
2. Go to **API Keys → Create API Key**.
3. Paste the key into `RESEND_API_KEY`.
4. Verify your sending domain in **Domains** (add DNS records to your domain registrar).

### 6.5 Pusher (Real-time Community)

1. Go to [pusher.com](https://pusher.com) and create an account.
2. Create a new **Channels** app.
3. Copy **App ID, Key, Secret, Cluster** into the corresponding env vars.

---

## 7. Database Schema (Prisma + MongoDB)

**File: `prisma/schema.prisma`**

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mongodb"
}

// ─── AUTH ─────────────────────────────────────────────────────────────────────

model User {
  id            String    @id @default(auto()) @map("_id") @db.ObjectId
  name          String?
  email         String    @unique
  emailVerified DateTime?
  image         String?
  password      String?
  role          UserRole  @default(STUDENT)
  bio           String?
  phone         String?
  xp            Int       @default(0)
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  accounts      Account[]
  sessions      Session[]
  enrollments   Enrollment[]
  progress      LessonProgress[]
  posts         Post[]
  comments      Comment[]
  certificates  Certificate[]
  memberships   Membership[]
  campaignStats CampaignStat[]
  notifications Notification[]
  leaderboard   LeaderboardEntry[]

  @@map("users")
}

enum UserRole {
  ADMIN
  INSTRUCTOR
  STUDENT
}

model Account {
  id                String  @id @default(auto()) @map("_id") @db.ObjectId
  userId            String  @db.ObjectId
  type              String
  provider          String
  providerAccountId String
  refresh_token     String?
  access_token      String?
  expires_at        Int?
  token_type        String?
  scope             String?
  id_token          String?
  session_state     String?

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([provider, providerAccountId])
  @@map("accounts")
}

model Session {
  id           String   @id @default(auto()) @map("_id") @db.ObjectId
  sessionToken String   @unique
  userId       String   @db.ObjectId
  expires      DateTime

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("sessions")
}

model VerificationToken {
  id         String   @id @default(auto()) @map("_id") @db.ObjectId
  identifier String
  token      String   @unique
  expires    DateTime

  @@unique([identifier, token])
  @@map("verification_tokens")
}

// ─── MEMBERSHIP ───────────────────────────────────────────────────────────────

model MembershipPlan {
  id          String       @id @default(auto()) @map("_id") @db.ObjectId
  name        String
  description String?
  price       Float
  interval    PlanInterval @default(MONTHLY)
  features    String[]
  isActive    Boolean      @default(true)
  stripeId    String?
  createdAt   DateTime     @default(now())
  updatedAt   DateTime     @updatedAt

  memberships Membership[]
  courseIds   String[]     @db.ObjectId

  @@map("membership_plans")
}

enum PlanInterval {
  MONTHLY
  QUARTERLY
  YEARLY
  LIFETIME
}

model Membership {
  id        String           @id @default(auto()) @map("_id") @db.ObjectId
  userId    String           @db.ObjectId
  planId    String           @db.ObjectId
  status    MembershipStatus @default(ACTIVE)
  startDate DateTime         @default(now())
  endDate   DateTime?
  stripeId  String?
  createdAt DateTime         @default(now())
  updatedAt DateTime         @updatedAt

  user User           @relation(fields: [userId], references: [id], onDelete: Cascade)
  plan MembershipPlan @relation(fields: [planId], references: [id])

  @@map("memberships")
}

enum MembershipStatus {
  ACTIVE
  EXPIRED
  CANCELLED
  PAUSED
}

// ─── COURSES ──────────────────────────────────────────────────────────────────

model Course {
  id          String      @id @default(auto()) @map("_id") @db.ObjectId
  title       String
  slug        String      @unique
  description String?
  thumbnail   String?
  previewUrl  String?
  price       Float       @default(0)
  isFree      Boolean     @default(false)
  isPublished Boolean     @default(false)
  level       CourseLevel @default(BEGINNER)
  category    String?
  tags        String[]
  planIds     String[]    @db.ObjectId
  createdAt   DateTime    @default(now())
  updatedAt   DateTime    @updatedAt

  chapters     Chapter[]
  enrollments  Enrollment[]
  certificates Certificate[]

  @@map("courses")
}

enum CourseLevel {
  BEGINNER
  INTERMEDIATE
  ADVANCED
}

model Chapter {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId
  courseId    String   @db.ObjectId
  title       String
  description String?
  position    Int
  isPublished Boolean  @default(false)
  isFree      Boolean  @default(false)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  course  Course   @relation(fields: [courseId], references: [id], onDelete: Cascade)
  lessons Lesson[]

  @@map("chapters")
}

model Lesson {
  id          String     @id @default(auto()) @map("_id") @db.ObjectId
  chapterId   String     @db.ObjectId
  title       String
  description String?
  type        LessonType @default(VIDEO)
  videoUrl    String?
  audioUrl    String?
  fileUrl     String?
  articleBody String?
  duration    Int?
  position    Int
  isPublished Boolean    @default(false)
  isFree      Boolean    @default(false)
  createdAt   DateTime   @default(now())
  updatedAt   DateTime   @updatedAt

  chapter   Chapter          @relation(fields: [chapterId], references: [id], onDelete: Cascade)
  progress  LessonProgress[]
  resources Resource[]
  quiz      Quiz?

  @@map("lessons")
}

enum LessonType {
  VIDEO
  AUDIO
  PDF
  IMAGE
  ARTICLE
  QUIZ
  ASSIGNMENT
}

model Resource {
  id       String @id @default(auto()) @map("_id") @db.ObjectId
  lessonId String @db.ObjectId
  name     String
  url      String
  type     String

  lesson Lesson @relation(fields: [lessonId], references: [id], onDelete: Cascade)

  @@map("resources")
}

model Quiz {
  id        String     @id @default(auto()) @map("_id") @db.ObjectId
  lessonId  String     @unique @db.ObjectId
  questions Question[]

  lesson Lesson @relation(fields: [lessonId], references: [id], onDelete: Cascade)

  @@map("quizzes")
}

model Question {
  id            String   @id @default(auto()) @map("_id") @db.ObjectId
  quizId        String   @db.ObjectId
  text          String
  options       String[]
  correctAnswer Int
  explanation   String?
  position      Int

  quiz Quiz @relation(fields: [quizId], references: [id], onDelete: Cascade)

  @@map("questions")
}

model Enrollment {
  id          String           @id @default(auto()) @map("_id") @db.ObjectId
  userId      String           @db.ObjectId
  courseId    String           @db.ObjectId
  status      EnrollmentStatus @default(ACTIVE)
  completedAt DateTime?
  createdAt   DateTime         @default(now())
  updatedAt   DateTime         @updatedAt

  user   User   @relation(fields: [userId], references: [id], onDelete: Cascade)
  course Course @relation(fields: [courseId], references: [id], onDelete: Cascade)

  @@unique([userId, courseId])
  @@map("enrollments")
}

enum EnrollmentStatus {
  ACTIVE
  COMPLETED
  REFUNDED
}

model LessonProgress {
  id          String    @id @default(auto()) @map("_id") @db.ObjectId
  userId      String    @db.ObjectId
  lessonId    String    @db.ObjectId
  isCompleted Boolean   @default(false)
  completedAt DateTime?

  user   User   @relation(fields: [userId], references: [id], onDelete: Cascade)
  lesson Lesson @relation(fields: [lessonId], references: [id], onDelete: Cascade)

  @@unique([userId, lessonId])
  @@map("lesson_progress")
}

// ─── COMMUNITY ────────────────────────────────────────────────────────────────

model Community {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId
  name        String
  slug        String   @unique
  description String?
  image       String?
  isPublic    Boolean  @default(false)
  createdAt   DateTime @default(now())

  rooms Room[]
  posts Post[]

  @@map("communities")
}

model Room {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId
  communityId String   @db.ObjectId
  name        String
  description String?
  isLocked    Boolean  @default(false)
  sortOrder   Int      @default(0)
  createdAt   DateTime @default(now())

  community Community @relation(fields: [communityId], references: [id], onDelete: Cascade)
  posts     Post[]

  @@map("rooms")
}

model Post {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId
  authorId    String   @db.ObjectId
  communityId String?  @db.ObjectId
  roomId      String?  @db.ObjectId
  type        PostType @default(TEXT)
  content     String
  mediaUrl    String?
  isPinned    Boolean  @default(false)
  likesCount  Int      @default(0)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  author    User       @relation(fields: [authorId], references: [id], onDelete: Cascade)
  community Community? @relation(fields: [communityId], references: [id], onDelete: SetNull)
  room      Room?      @relation(fields: [roomId], references: [id], onDelete: SetNull)
  comments  Comment[]

  @@map("posts")
}

enum PostType {
  TEXT
  IMAGE
  VIDEO
  POLL
  ANNOUNCEMENT
}

model Comment {
  id        String   @id @default(auto()) @map("_id") @db.ObjectId
  postId    String   @db.ObjectId
  authorId  String   @db.ObjectId
  content   String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  post   Post @relation(fields: [postId], references: [id], onDelete: Cascade)
  author User @relation(fields: [authorId], references: [id], onDelete: Cascade)

  @@map("comments")
}

model LeaderboardEntry {
  id        String   @id @default(auto()) @map("_id") @db.ObjectId
  userId    String   @db.ObjectId
  points    Int      @default(0)
  rank      Int?
  period    String   @default("all_time")
  updatedAt DateTime @updatedAt

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([userId, period])
  @@map("leaderboard_entries")
}

// ─── CAMPAIGNS ────────────────────────────────────────────────────────────────

model Campaign {
  id          String         @id @default(auto()) @map("_id") @db.ObjectId
  name        String
  type        CampaignType
  subject     String?
  body        String
  status      CampaignStatus @default(DRAFT)
  scheduledAt DateTime?
  sentAt      DateTime?
  recipients  Int            @default(0)
  createdAt   DateTime       @default(now())
  updatedAt   DateTime       @updatedAt

  stats CampaignStat[]

  @@map("campaigns")
}

enum CampaignType {
  EMAIL
  WHATSAPP
  PUSH
}

enum CampaignStatus {
  DRAFT
  SCHEDULED
  SENT
  FAILED
}

model CampaignStat {
  id         String     @id @default(auto()) @map("_id") @db.ObjectId
  campaignId String     @db.ObjectId
  userId     String     @db.ObjectId
  action     StatAction
  createdAt  DateTime   @default(now())

  campaign Campaign @relation(fields: [campaignId], references: [id], onDelete: Cascade)
  user     User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("campaign_stats")
}

enum StatAction {
  SENT
  DELIVERED
  OPENED
  CLICKED
}

// ─── CERTIFICATES ─────────────────────────────────────────────────────────────

model CertificateTemplate {
  id           String   @id @default(auto()) @map("_id") @db.ObjectId
  name         String
  htmlBody     String
  logoUrl      String?
  signatureUrl String?
  isDefault    Boolean  @default(false)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  certificates Certificate[]

  @@map("certificate_templates")
}

model Certificate {
  id         String   @id @default(auto()) @map("_id") @db.ObjectId
  userId     String   @db.ObjectId
  courseId   String   @db.ObjectId
  templateId String   @db.ObjectId
  fileUrl    String?
  issuedAt   DateTime @default(now())

  user     User                @relation(fields: [userId], references: [id], onDelete: Cascade)
  course   Course              @relation(fields: [courseId], references: [id], onDelete: Cascade)
  template CertificateTemplate @relation(fields: [templateId], references: [id])

  @@unique([userId, courseId])
  @@map("certificates")
}

// ─── LANDING PAGES ────────────────────────────────────────────────────────────

model LandingPage {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId
  title       String
  slug        String   @unique
  content     Json
  isPublished Boolean  @default(false)
  seoTitle    String?
  seoDesc     String?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@map("landing_pages")
}

// ─── NOTIFICATIONS ────────────────────────────────────────────────────────────

model Notification {
  id        String   @id @default(auto()) @map("_id") @db.ObjectId
  userId    String   @db.ObjectId
  title     String
  body      String
  link      String?
  isRead    Boolean  @default(false)
  createdAt DateTime @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("notifications")
}
```

---

## 8. Source Code — Config Files

### `prisma.config.ts`

```typescript
import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    url: process.env["DATABASE_URL"],
  },
});
```

### `package.json`

```json
{
  "name": "lms-platform",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint"
  },
  "dependencies": {
    "@auth/prisma-adapter": "^2.11.2",
    "@hello-pangea/dnd": "^18.0.1",
    "@hookform/resolvers": "^5.2.2",
    "@prisma/client": "^7.8.0",
    "@stripe/stripe-js": "^9.4.0",
    "bcryptjs": "^3.0.3",
    "date-fns": "^4.1.0",
    "lucide-react": "^1.14.0",
    "next": "16.2.4",
    "next-auth": "^5.0.0-beta.31",
    "prisma": "^7.8.0",
    "pusher": "^5.3.3",
    "pusher-js": "^8.5.0",
    "react": "19.2.4",
    "react-dom": "19.2.4",
    "react-hook-form": "^7.75.0",
    "recharts": "^3.8.1",
    "resend": "^6.12.2",
    "stripe": "^22.1.0",
    "zod": "^4.4.3",
    "zustand": "^5.0.13"
  },
  "devDependencies": {
    "@types/bcryptjs": "^2.4.6",
    "@types/node": "^20",
    "@types/react": "^19",
    "@types/react-dom": "^19",
    "dotenv": "^17.4.2",
    "eslint": "^9",
    "eslint-config-next": "16.2.4",
    "typescript": "^5"
  }
}
```

### `src/lib/db.ts`

```typescript
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const db =
  globalForPrisma.prisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
```

### `src/lib/auth.ts`

```typescript
import NextAuth from "next-auth";
import { PrismaAdapter } from "@auth/prisma-adapter";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { db } from "@/lib/db";
import bcrypt from "bcryptjs";
import { z } from "zod";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const { handlers, signIn, signOut, auth } = NextAuth({
  adapter: PrismaAdapter(db),
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    Credentials({
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const user = await db.user.findUnique({
          where: { email: parsed.data.email },
        });
        if (!user || !user.password) return null;

        const valid = await bcrypt.compare(parsed.data.password, user.password);
        if (!valid) return null;

        return user;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as any).role;
      }
      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id as string;
        (session.user as any).role = token.role;
      }
      return session;
    },
  },
});
```

---

## 9. Source Code — Globals & Layout

### `src/app/globals.css`

```css
/* ─── Design Tokens ──────────────────────────────────────────────────────────── */
:root {
  /* Brand */
  --color-primary:       #f97316;
  --color-primary-dark:  #ea6a0a;
  --color-primary-light: #fff7ed;

  /* Neutrals */
  --color-white:         #ffffff;
  --color-bg:            #f8f9fa;
  --color-surface:       #ffffff;
  --color-border:        #e5e7eb;
  --color-border-light:  #f3f4f6;

  /* Text */
  --color-text-primary:   #111827;
  --color-text-secondary: #6b7280;
  --color-text-muted:     #9ca3af;
  --color-text-inverted:  #ffffff;

  /* Status */
  --color-success:        #16a34a;
  --color-success-bg:     #f0fdf4;
  --color-warning:        #d97706;
  --color-warning-bg:     #fffbeb;
  --color-danger:         #dc2626;
  --color-danger-bg:      #fef2f2;
  --color-info:           #2563eb;
  --color-info-bg:        #eff6ff;

  /* Semantic surfaces */
  --color-sidebar-bg:     #ffffff;
  --color-sidebar-border: #f3f4f6;
  --color-card-bg:        #ffffff;
  --color-card-shadow:    0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.04);

  /* Spacing scale */
  --space-1:  4px;  --space-2:  8px;  --space-3:  12px;
  --space-4:  16px; --space-5:  20px; --space-6:  24px;
  --space-8:  32px; --space-10: 40px; --space-12: 48px;

  /* Typography */
  --font-sans: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  --font-size-xs:   11px;
  --font-size-sm:   13px;
  --font-size-base: 14px;
  --font-size-md:   15px;
  --font-size-lg:   18px;
  --font-size-xl:   20px;
  --font-size-2xl:  24px;
  --font-size-3xl:  30px;

  /* Border radius */
  --radius-sm:   6px;
  --radius-md:   8px;
  --radius-lg:   12px;
  --radius-xl:   16px;
  --radius-full: 9999px;

  /* Transitions */
  --transition-fast: 120ms ease;
  --transition-base: 200ms ease;
}

/* ─── Reset ──────────────────────────────────────────────────────────────────── */
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
html { height: 100%; font-size: 16px; -webkit-font-smoothing: antialiased; }
body {
  height: 100%;
  font-family: var(--font-sans);
  font-size: var(--font-size-base);
  color: var(--color-text-primary);
  background-color: var(--color-bg);
  line-height: 1.5;
}
a { color: inherit; text-decoration: none; }
button { font-family: inherit; cursor: pointer; border: none; background: none; }
input, textarea, select { font-family: inherit; font-size: inherit; }
img { max-width: 100%; display: block; }
ul, ol { list-style: none; }

/* Scrollbar */
::-webkit-scrollbar { width: 5px; height: 5px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: var(--color-border); border-radius: var(--radius-full); }
::-webkit-scrollbar-thumb:hover { background: var(--color-text-muted); }

/* Focus */
:focus-visible { outline: 2px solid var(--color-primary); outline-offset: 2px; }
```

### `src/app/layout.tsx`

```typescript
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "LearnHub – Launch Courses That Sell While You Sleep",
  description: "All-in-one LMS: courses, community, campaigns, certificates & landing pages.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.className}>
      <body>{children}</body>
    </html>
  );
}
```

### `src/app/page.tsx`

```typescript
import { redirect } from "next/navigation";
export default function Home() {
  redirect("/dashboard");
}
```

### `src/app/(dashboard)/layout.tsx`

```typescript
import { Sidebar } from "@/components/layout/Sidebar";
import styles from "./layout.module.css";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.shell}>
      <Sidebar />
      <main className={styles.main}>{children}</main>
    </div>
  );
}
```

### `src/app/(dashboard)/layout.module.css`

```css
.shell {
  display: flex;
  height: 100vh;
  background: var(--color-bg);
  overflow: hidden;
}
.main {
  flex: 1;
  overflow-y: auto;
  min-width: 0;
}
```

---

## 10. Source Code — UI Components

### `src/components/ui/Button.tsx`

```typescript
import React from "react";
import styles from "./Button.module.css";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type Size    = "sm" | "md" | "lg" | "icon";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export function Button({ variant = "primary", size = "md", className = "", children, ...props }: ButtonProps) {
  return (
    <button className={[styles.btn, styles[variant], styles[size], className].filter(Boolean).join(" ")} {...props}>
      {children}
    </button>
  );
}
```

### `src/components/ui/Button.module.css`

```css
.btn {
  display: inline-flex; align-items: center; justify-content: center;
  gap: 6px; font-size: var(--font-size-sm); font-weight: 500;
  border-radius: var(--radius-md); border: 1.5px solid transparent;
  cursor: pointer; white-space: nowrap; line-height: 1;
  transition: background var(--transition-fast), border-color var(--transition-fast),
              color var(--transition-fast), box-shadow var(--transition-fast);
}
.btn:disabled { opacity: 0.5; cursor: not-allowed; }

.sm   { padding: 6px 12px;  font-size: var(--font-size-xs); }
.md   { padding: 8px 16px;  font-size: var(--font-size-sm); }
.lg   { padding: 10px 20px; font-size: var(--font-size-base); }
.icon { padding: 7px; }

.primary { background: var(--color-primary); color: #fff; border-color: var(--color-primary); }
.primary:hover:not(:disabled) { background: var(--color-primary-dark); border-color: var(--color-primary-dark); }

.secondary { background: var(--color-border-light); color: var(--color-text-primary); border-color: var(--color-border-light); }
.secondary:hover:not(:disabled) { background: var(--color-border); }

.outline { background: transparent; color: var(--color-text-primary); border-color: var(--color-border); }
.outline:hover:not(:disabled) { background: var(--color-border-light); }

.ghost { background: transparent; color: var(--color-text-secondary); border-color: transparent; }
.ghost:hover:not(:disabled) { background: var(--color-border-light); color: var(--color-text-primary); }

.danger { background: var(--color-danger); color: white; border-color: var(--color-danger); }
.danger:hover:not(:disabled) { background: #b91c1c; }
```

### `src/components/ui/Card.tsx`

```typescript
import React from "react";
import styles from "./Card.module.css";

export function Card({ className = "", children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={[styles.card, className].filter(Boolean).join(" ")} {...props}>{children}</div>;
}
export function CardHeader({ className = "", children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={[styles.header, className].filter(Boolean).join(" ")} {...props}>{children}</div>;
}
export function CardTitle({ className = "", children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={[styles.title, className].filter(Boolean).join(" ")} {...props}>{children}</h3>;
}
export function CardContent({ className = "", children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={[styles.content, className].filter(Boolean).join(" ")} {...props}>{children}</div>;
}
export function CardFooter({ className = "", children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={[styles.footer, className].filter(Boolean).join(" ")} {...props}>{children}</div>;
}
```

### `src/components/ui/Card.module.css`

```css
.card {
  background: var(--color-card-bg);
  border-radius: var(--radius-lg);
  box-shadow: var(--color-card-shadow);
  border: 1px solid var(--color-border-light);
  overflow: hidden;
}
.header {
  padding: var(--space-4) var(--space-5);
  border-bottom: 1px solid var(--color-border-light);
  display: flex; align-items: center; justify-content: space-between; gap: var(--space-3);
}
.title { font-size: var(--font-size-md); font-weight: 600; color: var(--color-text-primary); }
.content { padding: var(--space-5); }
.footer {
  padding: var(--space-4) var(--space-5);
  border-top: 1px solid var(--color-border-light);
  display: flex; align-items: center; justify-content: flex-end; gap: var(--space-3);
}
```

### `src/components/ui/Badge.tsx`

```typescript
import React from "react";
import styles from "./Badge.module.css";

type BadgeVariant = "default" | "primary" | "success" | "warning" | "danger" | "info" | "outline";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({ variant = "default", className = "", children, ...props }: BadgeProps) {
  return (
    <span className={[styles.badge, styles[variant], className].filter(Boolean).join(" ")} {...props}>
      {children}
    </span>
  );
}
```

### `src/components/ui/Badge.module.css`

```css
.badge {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 2px 8px; font-size: var(--font-size-xs); font-weight: 500;
  border-radius: var(--radius-full); white-space: nowrap; line-height: 1.6;
}
.default { background: var(--color-border-light); color: var(--color-text-secondary); }
.primary { background: var(--color-primary-light); color: var(--color-primary); }
.success { background: var(--color-success-bg);    color: var(--color-success); }
.warning { background: var(--color-warning-bg);    color: var(--color-warning); }
.danger  { background: var(--color-danger-bg);     color: var(--color-danger); }
.info    { background: var(--color-info-bg);       color: var(--color-info); }
.outline { background: transparent; color: var(--color-text-secondary); border: 1.5px solid var(--color-border); }
```

### `src/components/ui/Input.tsx`

```typescript
import React from "react";
import styles from "./Input.module.css";

export function Input({ className = "", ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={[styles.input, className].filter(Boolean).join(" ")} {...props} />;
}

export function Textarea({ className = "", ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={[styles.input, styles.textarea, className].filter(Boolean).join(" ")} {...props} />;
}
```

### `src/components/ui/Input.module.css`

```css
.input {
  width: 100%; padding: 8px 12px;
  font-size: var(--font-size-sm); color: var(--color-text-primary);
  background: var(--color-white); border: 1.5px solid var(--color-border);
  border-radius: var(--radius-md); outline: none;
  transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
}
.input::placeholder { color: var(--color-text-muted); }
.input:focus { border-color: var(--color-primary); box-shadow: 0 0 0 3px rgba(249,115,22,0.12); }
.input:disabled { background: var(--color-border-light); cursor: not-allowed; opacity: 0.7; }
.textarea { resize: vertical; min-height: 90px; line-height: 1.6; }
```

### `src/components/ui/Label.tsx`

```typescript
import styles from "./Label.module.css";

export function Label({ children, className = "", ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label className={[styles.label, className].filter(Boolean).join(" ")} {...props}>
      {children}
    </label>
  );
}
```

### `src/components/ui/Label.module.css`

```css
.label {
  display: block;
  font-size: var(--font-size-sm);
  font-weight: 500;
  color: var(--color-text-primary);
  margin-bottom: 4px;
}
```

### `src/components/ui/Tabs.tsx`

```typescript
"use client";
import { createContext, useContext, useState } from "react";
import styles from "./Tabs.module.css";

const TabsCtx = createContext<{ active: string; setActive: (v: string) => void }>({
  active: "", setActive: () => {},
});

export function Tabs({ defaultValue, children, className = "" }: { defaultValue: string; children: React.ReactNode; className?: string }) {
  const [active, setActive] = useState(defaultValue);
  return (
    <TabsCtx.Provider value={{ active, setActive }}>
      <div className={[styles.root, className].filter(Boolean).join(" ")}>{children}</div>
    </TabsCtx.Provider>
  );
}

export function TabsList({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={[styles.list, className].filter(Boolean).join(" ")} role="tablist">{children}</div>;
}

export function TabsTrigger({ value, children }: { value: string; children: React.ReactNode }) {
  const { active, setActive } = useContext(TabsCtx);
  return (
    <button
      role="tab"
      aria-selected={active === value}
      className={[styles.trigger, active === value ? styles.triggerActive : ""].join(" ")}
      onClick={() => setActive(value)}
    >
      {children}
    </button>
  );
}

export function TabsContent({ value, children, className = "" }: { value: string; children: React.ReactNode; className?: string }) {
  const { active } = useContext(TabsCtx);
  return (
    <div role="tabpanel" className={[active === value ? styles.panelActive : styles.panel, className].filter(Boolean).join(" ")}>
      {children}
    </div>
  );
}
```

### `src/components/ui/Tabs.module.css`

```css
.root { display: flex; flex-direction: column; }
.list {
  display: inline-flex; gap: 2px;
  background: var(--color-border-light);
  border-radius: var(--radius-md); padding: 3px;
  width: fit-content; margin-bottom: var(--space-4);
}
.trigger {
  padding: 5px 14px; font-size: var(--font-size-sm); font-weight: 500;
  color: var(--color-text-secondary); border-radius: calc(var(--radius-md) - 2px);
  cursor: pointer; background: transparent; border: none;
  transition: background var(--transition-fast), color var(--transition-fast);
}
.trigger:hover { color: var(--color-text-primary); }
.triggerActive { background: var(--color-white); color: var(--color-text-primary); box-shadow: 0 1px 3px rgba(0,0,0,.08); }
.panel { display: none; }
.panelActive { display: block; }
```

### `src/components/ui/Select.tsx`

```typescript
import React from "react";
import styles from "./Select.module.css";

export function Select({ className = "", children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={[styles.select, className].filter(Boolean).join(" ")} {...props}>
      {children}
    </select>
  );
}
```

### `src/components/ui/Select.module.css`

```css
.select {
  width: 100%; padding: 8px 32px 8px 12px;
  font-size: var(--font-size-sm); color: var(--color-text-primary);
  background: var(--color-white) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%239ca3af' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E") no-repeat right 10px center;
  border: 1.5px solid var(--color-border);
  border-radius: var(--radius-md); outline: none; appearance: none; cursor: pointer;
  transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
}
.select:focus { border-color: var(--color-primary); box-shadow: 0 0 0 3px rgba(249,115,22,.12); }
```

### `src/components/ui/Avatar.tsx`

```typescript
import styles from "./Avatar.module.css";

type AvatarSize = "sm" | "md" | "lg" | "xl";

interface AvatarProps {
  src?: string; initials?: string; size?: AvatarSize; className?: string;
}

export function Avatar({ src, initials, size = "md", className = "" }: AvatarProps) {
  return (
    <div className={[styles.avatar, styles[size], className].filter(Boolean).join(" ")}>
      {src ? <img src={src} alt={initials} /> : <span>{initials}</span>}
    </div>
  );
}
```

### `src/components/ui/Avatar.module.css`

```css
.avatar {
  border-radius: var(--radius-full);
  background: var(--color-primary-light);
  color: var(--color-primary);
  display: flex; align-items: center; justify-content: center;
  font-weight: 600; flex-shrink: 0; overflow: hidden;
}
.avatar img { width: 100%; height: 100%; object-fit: cover; }
.sm { width: 28px; height: 28px; font-size: 10px; }
.md { width: 36px; height: 36px; font-size: 13px; }
.lg { width: 48px; height: 48px; font-size: 16px; }
.xl { width: 64px; height: 64px; font-size: 20px; }
```

### `src/components/ui/Progress.tsx`

```typescript
import styles from "./Progress.module.css";

interface ProgressProps { value: number; className?: string; }

export function Progress({ value, className = "" }: ProgressProps) {
  return (
    <div className={[styles.track, className].filter(Boolean).join(" ")}>
      <div className={styles.bar} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}
```

### `src/components/ui/Progress.module.css`

```css
.track { width: 100%; height: 6px; background: var(--color-border-light); border-radius: var(--radius-full); overflow: hidden; }
.bar { height: 100%; background: var(--color-primary); border-radius: var(--radius-full); transition: width 0.4s ease; }
```

---

## 11. Source Code — Layout Components

### `src/components/layout/Sidebar.tsx`

```typescript
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, LayoutDashboard, Users, MessageSquare, Send, Award, FileText, BarChart3, Settings } from "lucide-react";
import styles from "./Sidebar.module.css";
import { Avatar } from "@/components/ui/Avatar";

const navItems = [
  { href: "/dashboard",     icon: LayoutDashboard, label: "Dashboard" },
  { href: "/courses",       icon: BookOpen,         label: "Courses" },
  { href: "/members",       icon: Users,            label: "Members" },
  { href: "/community",     icon: MessageSquare,    label: "Community" },
  { href: "/campaigns",     icon: Send,             label: "Campaigns" },
  { href: "/certificates",  icon: Award,            label: "Certificates" },
  { href: "/landing-pages", icon: FileText,         label: "Landing Pages" },
  { href: "/analytics",     icon: BarChart3,        label: "Analytics" },
  { href: "/settings",      icon: Settings,         label: "Settings" },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className={styles.sidebar}>
      <Link href="/dashboard" className={styles.logo}>
        <div className={styles.logoIcon}><BookOpen /></div>
        <span className={styles.logoText}>LearnHub</span>
      </Link>

      <nav className={styles.nav}>
        {navItems.map(({ href, icon: Icon, label }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link key={href} href={href} className={[styles.navItem, active ? styles.active : ""].join(" ")}>
              <Icon />
              <span className={styles.navItemLabel}>{label}</span>
              {active && <span className={styles.activeDot} />}
            </Link>
          );
        })}
      </nav>

      <div className={styles.userFooter}>
        <div className={styles.userCard}>
          <Avatar initials="A" size="sm" />
          <div className={styles.userInfo}>
            <p className={styles.userName}>Admin</p>
            <p className={styles.userEmail}>admin@learnhub.com</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
```

### `src/components/layout/Sidebar.module.css`

```css
.sidebar {
  width: 240px; flex-shrink: 0; background: var(--color-sidebar-bg);
  border-right: 1px solid var(--color-sidebar-border);
  display: flex; flex-direction: column; height: 100vh;
  position: sticky; top: 0; overflow-y: auto;
}
.logo {
  display: flex; align-items: center; gap: 10px;
  padding: 20px 20px 18px; border-bottom: 1px solid var(--color-sidebar-border); text-decoration: none;
}
.logoIcon {
  width: 32px; height: 32px; background: var(--color-primary);
  border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; flex-shrink: 0;
}
.logoIcon svg { color: white; width: 16px; height: 16px; }
.logoText { font-size: var(--font-size-lg); font-weight: 700; color: var(--color-text-primary); }
.nav { flex: 1; padding: 12px 10px; display: flex; flex-direction: column; gap: 2px; }
.navItem {
  display: flex; align-items: center; gap: 10px; padding: 9px 12px;
  border-radius: var(--radius-md); font-size: var(--font-size-sm); font-weight: 500;
  color: var(--color-text-secondary); text-decoration: none;
  transition: background var(--transition-fast), color var(--transition-fast);
}
.navItem:hover { background: var(--color-border-light); color: var(--color-text-primary); }
.navItem svg { width: 16px; height: 16px; flex-shrink: 0; opacity: 0.6; }
.navItemLabel { flex: 1; }
.active { background: var(--color-primary-light); color: var(--color-primary); }
.active:hover { background: var(--color-primary-light); }
.active svg { opacity: 1; }
.activeDot { width: 6px; height: 6px; border-radius: var(--radius-full); background: var(--color-primary); flex-shrink: 0; }
.userFooter { padding: 12px 10px; border-top: 1px solid var(--color-sidebar-border); }
.userCard { display: flex; align-items: center; gap: 10px; padding: 8px 12px; border-radius: var(--radius-md); }
.userInfo { flex: 1; min-width: 0; }
.userName { font-size: var(--font-size-sm); font-weight: 600; color: var(--color-text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.userEmail { font-size: var(--font-size-xs); color: var(--color-text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
```

### `src/components/layout/Header.tsx`

```typescript
import { Bell, Search } from "lucide-react";
import styles from "./Header.module.css";

interface HeaderProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function Header({ title, description, action }: HeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.left}>
        <h1 className={styles.title}>{title}</h1>
        {description && <p className={styles.description}>{description}</p>}
      </div>
      <div className={styles.right}>
        <div className={styles.searchWrap}>
          <Search className={styles.searchIcon} />
          <input className={styles.searchInput} placeholder="Search..." />
        </div>
        <button className={styles.notifBtn} aria-label="Notifications">
          <Bell />
          <span className={styles.notifDot} />
        </button>
        {action}
      </div>
    </header>
  );
}
```

### `src/components/layout/Header.module.css`

```css
.header {
  position: sticky; top: 0; z-index: 20;
  background: var(--color-white); border-bottom: 1px solid var(--color-border-light);
  padding: 14px 24px; display: flex; align-items: center; justify-content: space-between; gap: var(--space-4);
}
.title { font-size: var(--font-size-xl); font-weight: 700; color: var(--color-text-primary); line-height: 1.2; }
.description { font-size: var(--font-size-sm); color: var(--color-text-secondary); margin-top: 2px; }
.right { display: flex; align-items: center; gap: var(--space-3); }
.searchWrap { position: relative; }
.searchIcon { position: absolute; left: 10px; top: 50%; transform: translateY(-50%); width: 14px; height: 14px; color: var(--color-text-muted); pointer-events: none; }
.searchInput {
  padding: 7px 12px 7px 32px; width: 200px; font-size: var(--font-size-sm);
  background: var(--color-border-light); border: 1.5px solid transparent;
  border-radius: var(--radius-md); outline: none; color: var(--color-text-primary);
  transition: background var(--transition-fast), border-color var(--transition-fast);
}
.searchInput::placeholder { color: var(--color-text-muted); }
.searchInput:focus { background: var(--color-white); border-color: var(--color-primary); }
.notifBtn {
  position: relative; width: 34px; height: 34px; border-radius: var(--radius-md);
  display: flex; align-items: center; justify-content: center;
  background: transparent; border: none; cursor: pointer; color: var(--color-text-secondary);
  transition: background var(--transition-fast);
}
.notifBtn:hover { background: var(--color-border-light); }
.notifBtn svg { width: 16px; height: 16px; }
.notifDot {
  position: absolute; top: 4px; right: 4px; width: 8px; height: 8px;
  background: var(--color-primary); border-radius: var(--radius-full); border: 2px solid white;
}
```

---

## 12. Source Code — Auth Pages

### `src/app/(auth)/auth.module.css`

```css
.screen {
  min-height: 100vh; background: linear-gradient(135deg, #fff7ed 0%, #fef3c7 100%);
  display: flex; align-items: center; justify-content: center; padding: 16px;
}
.card {
  background: var(--color-white); border-radius: var(--radius-xl);
  box-shadow: 0 8px 32px rgba(0,0,0,.12);
  width: 100%; max-width: 420px; padding: 36px 32px;
}
.logo { display: flex; align-items: center; justify-content: center; gap: 10px; margin-bottom: 28px; }
.logoIcon {
  width: 42px; height: 42px; background: var(--color-primary);
  border-radius: var(--radius-lg); display: flex; align-items: center; justify-content: center;
}
.logoIcon svg { width: 20px; height: 20px; color: #fff; }
.logoName { font-size: 22px; font-weight: 700; color: var(--color-text-primary); }
.heading { font-size: 20px; font-weight: 700; color: var(--color-text-primary); margin-bottom: 4px; }
.subheading { font-size: var(--font-size-sm); color: var(--color-text-secondary); margin-bottom: 20px; }
.form { display: flex; flex-direction: column; gap: 14px; }
.field { display: flex; flex-direction: column; gap: 5px; }
.pwRow { display: flex; align-items: center; justify-content: space-between; margin-bottom: 5px; }
.pwRow label { font-size: var(--font-size-sm); font-weight: 500; color: var(--color-text-primary); }
.forgotLink { font-size: 11px; color: var(--color-primary); text-decoration: none; }
.forgotLink:hover { text-decoration: underline; }
.divider { position: relative; text-align: center; margin: 4px 0; }
.divider::before { content: ""; position: absolute; top: 50%; left: 0; right: 0; height: 1px; background: var(--color-border-light); }
.dividerText { position: relative; background: var(--color-white); padding: 0 10px; font-size: 11px; color: var(--color-text-muted); text-transform: uppercase; letter-spacing: .04em; }
.googleBtn {
  width: 100%; display: flex; align-items: center; justify-content: center; gap: 8px;
  padding: 9px 16px; background: var(--color-white); border: 1px solid var(--color-border);
  border-radius: var(--radius-md); font-size: var(--font-size-sm); font-weight: 500;
  color: var(--color-text-primary); cursor: pointer; transition: background var(--transition-fast);
}
.googleBtn:hover { background: var(--color-bg); }
.googleBtn svg { width: 16px; height: 16px; flex-shrink: 0; }
.error { background: #fef2f2; color: #dc2626; font-size: var(--font-size-xs); padding: 8px 12px; border-radius: var(--radius-md); }
.footer { margin-top: 18px; text-align: center; font-size: var(--font-size-sm); color: var(--color-text-secondary); }
.footerLink { color: var(--color-primary); font-weight: 500; text-decoration: none; }
.footerLink:hover { text-decoration: underline; }
.spinner {
  width: 14px; height: 14px; border: 2px solid rgba(255,255,255,.4);
  border-top-color: #fff; border-radius: 50%; animation: spin .7s linear infinite;
  display: inline-block; margin-right: 6px;
}
@keyframes spin { to { transform: rotate(360deg); } }
```

### `src/app/(auth)/login/page.tsx`

```typescript
"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import styles from "../auth.module.css";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError("");
    const res = await signIn("credentials", { email, password, redirect: false });
    setLoading(false);
    if (res?.error) setError("Invalid email or password.");
    else router.push("/dashboard");
  }

  return (
    <div className={styles.screen}>
      <div className={styles.card}>
        <div className={styles.logo}>
          <div className={styles.logoIcon}><BookOpen /></div>
          <span className={styles.logoName}>LearnHub</span>
        </div>
        <h1 className={styles.heading}>Welcome back</h1>
        <p className={styles.subheading}>Sign in to your account to continue</p>

        <button className={styles.googleBtn} onClick={() => signIn("google", { callbackUrl: "/dashboard" })} type="button">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
          </svg>
          Continue with Google
        </button>

        <div className={styles.divider}><span className={styles.dividerText}>or continue with</span></div>

        <form onSubmit={handleSubmit} className={styles.form}>
          {error && <div className={styles.error}>{error}</div>}
          <div className={styles.field}>
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className={styles.field}>
            <div className={styles.pwRow}>
              <Label htmlFor="password">Password</Label>
              <Link href="/forgot-password" className={styles.forgotLink}>Forgot password?</Link>
            </div>
            <Input id="password" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <Button type="submit" variant="primary" size="md" disabled={loading} style={{ width: "100%" }}>
            {loading && <span className={styles.spinner} />} Sign in
          </Button>
        </form>

        <p className={styles.footer}>
          Don&apos;t have an account?{" "}
          <Link href="/register" className={styles.footerLink}>Sign up</Link>
        </p>
      </div>
    </div>
  );
}
```

### `src/app/(auth)/register/page.tsx`

```typescript
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import styles from "../auth.module.css";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName]         = useState("");
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError("");
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) setError(data.error || "Something went wrong.");
    else router.push("/login?registered=1");
  }

  return (
    <div className={styles.screen}>
      <div className={styles.card}>
        <div className={styles.logo}>
          <div className={styles.logoIcon}><BookOpen /></div>
          <span className={styles.logoName}>LearnHub</span>
        </div>
        <h1 className={styles.heading}>Create an account</h1>
        <p className={styles.subheading}>Start your learning journey today</p>

        <form onSubmit={handleSubmit} className={styles.form}>
          {error && <div className={styles.error}>{error}</div>}
          <div className={styles.field}>
            <Label htmlFor="name">Full Name</Label>
            <Input id="name" placeholder="John Doe" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className={styles.field}>
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className={styles.field}>
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" placeholder="Min. 8 characters" value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} required />
          </div>
          <Button type="submit" variant="primary" size="md" disabled={loading} style={{ width: "100%" }}>
            {loading && <span className={styles.spinner} />} Create Account
          </Button>
        </form>

        <p className={styles.footer}>
          Already have an account?{" "}
          <Link href="/login" className={styles.footerLink}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}
```

---

## 13. Source Code — Dashboard Pages

> All dashboard pages follow this pattern: a `page.tsx` file paired with a `*.module.css` file. The code below covers the key pages. All page files are found in `src/app/(dashboard)/`.

### API Routes

#### `src/app/api/auth/register/route.ts`

```typescript
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { z } from "zod";

const schema = z.object({
  name:     z.string().min(2),
  email:    z.string().email(),
  password: z.string().min(8),
});

export async function POST(req: Request) {
  try {
    const { name, email, password } = schema.parse(await req.json());
    const existing = await db.user.findUnique({ where: { email } });
    if (existing) return NextResponse.json({ error: "Email already in use." }, { status: 400 });
    const hashed = await bcrypt.hash(password, 12);
    await db.user.create({ data: { name, email, password: hashed } });
    return NextResponse.json({ success: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
```

#### `src/app/api/courses/route.ts`

```typescript
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { z } from "zod";

const schema = z.object({
  title:       z.string().min(3),
  slug:        z.string(),
  description: z.string().optional(),
  level:       z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).default("BEGINNER"),
  price:       z.number().default(0),
  category:    z.string().optional(),
});

export async function GET() {
  const courses = await db.course.findMany({
    include: { _count: { select: { enrollments: true, chapters: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(courses);
}

export async function POST(req: Request) {
  try {
    const data = schema.parse(await req.json());
    const existing = await db.course.findUnique({ where: { slug: data.slug } });
    const slug = existing ? `${data.slug}-${Date.now()}` : data.slug;
    const course = await db.course.create({ data: { ...data, slug } });
    return NextResponse.json(course, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
```

---

## 14. Source Code — Dashboard Pages

> Below are brief descriptions of each page. The full code is in the project files. Each is a self-contained `page.tsx` + `.module.css` pair.

| Route | File | Description |
|-------|------|-------------|
| `/dashboard` | `dashboard/page.tsx` | Stats grid, top courses, recent enrollments, campaign overview, leaderboard |
| `/courses` | `courses/page.tsx` | Course cards grid with status badges and filter |
| `/courses/new` | `courses/new/page.tsx` | Multi-field form to create a new course |
| `/courses/[courseId]` | `courses/[courseId]/page.tsx` | Course builder — chapter/lesson editor with drag-and-drop |
| `/members` | `members/page.tsx` | Member table with plan, progress, status columns |
| `/community` | `community/page.tsx` | Post feed with rooms sidebar and leaderboard |
| `/campaigns` | `campaigns/page.tsx` | Campaign list with stats (sent, open rate, click rate) |
| `/campaigns/new` | `campaigns/new/page.tsx` | Wizard form for email / WhatsApp / push campaigns |
| `/certificates` | `certificates/page.tsx` | Certificate template management and issued list |
| `/landing-pages` | `landing-pages/page.tsx` | Landing page cards and template picker |
| `/analytics` | `analytics/page.tsx` | Revenue charts, enrollment trends, top courses, geo map |
| `/settings` | `settings/page.tsx` | 6-tab settings: General, Domain, Security, Billing, Notifications, Integrations |

---

## 15. Deployment to Vercel

### Step 1 — Push code to GitHub

```bash
git init
git add .
git commit -m "Initial LearnHub commit"
git remote add origin https://github.com/YOUR_USERNAME/learnhub.git
git push -u origin main
```

### Step 2 — Import to Vercel

1. Go to [vercel.com](https://vercel.com) and log in.
2. Click **Add New → Project**.
3. Import your GitHub repository.
4. Framework preset will auto-detect **Next.js**.
5. Click **Environment Variables** and add all the values from your `.env` file.
   - Change `NEXTAUTH_URL` to your production domain, e.g. `https://learnhub.vercel.app`.
6. Click **Deploy**.

### Step 3 — Add your domain

1. In Vercel project → **Settings → Domains**.
2. Add your custom domain (e.g. `app.yourschool.com`).
3. Follow the DNS instructions to point your domain to Vercel.

### Step 4 — Post-deploy env update

After deployment, update the following in Vercel environment variables:
- `NEXTAUTH_URL` → `https://your-production-domain.com`
- Google OAuth redirect URI → add `https://your-production-domain.com/api/auth/callback/google` in Google Cloud Console.
- Stripe Webhook endpoint URL → update in Stripe Dashboard.

---

## 16. Post-Deploy Checklist

- [ ] MongoDB Atlas: whitelist Vercel IP ranges (`0.0.0.0/0` for simplicity, or use fixed Vercel IPs)
- [ ] Run `npx prisma generate` (Vercel does this via `postinstall` automatically)
- [ ] Test registration at `/register` — confirm user is created in MongoDB
- [ ] Test Google OAuth login — confirm redirect works end-to-end
- [ ] Test course creation at `/courses/new`
- [ ] Verify Stripe webhooks are firing in Stripe Dashboard → Webhooks
- [ ] Send a test email via Resend to confirm SMTP is working
- [ ] Confirm `AUTH_SECRET` is set — without it NextAuth will fail silently

---

## 17. What to Build Next (Roadmap)

These features are **UI-complete but not yet wired to the backend**. The developer needs to implement the API routes and connect the frontend forms.

### High Priority (Required for Launch)

| Feature | What to build |
|---------|--------------|
| **Course video upload** | Integrate a video host (Mux or Cloudflare Stream). Add `POST /api/lessons/:id/video` route. Wire the upload button in the course builder. |
| **Student-facing course player** | Create `/learn/[courseId]/[lessonId]` route. Show video player, mark lessons complete, track `LessonProgress`. |
| **Stripe checkout** | Add `POST /api/checkout` to create a Stripe Checkout session. Add webhook handler at `/api/webhooks/stripe` to create `Enrollment` on `checkout.session.completed`. |
| **Auth middleware** | Create `middleware.ts` in `/src` to protect all `/dashboard` and `/learn` routes. Redirect unauthenticated users to `/login`. |
| **Real user session in Sidebar** | Replace hardcoded "Admin" with `useSession()` from NextAuth. |

### Medium Priority

| Feature | What to build |
|---------|--------------|
| **Real campaign sending** | Wire `/api/campaigns/:id/send` to call Resend (email) or Twilio (WhatsApp). Update campaign `status` to `SENT`. |
| **Community real-time posts** | Use Pusher channels. On `POST /api/posts`, trigger a Pusher event. Subscribe in `community/page.tsx`. |
| **Certificate PDF generation** | Use a library like `@react-pdf/renderer` or Puppeteer to render the `CertificateTemplate.htmlBody` to a PDF. Store URL in `Certificate.fileUrl`. |
| **Landing page builder** | Wire the "Edit" button to open a block-based builder. Save `content` as JSON to `LandingPage.content`. Render the page at `/p/[slug]`. |
| **Analytics real data** | Replace mock chart data in `analytics/page.tsx` with real DB aggregations via `db.enrollment.groupBy(...)` etc. |

### Low Priority / Nice to Have

| Feature | Description |
|---------|-------------|
| Mobile responsive sidebar | Add a hamburger menu for screens < 768px |
| Dark mode | Add `[data-theme="dark"]` overrides in `globals.css` and a toggle in Settings |
| Email verification | Send verification email on register via Resend. Add `/api/auth/verify-email` route. |
| Password reset | Add `/forgot-password` and `/reset-password` pages + API routes. |
| Admin role guard | Add `role: ADMIN` check on all instructor-level API routes. |
| Student enrollment page | `/my-courses` listing all enrolled courses with progress. |

---

*Document generated: May 2026 — LearnHub v0.1.0*
