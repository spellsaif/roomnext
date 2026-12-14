import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api-response";
import { requirePermission } from "@/modules/auth/session";
import { PERMISSION_SLUGS } from "@/modules/auth/rbac";
import {
  getReviewModerationQueue,
  moderateReview,
  resolveReviewReport,
} from "@/modules/reviews/service";

export async function GET() {
  try {
    await requirePermission(PERMISSION_SLUGS.REVIEW_MODERATE);
    const items = await getReviewModerationQueue();
    return NextResponse.json({ reviews: items });
  } catch (err) {
    return handleApiError(err);
  }
}

const schema = z.object({
  reviewId: z.string().uuid().optional(),
  status: z.enum(["visible", "hidden"]).optional(),
  reportId: z.string().uuid().optional(),
  reportStatus: z.enum(["resolved", "dismissed"]).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const mod = await requirePermission(PERMISSION_SLUGS.REVIEW_MODERATE);
    const parsed = schema.parse(await req.json());

    if (parsed.reviewId && parsed.status) {
      const review = await moderateReview(mod.id, parsed.reviewId, parsed.status);
      return NextResponse.json({ review });
    }

    if (parsed.reportId && parsed.reportStatus) {
      const report = await resolveReviewReport(mod.id, parsed.reportId, parsed.reportStatus);
      return NextResponse.json({ report });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
