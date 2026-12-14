import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api-response";
import { requireAuth } from "@/modules/auth/session";
import { addBusinessOffer } from "@/modules/businesses/service";

const schema = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(5).max(1000),
  promoCode: z.string().trim().max(40).optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    const parsed = schema.parse(await req.json());
    const offer = await addBusinessOffer(user.id, id, parsed);
    return NextResponse.json({ offer }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
