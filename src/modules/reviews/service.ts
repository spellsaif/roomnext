import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { ensureSchema } from "@/db/bootstrap";
import { businesses, reviewReports, reviews, users } from "@/db/schema";
import { hasPermission, PERMISSION_SLUGS } from "@/modules/auth/rbac";
import { ForbiddenError } from "@/modules/auth/session";
import { NotFoundError, ValidationError } from "@/modules/properties/service";
import { recordAuditLog } from "@/modules/admin/audit";

export async function getBusinessReviews(businessId: string) {
  await ensureSchema();
  return db
    .select({
      review: reviews,
      authorName: users.name,
    })
    .from(reviews)
    .innerJoin(users, eq(reviews.authorId, users.id))
    .where(and(eq(reviews.businessId, businessId), eq(reviews.status, "visible")))
    .orderBy(desc(reviews.createdAt));
}

export async function submitReview(
  authorId: string,
  businessId: string,
  input: { rating: number; title: string; comment: string }
) {
  await ensureSchema();
  const [biz] = await db
    .select()
    .from(businesses)
    .where(eq(businesses.id, businessId))
    .limit(1);
  if (!biz || biz.status !== "approved") {
    throw new NotFoundError("Approved business not found");
  }
  if (biz.ownerId === authorId) {
    throw new ValidationError("Owners cannot review their own business");
  }
  if (input.rating < 1 || input.rating > 5) {
    throw new ValidationError("Rating must be between 1 and 5");
  }

  const [rev] = await db
    .insert(reviews)
    .values({
      businessId,
      authorId,
      rating: input.rating,
      title: input.title,
      comment: input.comment,
      status: "visible",
    })
    .returning();
  return rev;
}

export async function replyToReview(ownerId: string, reviewId: string, reply: string) {
  await ensureSchema();
  const [rev] = await db.select().from(reviews).where(eq(reviews.id, reviewId)).limit(1);
  if (!rev) throw new NotFoundError("Review not found");

  const [biz] = await db
    .select()
    .from(businesses)
    .where(eq(businesses.id, rev.businessId))
    .limit(1);
  if (!biz || biz.ownerId !== ownerId) {
    throw new ForbiddenError("Only the business owner can reply to reviews");
  }

  const [updated] = await db
    .update(reviews)
    .set({ ownerReply: reply, ownerRepliedAt: new Date() })
    .where(eq(reviews.id, reviewId))
    .returning();
  return updated;
}

export async function moderateReview(
  moderatorId: string,
  reviewId: string,
  status: "visible" | "hidden"
) {
  await ensureSchema();
  if (!(await hasPermission(moderatorId, PERMISSION_SLUGS.REVIEW_MODERATE))) {
    throw new ForbiddenError("Missing permission: review.moderate");
  }

  const [updated] = await db
    .update(reviews)
    .set({ status })
    .where(eq(reviews.id, reviewId))
    .returning();
  if (!updated) throw new NotFoundError("Review not found");

  await recordAuditLog({
    actorId: moderatorId,
    action: `review.${status}`,
    targetType: "review",
    targetId: reviewId,
  });
  return updated;
}

export async function reportReview(
  reporterId: string,
  reviewId: string,
  input: { reason: string; details?: string }
) {
  await ensureSchema();
  const [rev] = await db.select().from(reviews).where(eq(reviews.id, reviewId)).limit(1);
  if (!rev) throw new NotFoundError("Review not found");

  const [report] = await db
    .insert(reviewReports)
    .values({
      reviewId,
      reporterId,
      reason: input.reason,
      details: input.details ?? null,
      status: "open",
    })
    .returning();
  return report;
}

export async function getReviewModerationQueue() {
  await ensureSchema();
  const allReviews = await db
    .select({
      review: reviews,
      businessName: businesses.name,
      businessSlug: businesses.slug,
      authorName: users.name,
      authorEmail: users.email,
    })
    .from(reviews)
    .innerJoin(businesses, eq(reviews.businessId, businesses.id))
    .innerJoin(users, eq(reviews.authorId, users.id))
    .orderBy(desc(reviews.createdAt));

  const reports = await db
    .select({
      report: reviewReports,
      reporterName: users.name,
    })
    .from(reviewReports)
    .innerJoin(users, eq(reviewReports.reporterId, users.id))
    .orderBy(desc(reviewReports.createdAt));

  return allReviews.map((r) => ({
    ...r,
    reports: reports.filter((rep) => rep.report.reviewId === r.review.id),
  }));
}

export async function resolveReviewReport(
  moderatorId: string,
  reportId: string,
  status: "resolved" | "dismissed"
) {
  await ensureSchema();
  if (!(await hasPermission(moderatorId, PERMISSION_SLUGS.REVIEW_MODERATE))) {
    throw new ForbiddenError("Missing permission: review.moderate");
  }
  const [updated] = await db
    .update(reviewReports)
    .set({ status, resolvedBy: moderatorId })
    .where(eq(reviewReports.id, reportId))
    .returning();
  if (!updated) throw new NotFoundError("Review report not found");
  return updated;
}
