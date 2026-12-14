import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api-response";
import { requireAuth } from "@/modules/auth/session";
import { updateEnquiryStatus } from "@/modules/enquiries/service";

const updateSchema = z.object({
  status: z.enum(["new", "contacted", "scheduled_visit", "closed", "spam"]),
  ownerNotes: z.string().max(1000).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    const body = await req.json();
    const parsed = updateSchema.parse(body);
    const updated = await updateEnquiryStatus(user.id, id, parsed.status, parsed.ownerNotes);
    return NextResponse.json({ enquiry: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
