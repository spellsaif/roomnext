import { and, asc, desc, eq, ilike, inArray, or, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { ensureSchema } from "@/db/bootstrap";
import { seedBaseData } from "@/db/seed-data";
import {
  amenities,
  businessAmenities,
  businessCategories,
  businesses,
  businessImages,
  businessStaff,
  cities,
  countries,
  events,
  hotelRoomTypes,
  localities,
  locations,
  moderationActions,
  offers,
  states,
  users,
} from "@/db/schema";
import { assignRoleToUser, hasPermission, PERMISSION_SLUGS, ROLE_SLUGS } from "@/modules/auth/rbac";
import { ForbiddenError } from "@/modules/auth/session";
import { NotFoundError, ValidationError } from "@/modules/properties/service";
import { slugify } from "@/lib/utils";
import { createNotification } from "@/modules/notifications/service";
import { recordAuditLog } from "@/modules/admin/audit";

export async function getBusinessCategories() {
  await ensureSchema();
  await seedBaseData();
  return db.select().from(businessCategories).orderBy(asc(businessCategories.name));
}

export async function canManageBusiness(userId: string, businessId: string): Promise<boolean> {
  const [biz] = await db
    .select({ ownerId: businesses.ownerId })
    .from(businesses)
    .where(eq(businesses.id, businessId))
    .limit(1);
  if (!biz) return false;
  if (biz.ownerId === userId) return true;

  const [staff] = await db
    .select()
    .from(businessStaff)
    .where(and(eq(businessStaff.businessId, businessId), eq(businessStaff.userId, userId)))
    .limit(1);
  return Boolean(staff);
}

export async function createBusinessProfile(
  ownerId: string,
  input: {
    categoryId: string;
    name: string;
    description: string;
    cityId: string;
    localityId?: string | null;
    addressLine1: string;
    landmark?: string | null;
    contactPhone?: string | null;
    contactEmail?: string | null;
    websiteUrl?: string | null;
    openingHours?: string | null;
    menuOrServices?: string | null;
    amenityIds?: string[];
    images?: { url: string; fileKey?: string | null; isCover?: boolean }[];
  }
) {
  await ensureSchema();
  await assignRoleToUser(ownerId, ROLE_SLUGS.BUSINESS_OWNER);

  const [cat] = await db
    .select()
    .from(businessCategories)
    .where(eq(businessCategories.id, input.categoryId))
    .limit(1);
  if (!cat) throw new ValidationError("Invalid business category");

  const [city] = await db.select().from(cities).where(eq(cities.id, input.cityId)).limit(1);
  if (!city) throw new ValidationError("Invalid city");
  const [state] = await db.select().from(states).where(eq(states.id, city.stateId)).limit(1);
  const [country] = await db.select().from(countries).where(eq(countries.id, state.countryId)).limit(1);

  const [location] = await db
    .insert(locations)
    .values({
      countryId: country.id,
      stateId: state.id,
      cityId: city.id,
      localityId: input.localityId || null,
      addressLine1: input.addressLine1,
      landmark: input.landmark || null,
      showApproximateOnly: false,
    })
    .returning();

  const slug = `${slugify(input.name) || "business"}-${Math.random().toString(36).slice(2, 7)}`;

  const [biz] = await db
    .insert(businesses)
    .values({
      ownerId,
      categoryId: cat.id,
      locationId: location.id,
      name: input.name,
      slug,
      description: input.description,
      contactPhone: input.contactPhone || null,
      contactEmail: input.contactEmail || null,
      websiteUrl: input.websiteUrl || null,
      openingHours: input.openingHours || null,
      menuOrServices: input.menuOrServices || null,
      status: "pending_review",
    })
    .returning();

  if (input.images && input.images.length > 0) {
    for (let i = 0; i < input.images.length; i++) {
      await db.insert(businessImages).values({
        businessId: biz.id,
        url: input.images[i].url,
        fileKey: input.images[i].fileKey ?? null,
        isCover: input.images[i].isCover ?? i === 0,
        displayOrder: i,
      });
    }
  }

  if (input.amenityIds && input.amenityIds.length > 0) {
    for (const amId of input.amenityIds) {
      await db
        .insert(businessAmenities)
        .values({ businessId: biz.id, amenityId: amId })
        .onConflictDoNothing();
    }
  }

  return biz;
}

export async function searchBusinesses(filters: {
  q?: string;
  city?: string;
  category?: string;
  limit?: number;
}) {
  await ensureSchema();
  await seedBaseData();

  const conds: SQL[] = [eq(businesses.status, "approved")];
  if (filters.city) {
    conds.push(eq(cities.slug, filters.city));
  }
  if (filters.category) {
    conds.push(eq(businessCategories.slug, filters.category));
  }
  if (filters.q?.trim()) {
    const p = `%${filters.q.trim()}%`;
    const qCond = or(
      ilike(businesses.name, p),
      ilike(businesses.description, p),
      ilike(cities.name, p),
      ilike(localities.name, p)
    );
    if (qCond) conds.push(qCond);
  }

  const rows = await db
    .select({
      business: businesses,
      categoryName: businessCategories.name,
      categorySlug: businessCategories.slug,
      cityName: cities.name,
      citySlug: cities.slug,
      localityName: localities.name,
    })
    .from(businesses)
    .innerJoin(businessCategories, eq(businesses.categoryId, businessCategories.id))
    .innerJoin(locations, eq(businesses.locationId, locations.id))
    .innerJoin(cities, eq(locations.cityId, cities.id))
    .leftJoin(localities, eq(locations.localityId, localities.id))
    .where(and(...conds))
    .orderBy(desc(businesses.updatedAt))
    .limit(filters.limit ?? 24);

  if (rows.length === 0) return [];

  const bizIds = rows.map((r) => r.business.id);
  const imgs = await db
    .select()
    .from(businessImages)
    .where(inArray(businessImages.businessId, bizIds))
    .orderBy(businessImages.displayOrder);

  return rows.map((r) => {
    const bImgs = imgs.filter((i) => i.businessId === r.business.id);
    const cover = bImgs.find((i) => i.isCover) ?? bImgs[0] ?? null;
    return {
      ...r.business,
      categoryName: r.categoryName,
      categorySlug: r.categorySlug,
      cityName: r.cityName,
      citySlug: r.citySlug,
      localityName: r.localityName,
      coverImageUrl: cover?.url ?? null,
    };
  });
}

export async function getBusinessDetail(idOrSlug: string, viewerUserId?: string) {
  await ensureSchema();
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idOrSlug);

  const [row] = await db
    .select({
      business: businesses,
      category: businessCategories,
      location: locations,
      city: cities,
      locality: localities,
      state: states,
      ownerName: users.name,
    })
    .from(businesses)
    .innerJoin(businessCategories, eq(businesses.categoryId, businessCategories.id))
    .innerJoin(locations, eq(businesses.locationId, locations.id))
    .innerJoin(cities, eq(locations.cityId, cities.id))
    .innerJoin(states, eq(locations.stateId, states.id))
    .leftJoin(localities, eq(locations.localityId, localities.id))
    .innerJoin(users, eq(businesses.ownerId, users.id))
    .where(isUuid ? eq(businesses.id, idOrSlug) : eq(businesses.slug, idOrSlug))
    .limit(1);

  if (!row) return null;

  const canManage = viewerUserId ? await canManageBusiness(viewerUserId, row.business.id) : false;
  const isMod = viewerUserId
    ? await hasPermission(viewerUserId, PERMISSION_SLUGS.BUSINESS_REVIEW)
    : false;

  if (row.business.status !== "approved" && !canManage && !isMod) {
    return null;
  }

  const [images, roomTypes, activeOffers, activeEvents, bizAmenities] = await Promise.all([
    db
      .select()
      .from(businessImages)
      .where(eq(businessImages.businessId, row.business.id))
      .orderBy(businessImages.displayOrder),
    db
      .select()
      .from(hotelRoomTypes)
      .where(eq(hotelRoomTypes.businessId, row.business.id))
      .orderBy(asc(hotelRoomTypes.indicativePricePaise)),
    db.select().from(offers).where(eq(offers.businessId, row.business.id)),
    db.select().from(events).where(eq(events.businessId, row.business.id)),
    db
      .select({ id: amenities.id, name: amenities.name, slug: amenities.slug })
      .from(businessAmenities)
      .innerJoin(amenities, eq(businessAmenities.amenityId, amenities.id))
      .where(eq(businessAmenities.businessId, row.business.id)),
  ]);

  return {
    ...row.business,
    ownerName: row.ownerName,
    category: row.category,
    location: {
      cityName: row.city.name,
      stateName: row.state.name,
      localityName: row.locality?.name ?? null,
      addressLine1: row.location.addressLine1,
      landmark: row.location.landmark,
    },
    images,
    roomTypes,
    offers: activeOffers,
    events: activeEvents,
    amenities: bizAmenities,
  };
}

