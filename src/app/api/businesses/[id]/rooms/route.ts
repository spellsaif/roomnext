import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api-response";
import { requireAuth } from "@/modules/auth/session";
import { addHotelRoomType } from "@/modules/businesses/service";

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(1000).optional(),
  maxGuests: z.coerce.number().int().min(1).max(20),
  indicativePriceRupees: z.coerce.number().int().min(100).max(500000),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    const parsed = schema.parse(await req.json());
    const roomType = await addHotelRoomType(user.id, id, parsed);
    return NextResponse.json({ roomType }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
