import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getServerSession } from "@/modules/auth/session";
import { PERMISSION_SLUGS } from "@/modules/auth/rbac";
import { getBusinessModerationQueue } from "@/modules/businesses/service";
import { AdminBusinessesClient } from "@/components/admin-businesses-client";

async function AdminBusinessesContent() {
  const user = await getServerSession();
  if (!user) redirect("/auth/sign-in");
  if (!user.permissions.includes(PERMISSION_SLUGS.BUSINESS_REVIEW)) redirect("/admin");

  const items = await getBusinessModerationQueue();

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/admin"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Admin Console
      </Link>
      <h1 className="mt-4 mb-6 text-2xl font-bold text-stone-900">
        Hospitality Business Moderation
      </h1>
      <AdminBusinessesClient items={items} />
    </div>
  );
}

export default function AdminBusinessesPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-stone-500">Loading...</div>}>
      <AdminBusinessesContent />
    </Suspense>
  );
}