export async function getUserBusinesses(userId: string) {
  await ensureSchema();
  const owned = await db
    .select({
      business: businesses,
      categoryName: businessCategories.name,
      cityName: cities.name,
    })
    .from(businesses)
    .innerJoin(businessCategories, eq(businesses.categoryId, businessCategories.id))
    .innerJoin(locations, eq(businesses.locationId, locations.id))
    .innerJoin(cities, eq(locations.cityId, cities.id))
    .where(eq(businesses.ownerId, userId))
    .orderBy(desc(businesses.updatedAt));

  return owned;
}

export async function addHotelRoomType(
  actorId: string,
  businessId: string,
  input: { name: string; description?: string; maxGuests: number; indicativePriceRupees: number }
) {
  await ensureSchema();
  if (!(await canManageBusiness(actorId, businessId))) {
    throw new ForbiddenError("Not authorized to manage this business");
  }
  const [rt] = await db
    .insert(hotelRoomTypes)
    .values({
      businessId,
      name: input.name,
      description: input.description ?? null,
      maxGuests: input.maxGuests,
      indicativePricePaise: Math.round(input.indicativePriceRupees * 100),
      isAvailable: true,
    })
    .returning();
  return rt;
}

export async function addBusinessOffer(
  actorId: string,
  businessId: string,
  input: { title: string; description: string; promoCode?: string }
) {
  await ensureSchema();
  if (!(await canManageBusiness(actorId, businessId))) {
    throw new ForbiddenError("Not authorized to manage this business");
  }
  const [offer] = await db
    .insert(offers)
    .values({
      businessId,
      title: input.title,
      description: input.description,
      promoCode: input.promoCode ?? null,
      isActive: true,
    })
    .returning();
  return offer;
}

