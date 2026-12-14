import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api-response";
import { recordPageView } from "@/modules/analytics/service";

const schema = z.object({
  targetType: z.enum(["property", "business"]),
  targetId: z.string().uuid(),
});

export async function POST(req: NextRequest) {
  try {
    const parsed = schema.parse(await req.json());
    const viewerKey =
      req.headers.get("x-forwarded-for") || req.headers.get("user-agent") || "anon";
    const result = await recordPageView(parsed.targetType, parsed.targetId, viewerKey);
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
