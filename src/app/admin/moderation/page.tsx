import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getServerSession } from "@/modules/auth/session";
import { PERMISSION_SLUGS } from "@/modules/auth/rbac";
import { getModerationQueue } from "@/modules/moderation/service";
import { ModerationQueueClient } from "@/components/moderation-queue-client";

async function ModerationContent({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const user = await getServerSession();
  if (!user) redirect("/auth/sign-in");
  if (!user.permissions.includes(PERMISSION_SLUGS.LISTING_REVIEW)) redirect("/admin");

  const sp = await searchParams;
  const activeStatus = sp.status ?? "pending_review";
  const items = await getModerationQueue(activeStatus === "all" ? undefined : activeStatus);

  const tabs = [
    { key: "pending_review", label: "Pending Review" },
    { key: "changes_requested", label: "Changes Requested" },
    { key: "approved", label: "Approved" },
    { key: "rejected", label: "Rejected" },
    { key: "all", label: "All" },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/admin"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Admin Console
      </Link>

      <h1 className="mt-4 text-2xl font-bold text-stone-900">Listing Moderation Queue</h1>

      <div className="mt-4 mb-6 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={`/admin/moderation?status=${t.key}`}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
              activeStatus === t.key
                ? "bg-stone-900 text-white"
                : "bg-white border border-stone-200 text-stone-700 hover:bg-stone-50"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      <ModerationQueueClient items={items} />
    </div>
  );
}

export default function ModerationPage(props: {
  searchParams: Promise<{ status?: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-12 text-center text-stone-500">Loading...</div>}>
      <ModerationContent searchParams={props.searchParams} />
    </Suspense>
  );
}
