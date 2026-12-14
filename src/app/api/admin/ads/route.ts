import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api-response";
import { requirePermission } from "@/modules/auth/session";
import { PERMISSION_SLUGS } from "@/modules/auth/rbac";
import { getAdModerationQueue, moderateAdCampaign } from "@/modules/advertising/service";

export async function GET() {
  try {
    await requirePermission(PERMISSION_SLUGS.CAMPAIGN_APPROVE);
    const campaigns = await getAdModerationQueue();
    return NextResponse.json({ campaigns });
  } catch (err) {
    return handleApiError(err);
  }
}

const schema = z.object({
  campaignId: z.string().uuid(),
  decision: z.enum(["approve", "reject", "pause"]),
  reason: z.string().trim().max(500).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const mod = await requirePermission(PERMISSION_SLUGS.CAMPAIGN_APPROVE);
    const parsed = schema.parse(await req.json());
    const campaign = await moderateAdCampaign({ moderatorId: mod.id, ...parsed });
    return NextResponse.json({ campaign });
  } catch (err) {
    return handleApiError(err);
  }
}
