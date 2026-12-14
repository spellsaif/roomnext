import { eq } from "drizzle-orm";
import { db } from "@/db";
import { ensureSchema } from "@/db/bootstrap";
import { platformSettings } from "@/db/schema";
import { hasPermission, PERMISSION_SLUGS } from "@/modules/auth/rbac";
import { ForbiddenError } from "@/modules/auth/session";
import { recordAuditLog } from "./audit";

export interface PlatformSettingsMap {
  enquiry_rate_limit_max: number;
  listing_auto_expiry_days: number;
  require_listing_moderation: boolean;
  require_business_moderation: boolean;
  site_announcement: string;
}

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettingsMap = {
  enquiry_rate_limit_max: 5,
  listing_auto_expiry_days: 60,
  require_listing_moderation: true,
  require_business_moderation: true,
  site_announcement: "",
};

const DESCRIPTIONS: Record<keyof PlatformSettingsMap, string> = {
  enquiry_rate_limit_max: "Max enquiries a customer can submit per 15 minutes",
  listing_auto_expiry_days: "Days before active room listings prompt for availability confirmation",
  require_listing_moderation: "Require moderator approval before new room listings go live",
  require_business_moderation: "Require moderator approval before business profiles go live",
  site_announcement: "Optional site-wide announcement banner shown on the homepage",
};

export async function getPlatformSettings(): Promise<PlatformSettingsMap> {
  await ensureSchema();
  const rows = await db.select().from(platformSettings);
  const result: PlatformSettingsMap = { ...DEFAULT_PLATFORM_SETTINGS };

  for (const r of rows) {
    if (r.key in result) {
      // @ts-expect-error dynamic key assignment from validated table keys
      result[r.key as keyof PlatformSettingsMap] = r.value;
    }
  }
  return result;
}

export async function updatePlatformSettings(
  actorId: string,
  updates: Partial<PlatformSettingsMap>
): Promise<PlatformSettingsMap> {
  await ensureSchema();
  const allowed = await hasPermission(actorId, PERMISSION_SLUGS.USER_MANAGE);
  if (!allowed) {
    throw new ForbiddenError("Missing permission to update platform settings");
  }

  for (const [key, value] of Object.entries(updates)) {
    if (!(key in DEFAULT_PLATFORM_SETTINGS) || value === undefined) continue;
    const [existing] = await db
      .select()
      .from(platformSettings)
      .where(eq(platformSettings.key, key))
      .limit(1);

    if (existing) {
      await db
        .update(platformSettings)
        .set({ value, updatedBy: actorId, updatedAt: new Date() })
        .where(eq(platformSettings.key, key));
    } else {
      await db.insert(platformSettings).values({
        key,
        value,
        description: DESCRIPTIONS[key as keyof PlatformSettingsMap],
        updatedBy: actorId,
      });
    }
  }

  await recordAuditLog({
    actorId,
    action: "platform_settings.updated",
    targetType: "platform_settings",
    targetId: "global",
    metadata: updates as Record<string, unknown>,
  });

  return getPlatformSettings();
}
