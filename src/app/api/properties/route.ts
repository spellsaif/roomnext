import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { requireAuth } from "@/modules/auth/session";
import { createPropertySchema } from "@/modules/properties/schemas";
import { createPropertyListing } from "@/modules/properties/service";
import { searchProperties } from "@/modules/search/service";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const result = await searchProperties({
      q: sp.get("q") ?? undefined,
      city: sp.get("city") ?? undefined,
      locality: sp.get("locality") ?? undefined,
      accommodationType: sp.get("type") ?? undefined,
      furnishingStatus: sp.get("furnishing") ?? undefined,
      genderPreference: sp.get("gender") ?? undefined,
      minRentRupees: sp.get("minRent") ? Number(sp.get("minRent")) : undefined,
      maxRentRupees: sp.get("maxRent") ? Number(sp.get("maxRent")) : undefined,
      amenitySlugs: sp.get("amenities") ? sp.get("amenities")!.split(",").filter(Boolean) : undefined,
      sort: (sp.get("sort") as "newest" | "price_asc" | "price_desc" | "relevance") ?? "newest",
      page: sp.get("page") ? Number(sp.get("page")) : 1,
      limit: sp.get("limit") ? Number(sp.get("limit")) : 12,
    });
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const parsed = createPropertySchema.parse(body);
    const created = await createPropertyListing(user.id, parsed);
    return NextResponse.json({ property: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
