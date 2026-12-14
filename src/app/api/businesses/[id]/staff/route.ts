import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { businesses, businessStaff, users } from "@/db/schema";
import { handleApiError } from "@/lib/api-response";
import { ForbiddenError, requireAuth } from "@/modules/auth/session";
import { NotFoundError } from "@/modules/properties/service";
import { assignRoleToUser, ROLE_SLUGS } from "@/modules/auth/rbac";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    const [biz] = await db.select().from(businesses).where(eq(businesses.id, id)).limit(1);
    if (!biz) throw new NotFoundError("Business not found");
    if (biz.ownerId !== user.id) throw new ForbiddenError("Only business owner can view staff");

    const staff = await db
      .select({
        id: businessStaff.id,
        roleTitle: businessStaff.roleTitle,
        canManageBookings: businessStaff.canManageBookings,
        canManageOffers: businessStaff.canManageOffers,
        userName: users.name,
        userEmail: users.email,
      })
      .from(businessStaff)
      .innerJoin(users, eq(businessStaff.userId, users.id))
      .where(eq(businessStaff.businessId, id));

    return NextResponse.json({ staff });
  } catch (err) {
    return handleApiError(err);
  }
}

const addStaffSchema = z.object({
  email: z.string().email(),
  roleTitle: z.string().trim().min(2).max(60).default("Manager"),
  canManageBookings: z.boolean().default(true),
  canManageOffers: z.boolean().default(false),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    const [biz] = await db.select().from(businesses).where(eq(businesses.id, id)).limit(1);
    if (!biz) throw new NotFoundError("Business not found");
    if (biz.ownerId !== user.id) throw new ForbiddenError("Only business owner can add staff");

    const parsed = addStaffSchema.parse(await req.json());
    const [targetUser] = await db
      .select()
      .from(users)
      .where(eq(users.email, parsed.email))
      .limit(1);
    if (!targetUser) {
      throw new NotFoundError("No registered user found with that email");
    }

    await assignRoleToUser(targetUser.id, ROLE_SLUGS.BUSINESS_STAFF, user.id);

    const [member] = await db
      .insert(businessStaff)
      .values({
        businessId: id,
        userId: targetUser.id,
        roleTitle: parsed.roleTitle,
        canManageBookings: parsed.canManageBookings,
        canManageOffers: parsed.canManageOffers,
      })
      .onConflictDoNothing()
      .returning();

    return NextResponse.json({ member }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    const staffId = req.nextUrl.searchParams.get("staffId");
    if (!staffId) throw new NotFoundError("Missing staffId");

    const [biz] = await db.select().from(businesses).where(eq(businesses.id, id)).limit(1);
    if (!biz) throw new NotFoundError("Business not found");
    if (biz.ownerId !== user.id) throw new ForbiddenError("Only business owner can remove staff");

    await db
      .delete(businessStaff)
      .where(and(eq(businessStaff.id, staffId), eq(businessStaff.businessId, id)));

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
