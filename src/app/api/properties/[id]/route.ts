import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { getServerSession, requireAuth } from "@/modules/auth/session";
import { updatePropertySchema } from "@/modules/properties/schemas";
import {
  getPropertyDetail,
  NotFoundError,
  updatePropertyListing,
} from "@/modules/properties/service";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const session = await getServerSession();
    const property = await getPropertyDetail(id, session?.id);
    if (!property) {
      throw new NotFoundError("Listing not found");
    }
    return NextResponse.json({ property });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    const body = await req.json();
    const parsed = updatePropertySchema.parse(body);
    const updated = await updatePropertyListing(user.id, id, parsed);
    return NextResponse.json({ property: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
