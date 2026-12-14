import { headers } from "next/headers";
import { auth } from "./auth";
import { ensureSchema } from "@/db/bootstrap";
import {
  getUserRolesAndPermissions,
  isUserActive,
  type PermissionSlug,
  type RoleSlug,
} from "./rbac";

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  phone?: string | null;
  status: string;
  roles: RoleSlug[];
  permissions: PermissionSlug[];
}

export class UnauthorizedError extends Error {
  status = 401;
  constructor(message = "Authentication required") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

export class ForbiddenError extends Error {
  status = 403;
  constructor(message = "You do not have permission to perform this action") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export async function getServerSession(): Promise<AuthenticatedUser | null> {
  await ensureSchema();
  const reqHeaders = await headers();
  const session = await auth.api.getSession({
    headers: reqHeaders,
  });

  if (!session?.user) {
    return null;
  }

  const active = await isUserActive(session.user.id);
  if (!active) {
    return null;
  }

  const { roles, permissions } = await getUserRolesAndPermissions(session.user.id);

  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    image: session.user.image,
    phone: (session.user as { phone?: string | null }).phone ?? null,
    status: (session.user as { status?: string }).status ?? "active",
    roles,
    permissions,
  };
}

export async function requireAuth(): Promise<AuthenticatedUser> {
  const user = await getServerSession();
  if (!user) {
    throw new UnauthorizedError();
  }
  return user;
}

export async function requirePermission(permission: PermissionSlug): Promise<AuthenticatedUser> {
  const user = await requireAuth();
  if (!user.permissions.includes(permission)) {
    throw new ForbiddenError(`Missing required permission: ${permission}`);
  }
  return user;
}

export async function requireAnyRole(allowedRoles: RoleSlug[]): Promise<AuthenticatedUser> {
  const user = await requireAuth();
  if (!allowedRoles.some((r) => user.roles.includes(r))) {
    throw new ForbiddenError("Insufficient role privileges");
  }
  return user;
}
