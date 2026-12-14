import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getServerSession } from "@/modules/auth/session";
import { PERMISSION_SLUGS } from "@/modules/auth/rbac";
import { getAllSupportTickets } from "@/modules/support/service";
import { AdminSupportClient } from "@/components/admin-support-client";

async function AdminSupportContent() {
  const user = await getServerSession();
  if (!user) redirect("/auth/sign-in");
  if (!user.permissions.includes(PERMISSION_SLUGS.SUPPORT_MANAGE)) redirect("/admin");

  const items = await getAllSupportTickets();

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/admin"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Admin Console
      </Link>
      <h1 className="mt-4 mb-6 text-2xl font-bold text-stone-900">Support Tickets</h1>
      <AdminSupportClient items={items} />
    </div>
  );
}

export default function AdminSupportPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-stone-500">Loading...</div>}>
      <AdminSupportContent />
    </Suspense>
  );
}
