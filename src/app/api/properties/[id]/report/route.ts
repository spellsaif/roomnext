import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { checkRateLimit } from "@/lib/rate-limit";
import { requireAuth } from "@/modules/auth/session";
import { reportListingSchema } from "@/modules/properties/schemas";
import { reportListing } from "@/modules/properties/service";
import { RateLimitError } from "@/modules/enquiries/service";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const rate = checkRateLimit(`report:${user.id}`, 5, 30 * 60 * 1000);
    if (!rate.allowed) {
      throw new RateLimitError(rate.retryAfterSeconds);
    }
    const { id } = await context.params;
    const body = await req.json();
    const parsed = reportListingSchema.parse(body);
    const report = await reportListing(user.id, id, parsed);
    return NextResponse.json({ report }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
