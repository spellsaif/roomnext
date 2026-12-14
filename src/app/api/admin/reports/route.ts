import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api-response";
import { requirePermission } from "@/modules/auth/session";
import { PERMISSION_SLUGS } from "@/modules/auth/rbac";
import { getReportsQueue, resolveReport } from "@/modules/moderation/service";

export async function GET(req: NextRequest) {
  try {
    await requirePermission(PERMISSION_SLUGS.REPORT_REVIEW);
    const status = req.nextUrl.searchParams.get("status") ?? undefined;
    const reports = await getReportsQueue(status);
    return NextResponse.json({ reports });
  } catch (err) {
    return handleApiError(err);
  }
}

const resolveSchema = z.object({
  reportId: z.string().uuid(),
  status: z.enum(["resolved", "dismissed"]),
  resolutionNote: z.string().trim().max(1000).optional(),
  pauseListing: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const moderator = await requirePermission(PERMISSION_SLUGS.REPORT_REVIEW);
    const body = await req.json();
    const parsed = resolveSchema.parse(body);
    const updated = await resolveReport({
      moderatorId: moderator.id,
      ...parsed,
    });
    return NextResponse.json({ report: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
