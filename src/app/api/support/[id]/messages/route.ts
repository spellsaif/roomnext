import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api-response";
import { requireAuth } from "@/modules/auth/session";
import { getTicketMessages, replyToSupportTicket } from "@/modules/support/service";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    const messages = await getTicketMessages(user.id, id);
    return NextResponse.json({ messages });
  } catch (err) {
    return handleApiError(err);
  }
}

const schema = z.object({
  body: z.string().trim().min(1).max(2000),
  status: z.enum(["open", "in_progress", "resolved", "closed"]).optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    const parsed = schema.parse(await req.json());
    const message = await replyToSupportTicket(user.id, id, parsed.body, parsed.status);
    return NextResponse.json({ message }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
