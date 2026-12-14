import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getServerSession } from "@/modules/auth/session";
import { PERMISSION_SLUGS } from "@/modules/auth/rbac";
import { listUsersWithRoles } from "@/modules/admin/service";
import { AdminUsersClient } from "@/components/admin-users-client";

async function AdminUsersContent({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const user = await getServerSession();
  if (!user) redirect("/auth/sign-in");
  if (!user.permissions.includes(PERMISSION_SLUGS.USER_MANAGE)) redirect("/admin");

  const sp = await searchParams;
  const users = await listUsersWithRoles(sp.q);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/admin"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Admin Console
      </Link>

      <div className="mt-4 mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-stone-900">Users &amp; Role Management</h1>
        <form action="/admin/users" method="GET" className="flex gap-2">
          <input
            type="text"
            name="q"
            defaultValue={sp.q ?? ""}
            placeholder="Search name or email..."
            className="h-9 rounded-lg border border-stone-300 bg-white px-3 text-sm"
          />
          <button
            type="submit"
            className="h-9 rounded-lg bg-stone-900 px-3 text-sm font-medium text-white cursor-pointer"
          >
            Search
          </button>
        </form>
      </div>

      <AdminUsersClient
        users={users}
        currentUserId={user.id}
        canAssignRoles={user.permissions.includes(PERMISSION_SLUGS.ROLE_ASSIGN)}
      />
    </div>
  );
}

export default function AdminUsersPage(props: {
  searchParams: Promise<{ q?: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-12 text-center text-stone-500">Loading...</div>}>
      <AdminUsersContent searchParams={props.searchParams} />
    </Suspense>
  );
}
