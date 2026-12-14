import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api-response";
import { requireAuth } from "@/modules/auth/session";
import { createBusinessProfile, searchBusinesses } from "@/modules/businesses/service";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const items = await searchBusinesses({
      q: sp.get("q") ?? undefined,
      city: sp.get("city") ?? undefined,
      category: sp.get("category") ?? undefined,
    });
    return NextResponse.json({ businesses: items });
  } catch (err) {
    return handleApiError(err);
  }
}

const createBizSchema = z.object({
  categoryId: z.string().uuid(),
  name: z.string().trim().min(3).max(120),
  description: z.string().trim().min(20).max(4000),
  cityId: z.string().uuid(),
  localityId: z.string().uuid().optional().nullable(),
  addressLine1: z.string().trim().min(4).max(250),
  landmark: z.string().trim().max(160).optional().nullable(),
  contactPhone: z.string().trim().max(30).optional().nullable(),
  contactEmail: z.string().email().optional().nullable().or(z.literal("")),
  websiteUrl: z.string().url().optional().nullable().or(z.literal("")),
  openingHours: z.string().trim().max(300).optional().nullable(),
  menuOrServices: z.string().trim().max(2000).optional().nullable(),
  amenityIds: z.array(z.string().uuid()).optional(),
  images: z
    .array(
      z.object({
        url: z.string().min(1),
        fileKey: z.string().optional().nullable(),
        isCover: z.boolean().optional(),
      })
    )
    .optional(),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const parsed = createBizSchema.parse(body);
    const biz = await createBusinessProfile(user.id, parsed);
    return NextResponse.json({ business: biz }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
