import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api-response";
import { requireAuth } from "@/modules/auth/session";
import { respondToBooking } from "@/modules/bookings/service";

const schema = z.object({
  status: z.enum(["accepted", "declined", "change_proposed"]),
  responseNote: z.string().trim().max(1000).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    const parsed = schema.parse(await req.json());
    const booking = await respondToBooking(user.id, id, parsed.status, parsed.responseNote);
    return NextResponse.json({ booking });
  } catch (err) {
    return handleApiError(err);
  }
}
