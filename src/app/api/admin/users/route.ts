import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api-response";
import { requirePermission } from "@/modules/auth/session";
import { PERMISSION_SLUGS, ROLE_SLUGS, type RoleSlug } from "@/modules/auth/rbac";
import { listUsersWithRoles, setUserRoles, updateUserStatus } from "@/modules/admin/service";

export async function GET(req: NextRequest) {
  try {
    await requirePermission(PERMISSION_SLUGS.USER_MANAGE);
    const q = req.nextUrl.searchParams.get("q") ?? undefined;
    const users = await listUsersWithRoles(q);
    return NextResponse.json({ users });
  } catch (err) {
    return handleApiError(err);
  }
}

const patchUserSchema = z.object({
  userId: z.string().min(1),
  status: z.enum(["active", "suspended"]).optional(),
  roles: z
    .array(
      z.enum([
        ROLE_SLUGS.CUSTOMER,
        ROLE_SLUGS.ROOM_OWNER,
        ROLE_SLUGS.BUSINESS_OWNER,
        ROLE_SLUGS.BUSINESS_STAFF,
        ROLE_SLUGS.MODERATOR,
        ROLE_SLUGS.SUPPORT_AGENT,
        ROLE_SLUGS.AD_MANAGER,
        ROLE_SLUGS.FINANCE_MANAGER,
        ROLE_SLUGS.SUPER_ADMIN,
      ])
    )
    .optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    const actor = await requirePermission(PERMISSION_SLUGS.USER_MANAGE);
    const body = await req.json();
    const parsed = patchUserSchema.parse(body);

    if (parsed.status) {
      await updateUserStatus(actor.id, parsed.userId, parsed.status);
    }

    if (parsed.roles) {
      await setUserRoles(actor.id, parsed.userId, parsed.roles as RoleSlug[]);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
