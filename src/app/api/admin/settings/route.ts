import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api-response";
import { requirePermission } from "@/modules/auth/session";
import { PERMISSION_SLUGS } from "@/modules/auth/rbac";
import { getPlatformSettings, updatePlatformSettings } from "@/modules/admin/settings";

export async function GET() {
  try {
    await requirePermission(PERMISSION_SLUGS.ADMIN_OVERVIEW);
    const settings = await getPlatformSettings();
    return NextResponse.json({ settings });
  } catch (err) {
    return handleApiError(err);
  }
}

const schema = z.object({
  enquiry_rate_limit_max: z.coerce.number().int().min(1).max(100).optional(),
  listing_auto_expiry_days: z.coerce.number().int().min(7).max(365).optional(),
  require_listing_moderation: z.boolean().optional(),
  require_business_moderation: z.boolean().optional(),
  site_announcement: z.string().max(300).optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    const actor = await requirePermission(PERMISSION_SLUGS.USER_MANAGE);
    const parsed = schema.parse(await req.json());
    const settings = await updatePlatformSettings(actor.id, parsed);
    return NextResponse.json({ settings });
  } catch (err) {
    return handleApiError(err);
  }
}
