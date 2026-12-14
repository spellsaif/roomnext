import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { requireAuth } from "@/modules/auth/session";
import { toggleFavourite } from "@/modules/properties/service";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    const result = await toggleFavourite(user.id, id);
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
