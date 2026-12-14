import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api-response";
import { requireAuth } from "@/modules/auth/session";
import { createBookingRequest } from "@/modules/bookings/service";

const schema = z.object({
  roomTypeId: z.string().uuid().optional().nullable(),
  checkInDate: z.string().min(1),
  checkOutDate: z.string().min(1),
  guests: z.coerce.number().int().min(1).max(20).default(1),
  customerNote: z.string().trim().max(1000).optional(),
  contactPhone: z.string().trim().max(30).optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    const parsed = schema.parse(await req.json());
    const booking = await createBookingRequest(user.id, id, parsed);
    return NextResponse.json({ booking }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
