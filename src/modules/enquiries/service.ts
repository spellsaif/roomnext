import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { ensureSchema } from "@/db/bootstrap";
import { cities, enquiries, localities, locations, properties, users } from "@/db/schema";
import { checkRateLimit } from "@/lib/rate-limit";
import { ForbiddenError } from "@/modules/auth/session";
import { NotFoundError, ValidationError } from "@/modules/properties/service";
import { createNotification } from "@/modules/notifications/service";

export class RateLimitError extends Error {
  status = 429;
  retryAfterSeconds: number;
  constructor(retryAfterSeconds: number) {
    super(`Too many enquiries. Please try again in ${retryAfterSeconds} seconds.`);
    this.name = "RateLimitError";
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export async function submitEnquiry(
  customerId: string,
  propertyId: string,
  input: { message: string; moveInDate?: string | null; contactPhone?: string | null }
) {
  await ensureSchema();

  const rate = checkRateLimit(`enquiry:${customerId}`, 5, 15 * 60 * 1000);
  if (!rate.allowed) {
    throw new RateLimitError(rate.retryAfterSeconds);
  }

  const [property] = await db
    .select()
    .from(properties)
    .where(eq(properties.id, propertyId))
    .limit(1);

  if (!property || property.status !== "approved") {
    throw new NotFoundError("Published listing not found");
  }

  if (property.ownerId === customerId) {
    throw new ValidationError("You cannot submit an enquiry on your own listing");
  }

  const [enquiry] = await db
    .insert(enquiries)
    .values({
      propertyId: property.id,
      customerId,
      ownerId: property.ownerId,
      message: input.message,
      moveInDate: input.moveInDate ? new Date(input.moveInDate) : null,
      contactPhone: input.contactPhone ?? null,
      status: "new",
    })
    .returning();

  await createNotification({
    userId: property.ownerId,
    type: "new_enquiry",
    title: "New room enquiry received",
    body: `Someone enquired about "${property.title}".`,
    link: `/dashboard/owner/enquiries`,
  });

  return enquiry;
}

export async function getOwnerEnquiries(ownerId: string) {
  await ensureSchema();

  return db
    .select({
      enquiry: enquiries,
      propertyTitle: properties.title,
      propertySlug: properties.slug,
      customerName: users.name,
      customerEmail: users.email,
    })
    .from(enquiries)
    .innerJoin(properties, eq(enquiries.propertyId, properties.id))
    .innerJoin(users, eq(enquiries.customerId, users.id))
    .where(eq(enquiries.ownerId, ownerId))
    .orderBy(desc(enquiries.createdAt));
}

export async function getCustomerEnquiries(customerId: string) {
  await ensureSchema();

  return db
    .select({
      enquiry: enquiries,
      propertyTitle: properties.title,
      propertySlug: properties.slug,
      rentPaise: properties.rentPaise,
      cityName: cities.name,
      localityName: localities.name,
    })
    .from(enquiries)
    .innerJoin(properties, eq(enquiries.propertyId, properties.id))
    .innerJoin(locations, eq(properties.locationId, locations.id))
    .innerJoin(cities, eq(locations.cityId, cities.id))
    .leftJoin(localities, eq(locations.localityId, localities.id))
    .where(eq(enquiries.customerId, customerId))
    .orderBy(desc(enquiries.createdAt));
}

export async function updateEnquiryStatus(
  ownerId: string,
  enquiryId: string,
  status: "new" | "contacted" | "scheduled_visit" | "closed" | "spam",
  ownerNotes?: string
) {
  await ensureSchema();

  const [existing] = await db
    .select()
    .from(enquiries)
    .where(eq(enquiries.id, enquiryId))
    .limit(1);

  if (!existing) throw new NotFoundError("Enquiry not found");
  if (existing.ownerId !== ownerId) {
    throw new ForbiddenError("You can only update enquiries for your own listings");
  }

  const [updated] = await db
    .update(enquiries)
    .set({
      status,
      ownerNotes: ownerNotes !== undefined ? ownerNotes : existing.ownerNotes,
      updatedAt: new Date(),
    })
    .where(eq(enquiries.id, enquiryId))
    .returning();

  await createNotification({
    userId: existing.customerId,
    type: "enquiry_updated",
    title: "Enquiry status updated",
    body: `Your enquiry status was updated to "${status.replace("_", " ")}".`,
    link: `/dashboard/enquiries`,
  });

  return updated;
}
