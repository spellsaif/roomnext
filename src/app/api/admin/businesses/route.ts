import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api-response";
import { requirePermission } from "@/modules/auth/session";
import { PERMISSION_SLUGS } from "@/modules/auth/rbac";
import { getBusinessModerationQueue, moderateBusiness } from "@/modules/businesses/service";

export async function GET(req: NextRequest) {
  try {
    await requirePermission(PERMISSION_SLUGS.BUSINESS_REVIEW);
    const status = req.nextUrl.searchParams.get("status") ?? undefined;
    const businesses = await getBusinessModerationQueue(status);
    return NextResponse.json({ businesses });
  } catch (err) {
    return handleApiError(err);
  }
}

const schema = z.object({
  businessId: z.string().uuid(),
  decision: z.enum(["approve", "reject", "request_changes"]),
  publicReason: z.string().trim().max(1000).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const mod = await requirePermission(PERMISSION_SLUGS.BUSINESS_REVIEW);
    const parsed = schema.parse(await req.json());
    const business = await moderateBusiness({ moderatorId: mod.id, ...parsed });
    return NextResponse.json({ business });
  } catch (err) {
    return handleApiError(err);
  }
}
