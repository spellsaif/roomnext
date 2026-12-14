import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { ensureSchema } from "@/db/bootstrap";
import { permissions, rolePermissions, roles, userRoleAssignments, users } from "@/db/schema";
import {
  PERMISSION_SLUGS,
  ROLE_SLUGS,
  type PermissionSlug,
  type RoleSlug,
} from "./roles";

export {
  PERMISSION_SLUGS,
  ROLE_SLUGS,
  type PermissionSlug,
  type RoleSlug,
};

export const ROLE_PERMISSION_MAP: Record<RoleSlug, PermissionSlug[]> = {
  customer: [PERMISSION_SLUGS.ENQUIRY_CREATE],
  room_owner: [
    PERMISSION_SLUGS.LISTING_CREATE,
    PERMISSION_SLUGS.LISTING_EDIT_OWN,
    PERMISSION_SLUGS.ENQUIRY_CREATE,
    PERMISSION_SLUGS.ENQUIRY_MANAGE_OWN,
  ],
  business_owner: [
    PERMISSION_SLUGS.ENQUIRY_CREATE,
    PERMISSION_SLUGS.ENQUIRY_MANAGE_OWN,
    PERMISSION_SLUGS.BUSINESS_CREATE,
  ],
  business_staff: [],
  moderator: [
    PERMISSION_SLUGS.LISTING_REVIEW,
    PERMISSION_SLUGS.BUSINESS_REVIEW,
    PERMISSION_SLUGS.REPORT_REVIEW,
    PERMISSION_SLUGS.REVIEW_MODERATE,
    PERMISSION_SLUGS.ADMIN_OVERVIEW,
  ],
  support_agent: [
    PERMISSION_SLUGS.REPORT_REVIEW,
    PERMISSION_SLUGS.SUPPORT_MANAGE,
    PERMISSION_SLUGS.ADMIN_OVERVIEW,
  ],
  ad_manager: [PERMISSION_SLUGS.CAMPAIGN_APPROVE, PERMISSION_SLUGS.ADMIN_OVERVIEW],
  finance_manager: [PERMISSION_SLUGS.ADMIN_OVERVIEW],
  super_admin: Object.values(PERMISSION_SLUGS),
};

export async function getUserRolesAndPermissions(userId: string): Promise<{
  roles: RoleSlug[];
  permissions: PermissionSlug[];
}> {
  await ensureSchema();

  const assignedRoles = await db
    .select({
      roleId: roles.id,
      slug: roles.slug,
    })
    .from(userRoleAssignments)
    .innerJoin(roles, eq(userRoleAssignments.roleId, roles.id))
    .where(eq(userRoleAssignments.userId, userId));

  if (assignedRoles.length === 0) {
    return { roles: [], permissions: [] };
  }

  const roleIds = assignedRoles.map((r) => r.roleId);
  const roleSlugs = assignedRoles.map((r) => r.slug as RoleSlug);

  if (roleSlugs.includes(ROLE_SLUGS.SUPER_ADMIN)) {
    return {
      roles: roleSlugs,
      permissions: Object.values(PERMISSION_SLUGS),
    };
  }

  const perms = await db
    .select({ slug: permissions.slug })
    .from(rolePermissions)
    .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
    .where(inArray(rolePermissions.roleId, roleIds));

  const uniquePerms = Array.from(new Set(perms.map((p) => p.slug as PermissionSlug)));

  return {
    roles: roleSlugs,
    permissions: uniquePerms,
  };
}

export async function hasPermission(userId: string, permission: PermissionSlug): Promise<boolean> {
  const { permissions: userPerms } = await getUserRolesAndPermissions(userId);
  return userPerms.includes(permission);
}

export async function hasRole(userId: string, role: RoleSlug): Promise<boolean> {
  const { roles: userRoles } = await getUserRolesAndPermissions(userId);
  return userRoles.includes(role);
}

export async function assignRoleToUser(
  targetUserId: string,
  roleSlug: RoleSlug,
  assignedBy?: string
): Promise<void> {
  await ensureSchema();

  const [role] = await db.select().from(roles).where(eq(roles.slug, roleSlug)).limit(1);
  if (!role) {
    throw new Error(`Role not found: ${roleSlug}`);
  }

  await db
    .insert(userRoleAssignments)
    .values({
      userId: targetUserId,
      roleId: role.id,
      assignedBy: assignedBy ?? null,
    })
    .onConflictDoNothing();
}

export async function revokeRoleFromUser(targetUserId: string, roleSlug: RoleSlug): Promise<void> {
  await ensureSchema();

  const [role] = await db.select().from(roles).where(eq(roles.slug, roleSlug)).limit(1);
  if (!role) return;

  const existing = await db
    .select()
    .from(userRoleAssignments)
    .where(eq(userRoleAssignments.userId, targetUserId));

  const match = existing.find((e) => e.roleId === role.id);
  if (match) {
    await db.delete(userRoleAssignments).where(eq(userRoleAssignments.id, match.id));
  }
}

export async function isUserActive(userId: string): Promise<boolean> {
  const [user] = await db
    .select({ status: users.status })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  return user?.status === "active";
}
