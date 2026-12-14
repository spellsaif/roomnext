import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api-response";
import { requireAuth } from "@/modules/auth/session";
import { replyToReview } from "@/modules/reviews/service";

const schema = z.object({
  reply: z.string().trim().min(3).max(1500),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    const { reply } = schema.parse(await req.json());
    const review = await replyToReview(user.id, id, reply);
    return NextResponse.json({ review });
  } catch (err) {
    return handleApiError(err);
  }
}
