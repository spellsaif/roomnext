import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { ensureSchema } from "@/db/bootstrap";
import { enquiries, enquiryMessages, users } from "@/db/schema";
import { ForbiddenError } from "@/modules/auth/session";
import { NotFoundError } from "@/modules/properties/service";
import { createNotification } from "@/modules/notifications/service";

export async function getEnquiryThread(userId: string, enquiryId: string) {
  await ensureSchema();
  const [enq] = await db.select().from(enquiries).where(eq(enquiries.id, enquiryId)).limit(1);
  if (!enq) throw new NotFoundError("Enquiry not found");
  if (enq.customerId !== userId && enq.ownerId !== userId) {
    throw new ForbiddenError("You are not part of this conversation");
  }

  return db
    .select({
      message: enquiryMessages,
      senderName: users.name,
    })
    .from(enquiryMessages)
    .innerJoin(users, eq(enquiryMessages.senderId, users.id))
    .where(eq(enquiryMessages.enquiryId, enquiryId))
    .orderBy(asc(enquiryMessages.createdAt));
}

export async function sendEnquiryMessage(userId: string, enquiryId: string, body: string) {
  await ensureSchema();
  const [enq] = await db.select().from(enquiries).where(eq(enquiries.id, enquiryId)).limit(1);
  if (!enq) throw new NotFoundError("Enquiry not found");
  if (enq.customerId !== userId && enq.ownerId !== userId) {
    throw new ForbiddenError("You are not part of this conversation");
  }

  const [msg] = await db
    .insert(enquiryMessages)
    .values({
      enquiryId,
      senderId: userId,
      body,
    })
    .returning();

  const recipientId = userId === enq.customerId ? enq.ownerId : enq.customerId;
  await createNotification({
    userId: recipientId,
    type: "new_message",
    title: "New message on enquiry",
    body: body.slice(0, 120),
    link: recipientId === enq.ownerId ? "/dashboard/owner/enquiries" : "/dashboard/enquiries",
  });

  return msg;
}
