import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api-response";
import { requireAuth } from "@/modules/auth/session";
import { createSupportTicket, getUserSupportTickets } from "@/modules/support/service";

export async function GET() {
  try {
    const user = await requireAuth();
    const tickets = await getUserSupportTickets(user.id);
    return NextResponse.json({ tickets });
  } catch (err) {
    return handleApiError(err);
  }
}

const schema = z.object({
  subject: z.string().trim().min(4).max(150),
  category: z.enum(["general", "listing", "safety", "account", "business"]).default("general"),
  message: z.string().trim().min(10).max(2000),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const parsed = schema.parse(await req.json());
    const ticket = await createSupportTicket(user.id, parsed);
    return NextResponse.json({ ticket }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
