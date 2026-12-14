import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { ensureSchema } from "@/db/bootstrap";
import {
  bookings,
  bookingStatusHistory,
  businesses,
  hotelRoomTypes,
  users,
} from "@/db/schema";
import { canManageBusiness } from "@/modules/businesses/service";
import { ForbiddenError } from "@/modules/auth/session";
import { NotFoundError, ValidationError } from "@/modules/properties/service";
import { createNotification } from "@/modules/notifications/service";

export async function createBookingRequest(
  customerId: string,
  businessId: string,
  input: {
    roomTypeId?: string | null;
    checkInDate: string;
    checkOutDate: string;
    guests: number;
    customerNote?: string;
    contactPhone?: string;
  }
) {
  await ensureSchema();

  const [biz] = await db
    .select()
    .from(businesses)
    .where(eq(businesses.id, businessId))
    .limit(1);
  if (!biz || biz.status !== "approved") {
    throw new NotFoundError("Approved business not found");
  }
  if (biz.ownerId === customerId) {
    throw new ValidationError("You cannot submit a booking request to your own business");
  }

  const checkIn = new Date(input.checkInDate);
  const checkOut = new Date(input.checkOutDate);
  if (isNaN(checkIn.getTime()) || isNaN(checkOut.getTime()) || checkOut <= checkIn) {
    throw new ValidationError("Check-out date must be after check-in date");
  }

  const [booking] = await db
    .insert(bookings)
    .values({
      businessId,
      roomTypeId: input.roomTypeId || null,
      customerId,
      checkInDate: checkIn,
      checkOutDate: checkOut,
      guests: Math.max(1, input.guests),
      customerNote: input.customerNote ?? null,
      contactPhone: input.contactPhone ?? null,
      status: "requested",
    })
    .returning();

  await db.insert(bookingStatusHistory).values({
    bookingId: booking.id,
    fromStatus: null,
    toStatus: "requested",
    changedBy: customerId,
    note: "Booking request submitted",
  });

  await createNotification({
    userId: biz.ownerId,
    type: "booking_requested",
    title: `New booking request for ${biz.name}`,
    body: `A guest requested a stay from ${checkIn.toLocaleDateString("en-IN")} to ${checkOut.toLocaleDateString("en-IN")}.`,
    link: `/dashboard/business`,
  });

  return booking;
}

export async function getCustomerBookings(customerId: string) {
  await ensureSchema();
  return db
    .select({
      booking: bookings,
      businessName: businesses.name,
      businessSlug: businesses.slug,
      roomTypeName: hotelRoomTypes.name,
    })
    .from(bookings)
    .innerJoin(businesses, eq(bookings.businessId, businesses.id))
    .leftJoin(hotelRoomTypes, eq(bookings.roomTypeId, hotelRoomTypes.id))
    .where(eq(bookings.customerId, customerId))
    .orderBy(desc(bookings.createdAt));
}

export async function getBusinessBookings(actorId: string, businessId: string) {
  await ensureSchema();
  if (!(await canManageBusiness(actorId, businessId))) {
    throw new ForbiddenError("Not authorized to view bookings for this business");
  }
  return db
    .select({
      booking: bookings,
      customerName: users.name,
      customerEmail: users.email,
      roomTypeName: hotelRoomTypes.name,
    })
    .from(bookings)
    .innerJoin(users, eq(bookings.customerId, users.id))
    .leftJoin(hotelRoomTypes, eq(bookings.roomTypeId, hotelRoomTypes.id))
    .where(eq(bookings.businessId, businessId))
    .orderBy(desc(bookings.createdAt));
}

export async function respondToBooking(
  actorId: string,
  bookingId: string,
  status: "accepted" | "declined" | "change_proposed",
  responseNote?: string
) {
  await ensureSchema();
  const [existing] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.id, bookingId))
    .limit(1);
  if (!existing) throw new NotFoundError("Booking request not found");

  if (!(await canManageBusiness(actorId, existing.businessId))) {
    throw new ForbiddenError("Not authorized to respond to this booking");
  }

  const [updated] = await db
    .update(bookings)
    .set({
      status,
      businessResponseNote: responseNote ?? null,
      updatedAt: new Date(),
    })
    .where(eq(bookings.id, bookingId))
    .returning();

  await db.insert(bookingStatusHistory).values({
    bookingId,
    fromStatus: existing.status,
    toStatus: status,
    changedBy: actorId,
    note: responseNote ?? null,
  });

  await createNotification({
    userId: existing.customerId,
    type: `booking_${status}`,
    title: `Booking request ${status.replace("_", " ")}`,
    body: responseNote || `Your booking request status is now ${status.replace("_", " ")}.`,
    link: `/dashboard/bookings`,
  });

  return updated;
}
