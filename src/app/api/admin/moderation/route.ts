import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api-response";
import { requirePermission } from "@/modules/auth/session";
import { PERMISSION_SLUGS } from "@/modules/auth/rbac";
import { getModerationQueue, moderateListing } from "@/modules/moderation/service";

export async function GET(req: NextRequest) {
  try {
    await requirePermission(PERMISSION_SLUGS.LISTING_REVIEW);
    const status = req.nextUrl.searchParams.get("status") ?? undefined;
    const items = await getModerationQueue(status);
    return NextResponse.json({ listings: items });
  } catch (err) {
    return handleApiError(err);
  }
}

const moderateSchema = z.object({
  propertyId: z.string().uuid(),
  decision: z.enum(["approve", "reject", "request_changes"]),
  publicReason: z.string().trim().max(1000).optional(),
  internalReason: z.string().trim().max(1000).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const moderator = await requirePermission(PERMISSION_SLUGS.LISTING_REVIEW);
    const body = await req.json();
    const parsed = moderateSchema.parse(body);
    const updated = await moderateListing({
      moderatorId: moderator.id,
      ...parsed,
    });
    return NextResponse.json({ property: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
