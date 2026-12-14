import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getServerSession } from "@/modules/auth/session";
import { getUserNotifications } from "@/modules/notifications/service";
import { NotificationsClient } from "@/components/notifications-client";

async function NotificationsContent() {
  const user = await getServerSession();
  if (!user) redirect("/auth/sign-in");

  const items = await getUserNotifications(user.id);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-stone-900">Notifications</h1>
      <p className="mt-1 mb-6 text-sm text-stone-600">
        Updates on your room listings, moderation reviews, and enquiries.
      </p>
      <NotificationsClient initialItems={items} />
    </div>
  );
}

export default function NotificationsPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-stone-500">Loading...</div>}>
      <NotificationsContent />
    </Suspense>
  );
}
