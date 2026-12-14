import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api-response";
import { recordAdEvent } from "@/modules/advertising/service";

const schema = z.object({
  campaignId: z.string().uuid(),
  eventType: z.enum(["impression", "click"]),
});

export async function POST(req: NextRequest) {
  try {
    const parsed = schema.parse(await req.json());
    const sessionKey = req.headers.get("x-forwarded-for") || req.headers.get("user-agent") || "anon";
    const result = await recordAdEvent(parsed.campaignId, parsed.eventType, sessionKey);
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
