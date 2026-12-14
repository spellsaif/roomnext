import { desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { ensureSchema } from "@/db/bootstrap";
import {
  cities,
  listingReports,
  listingStatusHistory,
  localities,
  locations,
  moderationActions,
  properties,
  propertyImages,
  users,
} from "@/db/schema";
import { hasPermission, PERMISSION_SLUGS } from "@/modules/auth/rbac";
import { ForbiddenError } from "@/modules/auth/session";
import { NotFoundError, ValidationError } from "@/modules/properties/service";
import { recordAuditLog } from "@/modules/admin/audit";
import { createNotification } from "@/modules/notifications/service";

export async function getModerationQueue(statusFilter?: string) {
  await ensureSchema();

  const rows = await db
    .select({
      property: properties,
      ownerName: users.name,
      ownerEmail: users.email,
      cityName: cities.name,
      localityName: localities.name,
      addressLine1: locations.addressLine1,
    })
    .from(properties)
    .innerJoin(users, eq(properties.ownerId, users.id))
    .innerJoin(locations, eq(properties.locationId, locations.id))
    .innerJoin(cities, eq(locations.cityId, cities.id))
    .leftJoin(localities, eq(locations.localityId, localities.id))
    .where(statusFilter ? eq(properties.status, statusFilter) : undefined)
    .orderBy(desc(properties.updatedAt));

  if (rows.length === 0) return [];

  const propIds = rows.map((r) => r.property.id);
  const images = await db
    .select()
    .from(propertyImages)
    .where(inArray(propertyImages.propertyId, propIds))
    .orderBy(propertyImages.displayOrder);

  return rows.map((r) => ({
    ...r.property,
    ownerName: r.ownerName,
    ownerEmail: r.ownerEmail,
    cityName: r.cityName,
    localityName: r.localityName,
    addressLine1: r.addressLine1,
    images: images.filter((img) => img.propertyId === r.property.id),
  }));
}

export async function moderateListing(params: {
  moderatorId: string;
  propertyId: string;
  decision: "approve" | "reject" | "request_changes";
  publicReason?: string;
  internalReason?: string;
}) {
  await ensureSchema();

  const allowed = await hasPermission(params.moderatorId, PERMISSION_SLUGS.LISTING_REVIEW);
  if (!allowed) {
    throw new ForbiddenError("Missing permission: listing.review");
  }

  const [existing] = await db
    .select()
    .from(properties)
    .where(eq(properties.id, params.propertyId))
    .limit(1);

  if (!existing) throw new NotFoundError("Listing not found");

  if (
    (params.decision === "reject" || params.decision === "request_changes") &&
    !params.publicReason?.trim()
  ) {
    throw new ValidationError("Please provide a reason when rejecting or requesting changes");
  }

  const nextStatus =
    params.decision === "approve"
      ? "approved"
      : params.decision === "reject"
        ? "rejected"
        : "changes_requested";

  const [updated] = await db
    .update(properties)
    .set({
      status: nextStatus,
      rejectionReason: params.decision === "approve" ? null : (params.publicReason ?? null),
      lastUpdatedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(properties.id, params.propertyId))
    .returning();

  await db.insert(listingStatusHistory).values({
    propertyId: params.propertyId,
    fromStatus: existing.status,
    toStatus: nextStatus,
    changedBy: params.moderatorId,
    reason: params.publicReason ?? `Moderation decision: ${params.decision}`,
  });

  await db.insert(moderationActions).values({
    moderatorId: params.moderatorId,
    targetType: "property",
    targetId: params.propertyId,
    action: params.decision,
    internalReason: params.internalReason ?? null,
    publicReason: params.publicReason ?? null,
  });

  await recordAuditLog({
    actorId: params.moderatorId,
    action: `listing.${params.decision}`,
    targetType: "property",
    targetId: params.propertyId,
    metadata: {
      fromStatus: existing.status,
      toStatus: nextStatus,
      publicReason: params.publicReason ?? null,
    },
  });

  const notifTitle =
    params.decision === "approve"
      ? "Your listing is now live!"
      : params.decision === "reject"
        ? "Listing rejected"
        : "Changes requested on your listing";

  const notifBody =
    params.decision === "approve"
      ? `"${existing.title}" has been approved and is now visible to room seekers.`
      : `"${existing.title}" requires attention: ${params.publicReason}`;

  await createNotification({
    userId: existing.ownerId,
    type: `listing_${nextStatus}`,
    title: notifTitle,
    body: notifBody,
    link: params.decision === "approve" ? `/rooms/${existing.slug}` : `/dashboard/owner`,
  });

  return updated;
}

export async function getReportsQueue(statusFilter?: string) {
  await ensureSchema();

  return db
    .select({
      report: listingReports,
      propertyTitle: properties.title,
      propertySlug: properties.slug,
      propertyStatus: properties.status,
      reporterName: users.name,
      reporterEmail: users.email,
    })
    .from(listingReports)
    .innerJoin(properties, eq(listingReports.propertyId, properties.id))
    .innerJoin(users, eq(listingReports.reporterId, users.id))
    .where(statusFilter ? eq(listingReports.status, statusFilter) : undefined)
    .orderBy(desc(listingReports.createdAt));
}

export async function resolveReport(params: {
  moderatorId: string;
  reportId: string;
  status: "resolved" | "dismissed";
  resolutionNote?: string;
  pauseListing?: boolean;
}) {
  await ensureSchema();

  const allowed = await hasPermission(params.moderatorId, PERMISSION_SLUGS.REPORT_REVIEW);
  if (!allowed) {
    throw new ForbiddenError("Missing permission: report.review");
  }

  const [report] = await db
    .select()
    .from(listingReports)
    .where(eq(listingReports.id, params.reportId))
    .limit(1);

  if (!report) throw new NotFoundError("Report not found");

  const [updated] = await db
    .update(listingReports)
    .set({
      status: params.status,
      resolvedBy: params.moderatorId,
      resolutionNote: params.resolutionNote ?? null,
      updatedAt: new Date(),
    })
    .where(eq(listingReports.id, params.reportId))
    .returning();

  if (params.pauseListing) {
    await db
      .update(properties)
      .set({ status: "paused", updatedAt: new Date() })
      .where(eq(properties.id, report.propertyId));
  }

  await db.insert(moderationActions).values({
    moderatorId: params.moderatorId,
    targetType: "report",
    targetId: params.reportId,
    action: params.status,
    internalReason: params.resolutionNote ?? null,
  });

  await recordAuditLog({
    actorId: params.moderatorId,
    action: `report.${params.status}`,
    targetType: "report",
    targetId: params.reportId,
    metadata: { propertyId: report.propertyId, pauseListing: Boolean(params.pauseListing) },
  });

  return updated;
}
