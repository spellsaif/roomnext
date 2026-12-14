import { desc, eq, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { ensureSchema } from "@/db/bootstrap";
import {
  enquiries,
  listingReports,
  pageViews,
  properties,
  roles,
  userRoleAssignments,
  users,
} from "@/db/schema";
import {
  assignRoleToUser,
  hasPermission,
  PERMISSION_SLUGS,
  revokeRoleFromUser,
  type RoleSlug,
} from "@/modules/auth/rbac";
import { ForbiddenError } from "@/modules/auth/session";
import { NotFoundError, ValidationError } from "@/modules/properties/service";
import { recordAuditLog } from "./audit";

export async function getAdminOverview() {
  await ensureSchema();

  const allProps = await db.select({ status: properties.status }).from(properties);
  const allUsers = await db.select({ status: users.status }).from(users);
  const openReports = await db
    .select({ id: listingReports.id })
    .from(listingReports)
    .where(eq(listingReports.status, "open"));
  const allEnquiries = await db.select({ id: enquiries.id }).from(enquiries);
  const allViews = await db.select({ id: pageViews.id }).from(pageViews);

  return {
    totalListings: allProps.length,
    approvedListings: allProps.filter((p) => p.status === "approved").length,
    pendingReviewListings: allProps.filter((p) => p.status === "pending_review").length,
    totalUsers: allUsers.length,
    activeUsers: allUsers.filter((u) => u.status === "active").length,
    openReports: openReports.length,
    totalEnquiries: allEnquiries.length,
    totalViews: allViews.length,
  };
}

export async function listUsersWithRoles(search?: string) {
  await ensureSchema();

  const userRows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      phone: users.phone,
      status: users.status,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(
      search && search.trim()
        ? or(ilike(users.name, `%${search.trim()}%`), ilike(users.email, `%${search.trim()}%`))
        : undefined
    )
    .orderBy(desc(users.createdAt))
    .limit(50);

  const assignments = await db
    .select({
      userId: userRoleAssignments.userId,
      roleSlug: roles.slug,
      roleName: roles.name,
    })
    .from(userRoleAssignments)
    .innerJoin(roles, eq(userRoleAssignments.roleId, roles.id));

  return userRows.map((u) => ({
    ...u,
    roles: assignments.filter((a) => a.userId === u.id).map((a) => a.roleSlug as RoleSlug),
  }));
}

export async function updateUserStatus(
  actorId: string,
  targetUserId: string,
  status: "active" | "suspended"
) {
  await ensureSchema();

  const allowed = await hasPermission(actorId, PERMISSION_SLUGS.USER_MANAGE);
  if (!allowed) {
    throw new ForbiddenError("Missing permission: user.manage");
  }

  if (actorId === targetUserId) {
    throw new ValidationError("You cannot suspend or modify your own account status");
  }

  const [target] = await db.select().from(users).where(eq(users.id, targetUserId)).limit(1);
  if (!target) throw new NotFoundError("User not found");

  const [updated] = await db
    .update(users)
    .set({ status, updatedAt: new Date() })
    .where(eq(users.id, targetUserId))
    .returning();

  await recordAuditLog({
    actorId,
    action: `user.status_${status}`,
    targetType: "user",
    targetId: targetUserId,
    metadata: { previousStatus: target.status, newStatus: status },
  });

  return updated;
}

export async function setUserRoles(
  actorId: string,
  targetUserId: string,
  desiredRoles: RoleSlug[]
) {
  await ensureSchema();

  const allowed = await hasPermission(actorId, PERMISSION_SLUGS.ROLE_ASSIGN);
  if (!allowed) {
    throw new ForbiddenError("Missing permission: role.assign");
  }

  // PRD 15: Staff cannot escalate their own permissions
  if (actorId === targetUserId) {
    throw new ForbiddenError("You cannot modify your own roles or permissions");
  }

  const [target] = await db.select().from(users).where(eq(users.id, targetUserId)).limit(1);
  if (!target) throw new NotFoundError("User not found");

  const currentAssignments = await db
    .select({ roleSlug: roles.slug })
    .from(userRoleAssignments)
    .innerJoin(roles, eq(userRoleAssignments.roleId, roles.id))
    .where(eq(userRoleAssignments.userId, targetUserId));

  const currentSlugs = currentAssignments.map((a) => a.roleSlug as RoleSlug);

  for (const slug of desiredRoles) {
    if (!currentSlugs.includes(slug)) {
      await assignRoleToUser(targetUserId, slug, actorId);
    }
  }

  for (const slug of currentSlugs) {
    if (!desiredRoles.includes(slug)) {
      await revokeRoleFromUser(targetUserId, slug);
    }
  }

  await recordAuditLog({
    actorId,
    action: "user.roles_updated",
    targetType: "user",
    targetId: targetUserId,
    metadata: { previousRoles: currentSlugs, newRoles: desiredRoles },
  });
}
