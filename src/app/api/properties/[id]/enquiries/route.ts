import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { requireAuth } from "@/modules/auth/session";
import { createEnquirySchema } from "@/modules/properties/schemas";
import { submitEnquiry } from "@/modules/enquiries/service";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    const body = await req.json();
    const parsed = createEnquirySchema.parse(body);
    const enquiry = await submitEnquiry(user.id, id, parsed);
    return NextResponse.json({ enquiry }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
