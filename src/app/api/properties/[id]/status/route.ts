import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api-response";
import { requireAuth } from "@/modules/auth/session";
import { changePropertyStatusByOwner } from "@/modules/properties/service";

const statusSchema = z.object({
  status: z.enum(["pending_review", "paused", "rented", "reactivate"]),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    const body = await req.json();
    const { status } = statusSchema.parse(body);
    const updated = await changePropertyStatusByOwner(user.id, id, status);
    return NextResponse.json({ property: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
