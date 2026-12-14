import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { ensureSchema } from "@/db/bootstrap";
import { supportMessages, supportTickets, users } from "@/db/schema";
import { hasPermission, PERMISSION_SLUGS } from "@/modules/auth/rbac";
import { ForbiddenError } from "@/modules/auth/session";
import { NotFoundError } from "@/modules/properties/service";

export async function createSupportTicket(
  userId: string,
  input: { subject: string; category: string; message: string }
) {
  await ensureSchema();
  const [ticket] = await db
    .insert(supportTickets)
    .values({
      userId,
      subject: input.subject,
      category: input.category,
      status: "open",
    })
    .returning();

  await db.insert(supportMessages).values({
    ticketId: ticket.id,
    senderId: userId,
    body: input.message,
  });

  return ticket;
}

export async function getUserSupportTickets(userId: string) {
  await ensureSchema();
  const tickets = await db
    .select()
    .from(supportTickets)
    .where(eq(supportTickets.userId, userId))
    .orderBy(desc(supportTickets.updatedAt));

  return tickets;
}

export async function getAllSupportTickets() {
  await ensureSchema();
  return db
    .select({
      ticket: supportTickets,
      userName: users.name,
      userEmail: users.email,
    })
    .from(supportTickets)
    .innerJoin(users, eq(supportTickets.userId, users.id))
    .orderBy(desc(supportTickets.updatedAt));
}

export async function getTicketMessages(actorId: string, ticketId: string) {
  await ensureSchema();
  const [ticket] = await db
    .select()
    .from(supportTickets)
    .where(eq(supportTickets.id, ticketId))
    .limit(1);
  if (!ticket) throw new NotFoundError("Ticket not found");

  const isStaff = await hasPermission(actorId, PERMISSION_SLUGS.SUPPORT_MANAGE);
  if (ticket.userId !== actorId && !isStaff) {
    throw new ForbiddenError("Not authorized to view this ticket");
  }

  return db
    .select({
      message: supportMessages,
      senderName: users.name,
    })
    .from(supportMessages)
    .innerJoin(users, eq(supportMessages.senderId, users.id))
    .where(eq(supportMessages.ticketId, ticketId))
    .orderBy(asc(supportMessages.createdAt));
}

export async function replyToSupportTicket(
  actorId: string,
  ticketId: string,
  body: string,
  newStatus?: "open" | "in_progress" | "resolved" | "closed"
) {
  await ensureSchema();
  const [ticket] = await db
    .select()
    .from(supportTickets)
    .where(eq(supportTickets.id, ticketId))
    .limit(1);
  if (!ticket) throw new NotFoundError("Ticket not found");

  const isStaff = await hasPermission(actorId, PERMISSION_SLUGS.SUPPORT_MANAGE);
  if (ticket.userId !== actorId && !isStaff) {
    throw new ForbiddenError("Not authorized");
  }

  const [msg] = await db
    .insert(supportMessages)
    .values({
      ticketId,
      senderId: actorId,
      body,
    })
    .returning();

  if (newStatus && isStaff) {
    await db
      .update(supportTickets)
      .set({ status: newStatus, updatedAt: new Date() })
      .where(eq(supportTickets.id, ticketId));
  }

  return msg;
}
