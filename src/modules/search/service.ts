import { and, asc, desc, eq, gte, ilike, inArray, lte, or, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { ensureSchema } from "@/db/bootstrap";
import { seedBaseData } from "@/db/seed-data";
import {
  amenities,
  cities,
  localities,
  locations,
  properties,
  propertyAmenities,
  propertyImages,
} from "@/db/schema";

export interface SearchFilters {
  q?: string;
  city?: string; // city slug or id
  locality?: string; // locality slug or id
  accommodationType?: string;
  furnishingStatus?: string;
  genderPreference?: string;
  minRentRupees?: number;
  maxRentRupees?: number;
  amenitySlugs?: string[];
  sort?: "newest" | "price_asc" | "price_desc" | "relevance";
  page?: number;
  limit?: number;
}

export async function searchProperties(filters: SearchFilters = {}) {
  await ensureSchema();
  await seedBaseData();

  const page = Math.max(1, filters.page ?? 1);
  const limit = Math.min(50, Math.max(1, filters.limit ?? 12));
  const offset = (page - 1) * limit;

  const conditions: SQL[] = [eq(properties.status, "approved")];

  if (filters.city) {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      filters.city
    );
    conditions.push(isUuid ? eq(cities.id, filters.city) : eq(cities.slug, filters.city));
  }

  if (filters.locality) {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      filters.locality
    );
    conditions.push(
      isUuid ? eq(localities.id, filters.locality) : eq(localities.slug, filters.locality)
    );
  }

  if (filters.accommodationType) {
    conditions.push(eq(properties.accommodationType, filters.accommodationType));
  }

  if (filters.furnishingStatus) {
    conditions.push(eq(properties.furnishingStatus, filters.furnishingStatus));
  }

  if (filters.genderPreference) {
    conditions.push(eq(properties.genderPreference, filters.genderPreference));
  }

  if (filters.minRentRupees !== undefined && filters.minRentRupees > 0) {
    conditions.push(gte(properties.rentPaise, Math.round(filters.minRentRupees * 100)));
  }

  if (filters.maxRentRupees !== undefined && filters.maxRentRupees > 0) {
    conditions.push(lte(properties.rentPaise, Math.round(filters.maxRentRupees * 100)));
  }

  if (filters.q && filters.q.trim().length > 0) {
    const pattern = `%${filters.q.trim()}%`;
    const searchCond = or(
      ilike(properties.title, pattern),
      ilike(properties.description, pattern),
      ilike(cities.name, pattern),
      ilike(localities.name, pattern),
      ilike(locations.landmark, pattern)
    );
    if (searchCond) conditions.push(searchCond);
  }

  // Filter by amenity slugs if provided
  if (filters.amenitySlugs && filters.amenitySlugs.length > 0) {
    const matchingAmenities = await db
      .select({ id: amenities.id })
      .from(amenities)
      .where(inArray(amenities.slug, filters.amenitySlugs));

    if (matchingAmenities.length > 0) {
      const amIds = matchingAmenities.map((a) => a.id);
      const propAmRows = await db
        .select({
          propertyId: propertyAmenities.propertyId,
          amenityId: propertyAmenities.amenityId,
        })
        .from(propertyAmenities)
        .where(inArray(propertyAmenities.amenityId, amIds));

      const countByProp = new Map<string, number>();
      for (const r of propAmRows) {
        countByProp.set(r.propertyId, (countByProp.get(r.propertyId) ?? 0) + 1);
      }

      const matchingPropIds = Array.from(countByProp.entries())
        .filter(([, count]) => count >= amIds.length)
        .map(([propId]) => propId);

      if (matchingPropIds.length === 0) {
        return { items: [], total: 0, page, limit, totalPages: 0 };
      }
      conditions.push(inArray(properties.id, matchingPropIds));
    }
  }

  const orderBy =
    filters.sort === "price_asc"
      ? [asc(properties.rentPaise), desc(properties.createdAt)]
      : filters.sort === "price_desc"
        ? [desc(properties.rentPaise), desc(properties.createdAt)]
        : [desc(properties.lastUpdatedAt), desc(properties.createdAt)];

  const allMatching = await db
    .select({
      property: properties,
      cityName: cities.name,
      citySlug: cities.slug,
      localityName: localities.name,
      localitySlug: localities.slug,
      landmark: locations.landmark,
    })
    .from(properties)
    .innerJoin(locations, eq(properties.locationId, locations.id))
    .innerJoin(cities, eq(locations.cityId, cities.id))
    .leftJoin(localities, eq(locations.localityId, localities.id))
    .where(and(...conditions))
    .orderBy(...orderBy);

  const total = allMatching.length;
  const paged = allMatching.slice(offset, offset + limit);

  if (paged.length === 0) {
    return {
      items: [],
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  const propIds = paged.map((p) => p.property.id);
  const images = await db
    .select()
    .from(propertyImages)
    .where(inArray(propertyImages.propertyId, propIds))
    .orderBy(propertyImages.displayOrder);

  const propAmenities = await db
    .select({
      propertyId: propertyAmenities.propertyId,
      name: amenities.name,
      slug: amenities.slug,
    })
    .from(propertyAmenities)
    .innerJoin(amenities, eq(propertyAmenities.amenityId, amenities.id))
    .where(inArray(propertyAmenities.propertyId, propIds));

  const items = paged.map((row) => {
    const propImgs = images.filter((img) => img.propertyId === row.property.id);
    const primary = propImgs.find((img) => img.isPrimary) ?? propImgs[0] ?? null;
    const ams = propAmenities.filter((a) => a.propertyId === row.property.id);
    return {
      ...row.property,
      cityName: row.cityName,
      citySlug: row.citySlug,
      localityName: row.localityName,
      localitySlug: row.localitySlug,
      landmark: row.landmark,
      primaryImageUrl: primary?.url ?? null,
      amenities: ams,
    };
  });

  return {
    items,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}
