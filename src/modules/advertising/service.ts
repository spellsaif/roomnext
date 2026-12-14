import { and, desc, eq, gte, inArray, lte } from "drizzle-orm";
import { db } from "@/db";
import { ensureSchema } from "@/db/bootstrap";
import { adCampaigns, adCreatives, adEvents, cities, users } from "@/db/schema";
import { hasPermission, PERMISSION_SLUGS } from "@/modules/auth/rbac";
import { ForbiddenError } from "@/modules/auth/session";
import { NotFoundError, ValidationError } from "@/modules/properties/service";
import { recordAuditLog } from "@/modules/admin/audit";
import { checkRateLimit } from "@/lib/rate-limit";

export async function createAdCampaign(
  advertiserId: string,
  input: {
    name: string;
    placement: "homepage_banner" | "search_sponsored" | "room_detail" | "business_detail";
    targetCityId?: string | null;
    startDate: string;
    endDate: string;
    headline: string;
    body: string;
    imageUrl?: string | null;
    destinationUrl: string;
  }
) {
  await ensureSchema();
  const start = new Date(input.startDate);
  const end = new Date(input.endDate);
  if (isNaN(start.getTime()) || isNaN(end.getTime()) || end <= start) {
    throw new ValidationError("End date must be after start date");
  }

  const [campaign] = await db
    .insert(adCampaigns)
    .values({
      advertiserId,
      name: input.name,
      placement: input.placement,
      targetCityId: input.targetCityId || null,
      startDate: start,
      endDate: end,
      status: "pending_review",
    })
    .returning();

  const [creative] = await db
    .insert(adCreatives)
    .values({
      campaignId: campaign.id,
      headline: input.headline,
      body: input.body,
      imageUrl: input.imageUrl ?? null,
      destinationUrl: input.destinationUrl,
    })
    .returning();

  return { campaign, creative };
}

export async function getAdvertiserCampaigns(advertiserId: string) {
  await ensureSchema();
  const rows = await db
    .select({
      campaign: adCampaigns,
      cityName: cities.name,
    })
    .from(adCampaigns)
    .leftJoin(cities, eq(adCampaigns.targetCityId, cities.id))
    .where(eq(adCampaigns.advertiserId, advertiserId))
    .orderBy(desc(adCampaigns.createdAt));

  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.campaign.id);
  const [creatives, events] = await Promise.all([
    db.select().from(adCreatives).where(inArray(adCreatives.campaignId, ids)),
    db.select().from(adEvents).where(inArray(adEvents.campaignId, ids)),
  ]);

  return rows.map((r) => {
    const campEvents = events.filter((e) => e.campaignId === r.campaign.id);
    return {
      ...r.campaign,
      cityName: r.cityName,
      creative: creatives.find((c) => c.campaignId === r.campaign.id) ?? null,
      impressions: campEvents.filter((e) => e.eventType === "impression").length,
      clicks: campEvents.filter((e) => e.eventType === "click").length,
    };
  });
}

export async function getAdModerationQueue() {
  await ensureSchema();
  const rows = await db
    .select({
      campaign: adCampaigns,
      advertiserName: users.name,
      advertiserEmail: users.email,
      cityName: cities.name,
    })
    .from(adCampaigns)
    .innerJoin(users, eq(adCampaigns.advertiserId, users.id))
    .leftJoin(cities, eq(adCampaigns.targetCityId, cities.id))
    .orderBy(desc(adCampaigns.createdAt));

  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.campaign.id);
  const creatives = await db.select().from(adCreatives).where(inArray(adCreatives.campaignId, ids));

  return rows.map((r) => ({
    ...r.campaign,
    advertiserName: r.advertiserName,
    advertiserEmail: r.advertiserEmail,
    cityName: r.cityName,
    creative: creatives.find((c) => c.campaignId === r.campaign.id) ?? null,
  }));
}

export async function moderateAdCampaign(params: {
  moderatorId: string;
  campaignId: string;
  decision: "approve" | "reject" | "pause";
  reason?: string;
}) {
  await ensureSchema();
  if (!(await hasPermission(params.moderatorId, PERMISSION_SLUGS.CAMPAIGN_APPROVE))) {
    throw new ForbiddenError("Missing permission: campaign.approve");
  }

  const [existing] = await db
    .select()
    .from(adCampaigns)
    .where(eq(adCampaigns.id, params.campaignId))
    .limit(1);
  if (!existing) throw new NotFoundError("Campaign not found");

  const nextStatus =
    params.decision === "approve"
      ? "approved"
      : params.decision === "reject"
        ? "rejected"
        : "paused";

  const [updated] = await db
    .update(adCampaigns)
    .set({
      status: nextStatus,
      rejectionReason: params.decision === "reject" ? (params.reason ?? "Rejected") : null,
      updatedAt: new Date(),
    })
    .where(eq(adCampaigns.id, params.campaignId))
    .returning();

  await recordAuditLog({
    actorId: params.moderatorId,
    action: `campaign.${params.decision}`,
    targetType: "ad_campaign",
    targetId: params.campaignId,
  });

  return updated;
}

export async function getActiveAdsForPlacement(
  placement: "homepage_banner" | "search_sponsored" | "room_detail" | "business_detail"
) {
  await ensureSchema();
  const now = new Date();
  const rows = await db
    .select({
      campaign: adCampaigns,
      creative: adCreatives,
    })
    .from(adCampaigns)
    .innerJoin(adCreatives, eq(adCreatives.campaignId, adCampaigns.id))
    .where(
      and(
        eq(adCampaigns.status, "approved"),
        eq(adCampaigns.placement, placement),
        lte(adCampaigns.startDate, now),
        gte(adCampaigns.endDate, now)
      )
    )
    .limit(3);

  return rows;
}

export async function recordAdEvent(
  campaignId: string,
  eventType: "impression" | "click",
  sessionKey: string
) {
  await ensureSchema();
  const [camp] = await db
    .select({ id: adCampaigns.id, status: adCampaigns.status })
    .from(adCampaigns)
    .where(eq(adCampaigns.id, campaignId))
    .limit(1);
  if (!camp || camp.status !== "approved") return { recorded: false };

  // Basic deduplication / invalid traffic protection
  const rate = checkRateLimit(`ad:${eventType}:${campaignId}:${sessionKey}`, 3, 60 * 1000);
  if (!rate.allowed) return { recorded: false };

  await db.insert(adEvents).values({
    campaignId,
    eventType,
    sessionKey,
  });
  return { recorded: true };
}
