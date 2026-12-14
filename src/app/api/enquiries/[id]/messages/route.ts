import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api-response";
import { requireAuth } from "@/modules/auth/session";
import { getEnquiryThread, sendEnquiryMessage } from "@/modules/messaging/service";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    const messages = await getEnquiryThread(user.id, id);
    return NextResponse.json({ messages });
  } catch (err) {
    return handleApiError(err);
  }
}

const schema = z.object({
  body: z.string().trim().min(1).max(2000),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    const { body } = schema.parse(await req.json());
    const message = await sendEnquiryMessage(user.id, id, body);
    return NextResponse.json({ message }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