export async function addBusinessEvent(
  actorId: string,
  businessId: string,
  input: { title: string; description: string; eventDate: string }
) {
  await ensureSchema();
  if (!(await canManageBusiness(actorId, businessId))) {
    throw new ForbiddenError("Not authorized to manage this business");
  }
  const [ev] = await db
    .insert(events)
    .values({
      businessId,
      title: input.title,
      description: input.description,
      eventDate: new Date(input.eventDate),
      isActive: true,
    })
    .returning();
  return ev;
}

export async function getBusinessModerationQueue(statusFilter?: string) {
  await ensureSchema();
  return db
    .select({
      business: businesses,
      categoryName: businessCategories.name,
      ownerName: users.name,
      ownerEmail: users.email,
      cityName: cities.name,
    })
    .from(businesses)
    .innerJoin(businessCategories, eq(businesses.categoryId, businessCategories.id))
    .innerJoin(users, eq(businesses.ownerId, users.id))
    .innerJoin(locations, eq(businesses.locationId, locations.id))
    .innerJoin(cities, eq(locations.cityId, cities.id))
    .where(statusFilter ? eq(businesses.status, statusFilter) : undefined)
    .orderBy(desc(businesses.updatedAt));
}

export async function moderateBusiness(params: {
  moderatorId: string;
  businessId: string;
  decision: "approve" | "reject" | "request_changes";
  publicReason?: string;
}) {
  await ensureSchema();
  const allowed = await hasPermission(params.moderatorId, PERMISSION_SLUGS.BUSINESS_REVIEW);
  if (!allowed) throw new ForbiddenError("Missing permission: business.review");

  const [existing] = await db
    .select()
    .from(businesses)
    .where(eq(businesses.id, params.businessId))
    .limit(1);
  if (!existing) throw new NotFoundError("Business not found");

  if (params.decision !== "approve" && !params.publicReason?.trim()) {
    throw new ValidationError("Please provide a reason when rejecting or requesting changes");
  }

  const nextStatus =
    params.decision === "approve"
      ? "approved"
      : params.decision === "reject"
        ? "rejected"
        : "changes_requested";

  const [updated] = await db
    .update(businesses)
    .set({
      status: nextStatus,
      rejectionReason: params.decision === "approve" ? null : (params.publicReason ?? null),
      updatedAt: new Date(),
    })
    .where(eq(businesses.id, params.businessId))
    .returning();

  await db.insert(moderationActions).values({
    moderatorId: params.moderatorId,
    targetType: "business",
    targetId: params.businessId,
    action: params.decision,
    publicReason: params.publicReason ?? null,
  });

  await recordAuditLog({
    actorId: params.moderatorId,
    action: `business.${params.decision}`,
    targetType: "business",
    targetId: params.businessId,
    metadata: { fromStatus: existing.status, toStatus: nextStatus },
  });

  await createNotification({
    userId: existing.ownerId,
    type: `business_${nextStatus}`,
    title:
      params.decision === "approve"
        ? `Business "${existing.name}" is now live!`
        : `Business "${existing.name}" needs attention`,
    body:
      params.decision === "approve"
        ? "Your hospitality profile has been approved and is visible in the directory."
        : `Reason: ${params.publicReason}`,
    link: params.decision === "approve" ? `/businesses/${existing.slug}` : `/dashboard/business`,
  });

  return updated;
}
