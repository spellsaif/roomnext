import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { ensureSchema } from "@/db/bootstrap";
import {
  amenities,
  cities,
  countries,
  favourites,
  listingReports,
  listingStatusHistory,
  localities,
  locations,
  properties,
  propertyAmenities,
  propertyImages,
  states,
  users,
} from "@/db/schema";
import { ForbiddenError } from "@/modules/auth/session";
import { assignRoleToUser, hasPermission, PERMISSION_SLUGS, ROLE_SLUGS } from "@/modules/auth/rbac";
import { slugify } from "@/lib/utils";
import type { CreatePropertyInput, UpdatePropertyInput } from "./schemas";
import { createNotification } from "@/modules/notifications/service";

export class NotFoundError extends Error {
  status = 404;
  constructor(message = "Resource not found") {
    super(message);
    this.name = "NotFoundError";
  }
}

export class ValidationError extends Error {
  status = 400;
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

async function ensureOwnerRole(userId: string) {
  await assignRoleToUser(userId, ROLE_SLUGS.ROOM_OWNER);
}

async function buildUniqueSlug(title: string): Promise<string> {
  const base = slugify(title) || "room-listing";
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${base}-${suffix}`;
}

export async function createPropertyListing(ownerId: string, input: CreatePropertyInput) {
  await ensureSchema();
  await ensureOwnerRole(ownerId);

  const [city] = await db.select().from(cities).where(eq(cities.id, input.cityId)).limit(1);
  if (!city) {
    throw new ValidationError("Selected city does not exist");
  }

  const [state] = await db.select().from(states).where(eq(states.id, city.stateId)).limit(1);
  const [country] = await db.select().from(countries).where(eq(countries.id, state.countryId)).limit(1);

  let validLocalityId: string | null = null;
  if (input.localityId) {
    const [loc] = await db
      .select()
      .from(localities)
      .where(and(eq(localities.id, input.localityId), eq(localities.cityId, city.id)))
      .limit(1);
    if (!loc) {
      throw new ValidationError("Selected locality does not belong to the chosen city");
    }
    validLocalityId = loc.id;
  }

  const [location] = await db
    .insert(locations)
    .values({
      countryId: country.id,
      stateId: state.id,
      cityId: city.id,
      localityId: validLocalityId,
      addressLine1: input.addressLine1,
      addressLine2: input.addressLine2 ?? null,
      landmark: input.landmark ?? null,
      postalCode: input.postalCode ?? null,
      showApproximateOnly: input.showApproximateOnly,
    })
    .returning();

  // Never allow client to bypass moderation by creating as approved
  const initialStatus = input.submitForReview ? "pending_review" : "draft";
  const slug = await buildUniqueSlug(input.title);

  const [property] = await db
    .insert(properties)
    .values({
      ownerId,
      locationId: location.id,
      title: input.title,
      slug,
      description: input.description,
      accommodationType: input.accommodationType,
      furnishingStatus: input.furnishingStatus,
      genderPreference: input.genderPreference,
      occupancy: input.occupancy,
      rentPaise: Math.round(input.rentRupees * 100),
      depositPaise: Math.round(input.depositRupees * 100),
      otherChargesPaise: Math.round(input.otherChargesRupees * 100),
      currency: "INR",
      billingPeriod: input.billingPeriod,
      availableFrom: input.availableFrom ? new Date(input.availableFrom) : null,
      houseRules: input.houseRules ?? null,
      contactPreference: input.contactPreference,
      status: initialStatus,
      isFeatured: false,
    })
    .returning();

  if (input.images.length > 0) {
    const hasPrimary = input.images.some((img) => img.isPrimary);
    for (let i = 0; i < input.images.length; i++) {
      const img = input.images[i];
      await db.insert(propertyImages).values({
        propertyId: property.id,
        url: img.url,
        fileKey: img.fileKey ?? null,
        caption: img.caption ?? null,
        isPrimary: hasPrimary ? img.isPrimary : i === 0,
        displayOrder: img.displayOrder ?? i,
      });
    }
  }

  if (input.amenityIds.length > 0) {
    const validAmenities = await db
      .select({ id: amenities.id })
      .from(amenities)
      .where(inArray(amenities.id, input.amenityIds));
    for (const am of validAmenities) {
      await db
        .insert(propertyAmenities)
        .values({ propertyId: property.id, amenityId: am.id })
        .onConflictDoNothing();
    }
  }

  await db.insert(listingStatusHistory).values({
    propertyId: property.id,
    fromStatus: null,
    toStatus: initialStatus,
    changedBy: ownerId,
    reason: input.submitForReview ? "Submitted for moderation review" : "Saved as draft",
  });

  if (input.submitForReview) {
    await createNotification({
      userId: ownerId,
      type: "listing_submitted",
      title: "Listing submitted for review",
      body: `Your listing "${property.title}" is pending moderation review.`,
      link: `/dashboard/owner`,
    });
  }

  return property;
}

export async function updatePropertyListing(
  actorId: string,
  propertyId: string,
  input: UpdatePropertyInput
) {
  await ensureSchema();

  const [existing] = await db
    .select()
    .from(properties)
    .where(eq(properties.id, propertyId))
    .limit(1);

  if (!existing) {
    throw new NotFoundError("Listing not found");
  }

  if (existing.ownerId !== actorId) {
    throw new ForbiddenError("You can only edit your own listings");
  }

  // Update location if any location fields are provided
  if (
    input.cityId !== undefined ||
    input.localityId !== undefined ||
    input.addressLine1 !== undefined ||
    input.addressLine2 !== undefined ||
    input.landmark !== undefined ||
    input.postalCode !== undefined ||
    input.showApproximateOnly !== undefined
  ) {
    const [currentLoc] = await db
      .select()
      .from(locations)
      .where(eq(locations.id, existing.locationId))
      .limit(1);

    let cityId = currentLoc.cityId;
    let stateId = currentLoc.stateId;
    let countryId = currentLoc.countryId;

    if (input.cityId && input.cityId !== currentLoc.cityId) {
      const [city] = await db.select().from(cities).where(eq(cities.id, input.cityId)).limit(1);
      if (!city) throw new ValidationError("Selected city does not exist");
      const [state] = await db.select().from(states).where(eq(states.id, city.stateId)).limit(1);
      cityId = city.id;
      stateId = state.id;
      countryId = state.countryId;
    }

    await db
      .update(locations)
      .set({
        countryId,
        stateId,
        cityId,
        localityId: input.localityId !== undefined ? input.localityId : currentLoc.localityId,
        addressLine1: input.addressLine1 ?? currentLoc.addressLine1,
        addressLine2:
          input.addressLine2 !== undefined ? input.addressLine2 : currentLoc.addressLine2,
        landmark: input.landmark !== undefined ? input.landmark : currentLoc.landmark,
        postalCode: input.postalCode !== undefined ? input.postalCode : currentLoc.postalCode,
        showApproximateOnly:
          input.showApproximateOnly !== undefined
            ? input.showApproximateOnly
            : currentLoc.showApproximateOnly,
      })
      .where(eq(locations.id, existing.locationId));
  }

  let nextStatus = existing.status;
  if (input.submitForReview === true && ["draft", "changes_requested", "rejected"].includes(existing.status)) {
    nextStatus = "pending_review";
  }

  const [updated] = await db
    .update(properties)
    .set({
      title: input.title ?? existing.title,
      description: input.description ?? existing.description,
      accommodationType: input.accommodationType ?? existing.accommodationType,
      furnishingStatus: input.furnishingStatus ?? existing.furnishingStatus,
      genderPreference: input.genderPreference ?? existing.genderPreference,
      occupancy: input.occupancy ?? existing.occupancy,
      rentPaise: input.rentRupees !== undefined ? Math.round(input.rentRupees * 100) : existing.rentPaise,
      depositPaise:
        input.depositRupees !== undefined ? Math.round(input.depositRupees * 100) : existing.depositPaise,
      otherChargesPaise:
        input.otherChargesRupees !== undefined
          ? Math.round(input.otherChargesRupees * 100)
          : existing.otherChargesPaise,
      billingPeriod: input.billingPeriod ?? existing.billingPeriod,
      availableFrom:
        input.availableFrom !== undefined
          ? input.availableFrom
            ? new Date(input.availableFrom)
            : null
          : existing.availableFrom,
      houseRules: input.houseRules !== undefined ? input.houseRules : existing.houseRules,
      contactPreference: input.contactPreference ?? existing.contactPreference,
      status: nextStatus,
      lastUpdatedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(properties.id, propertyId))
    .returning();

  if (input.images !== undefined) {
    await db.delete(propertyImages).where(eq(propertyImages.propertyId, propertyId));
    if (input.images.length > 0) {
      const hasPrimary = input.images.some((img) => img.isPrimary);
      for (let i = 0; i < input.images.length; i++) {
        const img = input.images[i];
        await db.insert(propertyImages).values({
          propertyId,
          url: img.url,
          fileKey: img.fileKey ?? null,
          caption: img.caption ?? null,
          isPrimary: hasPrimary ? img.isPrimary : i === 0,
          displayOrder: img.displayOrder ?? i,
        });
      }
    }
  }

  if (input.amenityIds !== undefined) {
    await db.delete(propertyAmenities).where(eq(propertyAmenities.propertyId, propertyId));
    if (input.amenityIds.length > 0) {
      const validAmenities = await db
        .select({ id: amenities.id })
        .from(amenities)
        .where(inArray(amenities.id, input.amenityIds));
      for (const am of validAmenities) {
        await db
          .insert(propertyAmenities)
          .values({ propertyId, amenityId: am.id })
          .onConflictDoNothing();
      }
    }
  }

  if (nextStatus !== existing.status) {
    await db.insert(listingStatusHistory).values({
      propertyId,
      fromStatus: existing.status,
      toStatus: nextStatus,
      changedBy: actorId,
      reason: "Resubmitted for review after edits",
    });
  }

  return updated;
}

export async function changePropertyStatusByOwner(
  actorId: string,
  propertyId: string,
  targetStatus: "pending_review" | "paused" | "rented" | "reactivate"
) {
  await ensureSchema();

  const [existing] = await db
    .select()
    .from(properties)
    .where(eq(properties.id, propertyId))
    .limit(1);

  if (!existing) throw new NotFoundError("Listing not found");
  if (existing.ownerId !== actorId) {
    throw new ForbiddenError("You can only change status for your own listings");
  }

  let resolvedStatus: string;

  if (targetStatus === "pending_review") {
    if (!["draft", "changes_requested", "rejected"].includes(existing.status)) {
      throw new ValidationError(`Cannot submit listing from status "${existing.status}"`);
    }
    resolvedStatus = "pending_review";
  } else if (targetStatus === "paused" || targetStatus === "rented") {
    if (!["approved", "paused"].includes(existing.status)) {
      throw new ValidationError(`Only live or paused listings can be marked as ${targetStatus}`);
    }
    resolvedStatus = targetStatus;
  } else if (targetStatus === "reactivate") {
    if (!["paused", "rented"].includes(existing.status)) {
      throw new ValidationError("Only paused or rented listings can be reactivated");
    }
    // Check if this listing was previously approved by moderation
    const history = await db
      .select()
      .from(listingStatusHistory)
      .where(eq(listingStatusHistory.propertyId, propertyId));
    const wasApproved = history.some((h) => h.toStatus === "approved");
    resolvedStatus = wasApproved ? "approved" : "pending_review";
  } else {
    throw new ValidationError("Invalid status transition");
  }

  const [updated] = await db
    .update(properties)
    .set({
      status: resolvedStatus,
      lastUpdatedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(properties.id, propertyId))
    .returning();

  await db.insert(listingStatusHistory).values({
    propertyId,
    fromStatus: existing.status,
    toStatus: resolvedStatus,
    changedBy: actorId,
    reason: `Owner changed status to ${resolvedStatus}`,
  });

  return updated;
}

export async function getPropertyDetail(idOrSlug: string, viewerUserId?: string) {
  await ensureSchema();

  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idOrSlug);
  const [row] = await db
    .select({
      property: properties,
      location: locations,
      city: cities,
      locality: localities,
      state: states,
      ownerName: users.name,
    })
    .from(properties)
    .innerJoin(locations, eq(properties.locationId, locations.id))
    .innerJoin(cities, eq(locations.cityId, cities.id))
    .innerJoin(states, eq(locations.stateId, states.id))
    .leftJoin(localities, eq(locations.localityId, localities.id))
    .innerJoin(users, eq(properties.ownerId, users.id))
    .where(isUuid ? eq(properties.id, idOrSlug) : eq(properties.slug, idOrSlug))
    .limit(1);

  if (!row) return null;

  const isOwner = viewerUserId === row.property.ownerId;
  const isModerator = viewerUserId
    ? await hasPermission(viewerUserId, PERMISSION_SLUGS.LISTING_REVIEW)
    : false;

  // Non-approved listings are only visible to their owner or moderators
  if (row.property.status !== "approved" && !isOwner && !isModerator) {
    return null;
  }

  const images = await db
    .select()
    .from(propertyImages)
    .where(eq(propertyImages.propertyId, row.property.id))
    .orderBy(propertyImages.displayOrder);

  const amenityRows = await db
    .select({
      id: amenities.id,
      slug: amenities.slug,
      name: amenities.name,
      icon: amenities.icon,
      category: amenities.category,
    })
    .from(propertyAmenities)
    .innerJoin(amenities, eq(propertyAmenities.amenityId, amenities.id))
    .where(eq(propertyAmenities.propertyId, row.property.id));

  let isFavourited = false;
  if (viewerUserId) {
    const [fav] = await db
      .select()
      .from(favourites)
      .where(and(eq(favourites.userId, viewerUserId), eq(favourites.propertyId, row.property.id)))
      .limit(1);
    isFavourited = Boolean(fav);
  }

  const hideExactAddress = row.location.showApproximateOnly && !isOwner && !isModerator;

  return {
    ...row.property,
    ownerName: row.ownerName,
    location: {
      cityId: row.city.id,
      cityName: row.city.name,
      citySlug: row.city.slug,
      stateName: row.state.name,
      localityId: row.locality?.id ?? null,
      localityName: row.locality?.name ?? null,
      localitySlug: row.locality?.slug ?? null,
      landmark: row.location.landmark,
      postalCode: row.location.postalCode,
      showApproximateOnly: row.location.showApproximateOnly,
      addressLine1: hideExactAddress ? null : row.location.addressLine1,
      addressLine2: hideExactAddress ? null : row.location.addressLine2,
    },
    images,
    amenities: amenityRows,
    isFavourited,
  };
}

export async function getOwnerListings(ownerId: string) {
  await ensureSchema();

  const rows = await db
    .select({
      property: properties,
      cityName: cities.name,
      localityName: localities.name,
    })
    .from(properties)
    .innerJoin(locations, eq(properties.locationId, locations.id))
    .innerJoin(cities, eq(locations.cityId, cities.id))
    .leftJoin(localities, eq(locations.localityId, localities.id))
    .where(eq(properties.ownerId, ownerId))
    .orderBy(desc(properties.updatedAt));

  if (rows.length === 0) return [];

  const propIds = rows.map((r) => r.property.id);
  const images = await db
    .select()
    .from(propertyImages)
    .where(inArray(propertyImages.propertyId, propIds))
    .orderBy(propertyImages.displayOrder);

  return rows.map((r) => {
    const propImages = images.filter((img) => img.propertyId === r.property.id);
    const primaryImage = propImages.find((img) => img.isPrimary) ?? propImages[0] ?? null;
    return {
      ...r.property,
      cityName: r.cityName,
      localityName: r.localityName,
      primaryImageUrl: primaryImage?.url ?? null,
      imageCount: propImages.length,
    };
  });
}

export async function toggleFavourite(userId: string, propertyId: string): Promise<{ saved: boolean }> {
  await ensureSchema();

  const [existing] = await db
    .select()
    .from(favourites)
    .where(and(eq(favourites.userId, userId), eq(favourites.propertyId, propertyId)))
    .limit(1);

  if (existing) {
    await db
      .delete(favourites)
      .where(and(eq(favourites.userId, userId), eq(favourites.propertyId, propertyId)));
    return { saved: false };
  }

  await db.insert(favourites).values({ userId, propertyId }).onConflictDoNothing();
  return { saved: true };
}

export async function getUserFavourites(userId: string) {
  await ensureSchema();

  const rows = await db
    .select({
      property: properties,
      cityName: cities.name,
      localityName: localities.name,
      savedAt: favourites.createdAt,
    })
    .from(favourites)
    .innerJoin(properties, eq(favourites.propertyId, properties.id))
    .innerJoin(locations, eq(properties.locationId, locations.id))
    .innerJoin(cities, eq(locations.cityId, cities.id))
    .leftJoin(localities, eq(locations.localityId, localities.id))
    .where(and(eq(favourites.userId, userId), eq(properties.status, "approved")))
    .orderBy(desc(favourites.createdAt));

  if (rows.length === 0) return [];

  const propIds = rows.map((r) => r.property.id);
  const images = await db
    .select()
    .from(propertyImages)
    .where(inArray(propertyImages.propertyId, propIds))
    .orderBy(propertyImages.displayOrder);

  return rows.map((r) => {
    const propImages = images.filter((img) => img.propertyId === r.property.id);
    const primaryImage = propImages.find((img) => img.isPrimary) ?? propImages[0] ?? null;
    return {
      ...r.property,
      cityName: r.cityName,
      localityName: r.localityName,
      primaryImageUrl: primaryImage?.url ?? null,
      savedAt: r.savedAt,
    };
  });
}

export async function reportListing(
  reporterId: string,
  propertyId: string,
  input: { reason: string; details?: string }
) {
  await ensureSchema();

  const [prop] = await db
    .select({ id: properties.id })
    .from(properties)
    .where(eq(properties.id, propertyId))
    .limit(1);

  if (!prop) throw new NotFoundError("Listing not found");

  const [report] = await db
    .insert(listingReports)
    .values({
      propertyId,
      reporterId,
      reason: input.reason,
      details: input.details ?? null,
      status: "open",
    })
    .returning();

  return report;
}
