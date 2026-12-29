import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/api-auth";
import {
  RAZORPAY_UNCONFIGURED_MESSAGE,
  createOrder,
  getRazorpayKeyId,
  isRazorpayConfigured,
} from "@/lib/razorpay";
import { recordPendingPayment } from "@/lib/payments";
import { BRAND } from "@/lib/site-content";
import { CURRENCY } from "@/lib/utils";

export const runtime = "nodejs";

/* Two things are sold here: a single paid course, and a membership term.
 * Exactly one id per request — the branches share the Razorpay plumbing and
 * nothing else.
 *
 * This opens an order and hands it back for the browser to pay in place. The
 * seat/enrolment is granted only once the money is confirmed, by
 * POST /api/checkout/confirm (signed handback) or the Razorpay webhook —
 * whichever arrives first. Nothing the browser says is trusted on its own. */

const schema = z.union([
  z.object({ courseId: z.string().min(1) }),
  z.object({ planId: z.string().min(1) }),
]);

interface CheckoutLine {
  name: string;
  description: string | null;
  amount: number;
  courseId: string | null;
  planId: string | null;
}

export async function POST(req: Request) {
  const { session, error } = await requireUser();
  if (error) return error;
  const userId = session.user.id;

  let body: z.infer<typeof schema>;
  try {
    body = schema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const line =
    "planId" in body
      ? await buildPlanLine(body.planId, userId)
      : await buildCourseLine(body.courseId, userId);
  if ("error" in line) return line.error;

  // Checked before touching the gateway so an unconfigured install answers
  // clearly instead of throwing a 500.
  if (!isRazorpayConfigured()) {
    return NextResponse.json({ error: RAZORPAY_UNCONFIGURED_MESSAGE }, { status: 503 });
  }

  try {
    // Rupees throughout — see CURRENCY in src/lib/utils.ts. createOrder converts
    // to paise, which is the only unit Razorpay accepts.
    const order = await createOrder({
      amountInRupees: line.amount,
      currency: CURRENCY,
      receipt: `${line.planId ? "plan" : "course"}_${(line.planId ?? line.courseId ?? "").slice(-16)}`,
      notes: {
        userId,
        ...(line.courseId ? { courseId: line.courseId } : {}),
        ...(line.planId ? { planId: line.planId } : {}),
      },
    });

    await recordPendingPayment({
      userId,
      courseId: line.courseId,
      planId: line.planId,
      amount: line.amount,
      currency: CURRENCY,
      razorpayOrderId: order.id,
    });

    return NextResponse.json({
      pay: {
        orderId: order.id,
        // Paise, as Razorpay Checkout expects.
        amount: order.amount,
        currency: order.currency,
        keyId: getRazorpayKeyId(),
        name: BRAND.name,
        description: line.name,
        prefill: {
          name: session.user.name ?? "",
          email: session.user.email ?? "",
          contact: "",
        },
      },
    });
  } catch (err) {
    console.error("[checkout] failed:", (err as Error).message);
    return NextResponse.json({ error: "Couldn't start checkout. Please try again." }, { status: 502 });
  }
}

async function buildCourseLine(
  courseId: string,
  userId: string
): Promise<CheckoutLine | { error: NextResponse }> {
  const course = await db.course.findFirst({ where: { id: courseId, isPublished: true } });
  if (!course) return { error: NextResponse.json({ error: "Course not found." }, { status: 404 }) };

  if (course.isFree || course.price <= 0) {
    return {
      error: NextResponse.json(
        { error: "This course is free — use the enrol button instead." },
        { status: 400 }
      ),
    };
  }

  const existing = await db.enrollment.findUnique({
    where: { userId_courseId: { userId, courseId } },
  });
  if (existing) {
    return {
      error: NextResponse.json({ error: "You're already enrolled in this course." }, { status: 409 }),
    };
  }

  return {
    name: course.title,
    description: course.description,
    amount: course.price,
    courseId: course.id,
    planId: null,
  };
}

async function buildPlanLine(
  planId: string,
  userId: string
): Promise<CheckoutLine | { error: NextResponse }> {
  const plan = await db.membershipPlan.findFirst({ where: { id: planId, isActive: true } });
  if (!plan) return { error: NextResponse.json({ error: "Plan not found." }, { status: 404 }) };

  // A live term should be extended by hand (the 6→12 upgrade path in the FAQ)
  // rather than silently charged twice.
  const live = await db.membership.findFirst({
    where: { userId, status: "ACTIVE", OR: [{ endDate: null }, { endDate: { gt: new Date() } }] },
  });
  if (live) {
    return {
      error: NextResponse.json(
        { error: "You already have an active membership — write to us to change your plan." },
        { status: 409 }
      ),
    };
  }

  return {
    name: `${plan.name} membership`,
    description: plan.description,
    amount: plan.price,
    courseId: null,
    planId: plan.id,
  };
}
