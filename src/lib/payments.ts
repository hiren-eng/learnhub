import { db } from "@/lib/db";

// Payment bookkeeping for memberships and course purchases. Razorpay retries a
// webhook on any non-2xx and events can be replayed, so fulfilment must be
// idempotent: running it twice leaves exactly the same rows behind.
//
// The Razorpay order id is the idempotency key throughout — it exists before
// the buyer sees the payment sheet, and both confirmation paths (the signed
// browser handback and the webhook) carry it.

export interface PendingPaymentInput {
  userId: string;
  /** Exactly one of these: a one-off course purchase, or a membership term. */
  courseId?: string | null;
  planId?: string | null;
  amount: number;
  currency: string;
  razorpayOrderId: string;
}

export async function recordPendingPayment(input: PendingPaymentInput) {
  return db.payment.upsert({
    where: { razorpayOrderId: input.razorpayOrderId },
    update: {},
    create: {
      userId: input.userId,
      courseId: input.courseId ?? null,
      planId: input.planId ?? null,
      amount: input.amount,
      currency: input.currency.toUpperCase(),
      status: "PENDING",
      provider: "razorpay",
      razorpayOrderId: input.razorpayOrderId,
    },
  });
}

export interface FulfilmentResult {
  status: "fulfilled" | "already-fulfilled" | "unknown-order";
  courseId?: string;
  planId?: string;
  userId?: string;
}

/**
 * Marks an order paid and grants access. Safe to call repeatedly: the enrolment
 * is upserted and an already-SUCCEEDED payment short-circuits.
 */
export async function markPaymentSucceeded(
  razorpayOrderId: string,
  razorpayPaymentId?: string | null
): Promise<FulfilmentResult> {
  const payment = await db.payment.findUnique({ where: { razorpayOrderId } });
  if (!payment) return { status: "unknown-order" };

  const alreadyDone = payment.status === "SUCCEEDED";

  if (!alreadyDone) {
    await db.payment.update({
      where: { id: payment.id },
      data: { status: "SUCCEEDED", ...(razorpayPaymentId ? { razorpayPaymentId } : {}) },
    });
  } else if (razorpayPaymentId && !payment.razorpayPaymentId) {
    await db.payment.update({ where: { id: payment.id }, data: { razorpayPaymentId } });
  }

  // Grant access regardless of the prior status — if a previous run recorded the
  // payment but died before enrolling, this repairs it.
  if (payment.courseId) {
    await db.enrollment.upsert({
      where: { userId_courseId: { userId: payment.userId, courseId: payment.courseId } },
      update: {},
      create: { userId: payment.userId, courseId: payment.courseId },
    });
  }

  // Membership terms. There is no unique constraint to upsert against (a member
  // may buy several terms over time), so the order id is the idempotency key —
  // a replayed webhook finds the row it already created.
  if (payment.planId) {
    const existing = await db.membership.findFirst({ where: { razorpayOrderId } });
    if (!existing) {
      const plan = await db.membershipPlan.findUnique({ where: { id: payment.planId } });
      const months = plan?.months ?? monthsForInterval(plan?.interval);
      const startDate = new Date();
      const endDate = new Date(startDate);
      endDate.setMonth(endDate.getMonth() + months);
      await db.membership.create({
        data: {
          userId: payment.userId,
          planId: payment.planId,
          status: "ACTIVE",
          startDate,
          endDate,
          razorpayOrderId,
        },
      });
    }
  }

  return {
    status: alreadyDone ? "already-fulfilled" : "fulfilled",
    courseId: payment.courseId ?? undefined,
    planId: payment.planId ?? undefined,
    userId: payment.userId,
  };
}

function monthsForInterval(interval?: string): number {
  switch (interval) {
    case "MONTHLY":
      return 1;
    case "QUARTERLY":
      return 3;
    case "SEMIANNUAL":
      return 6;
    case "LIFETIME":
      // Effectively unbounded; a century is long enough and keeps endDate typed.
      return 1200;
    default:
      return 12;
  }
}

export async function markPaymentFailed(
  razorpayOrderId: string,
  status: "FAILED" | "REFUNDED" = "FAILED"
) {
  try {
    await db.payment.updateMany({ where: { razorpayOrderId }, data: { status } });
  } catch {
    /* bookkeeping only — never block the webhook response */
  }
}

/**
 * Where a buyer lands once their payment clears. Derived from what they bought
 * rather than passed in by the browser, so the success page can't be forged.
 */
export async function destinationFor(result: FulfilmentResult): Promise<string> {
  if (result.planId) return "/community?joined=1";
  if (result.courseId) {
    const lesson = await db.lesson
      .findFirst({
        where: { isPublished: true, chapter: { courseId: result.courseId, isPublished: true } },
        orderBy: [{ chapter: { position: "asc" } }, { position: "asc" }],
        select: { id: true },
      })
      .catch(() => null);
    return lesson
      ? `/learn/${result.courseId}/${lesson.id}`
      : `/my-learning?purchased=${result.courseId}`;
  }
  return "/my-learning";
}
