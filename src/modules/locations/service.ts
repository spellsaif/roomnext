import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { ensureSchema } from "@/db/bootstrap";
import { seedBaseData } from "@/db/seed-data";
import { amenities, cities, localities, states } from "@/db/schema";

export async function getCitiesWithLocalities() {
  await ensureSchema();
  await seedBaseData();

  const cityRows = await db
    .select({
      id: cities.id,
      name: cities.name,
      slug: cities.slug,
      stateId: cities.stateId,
      stateName: states.name,
    })
    .from(cities)
    .innerJoin(states, eq(cities.stateId, states.id))
    .where(eq(cities.isActive, true))
    .orderBy(asc(cities.name));

  const localityRows = await db
    .select({
      id: localities.id,
      cityId: localities.cityId,
      name: localities.name,
      slug: localities.slug,
      postalCode: localities.postalCode,
    })
    .from(localities)
    .orderBy(asc(localities.name));

  return cityRows.map((c) => ({
    ...c,
    localities: localityRows.filter((l) => l.cityId === c.id),
  }));
}

export async function getAllAmenities() {
  await ensureSchema();
  await seedBaseData();
  return db.select().from(amenities).orderBy(asc(amenities.name));
}
