import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api-response";
import { requireAuth } from "@/modules/auth/session";
import { createAdCampaign, getAdvertiserCampaigns } from "@/modules/advertising/service";

export async function GET() {
  try {
    const user = await requireAuth();
    const campaigns = await getAdvertiserCampaigns(user.id);
    return NextResponse.json({ campaigns });
  } catch (err) {
    return handleApiError(err);
  }
}

const schema = z.object({
  name: z.string().trim().min(3).max(120),
  placement: z.enum(["homepage_banner", "search_sponsored", "room_detail", "business_detail"]),
  targetCityId: z.string().uuid().optional().nullable(),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
  headline: z.string().trim().min(4).max(120),
  body: z.string().trim().min(10).max(300),
  imageUrl: z.string().optional().nullable(),
  destinationUrl: z.string().url("Please enter a valid destination URL"),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const parsed = schema.parse(await req.json());
    const result = await createAdCampaign(user.id, parsed);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
