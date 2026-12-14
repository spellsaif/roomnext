import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "@/modules/auth/session";
import { ProfileClient } from "@/components/profile-client";
import { Card } from "@/components/ui/card";

async function ProfileContent() {
  const user = await getServerSession();
  if (!user) redirect("/auth/sign-in");

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Profile &amp; Account Settings</h1>
        <p className="mt-1 text-sm text-stone-600">
          Manage your contact details and jump to your RoomNext dashboards.
        </p>
      </div>

      <ProfileClient user={user} />

      <Card className="p-6">
        <h2 className="text-base font-semibold text-stone-900">Quick Access</h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Link href="/dashboard/saved" className="rounded-lg border border-stone-200 p-3 text-sm hover:bg-stone-50">
            Saved Rooms &amp; Compare
          </Link>
          <Link href="/dashboard/enquiries" className="rounded-lg border border-stone-200 p-3 text-sm hover:bg-stone-50">
            My Enquiries &amp; Messages
          </Link>
          <Link href="/dashboard/bookings" className="rounded-lg border border-stone-200 p-3 text-sm hover:bg-stone-50">
            My Booking Requests
          </Link>
          <Link href="/dashboard/owner" className="rounded-lg border border-stone-200 p-3 text-sm hover:bg-stone-50">
            Room Owner Hub
          </Link>
          <Link href="/dashboard/business" className="rounded-lg border border-stone-200 p-3 text-sm hover:bg-stone-50">
            Hospitality Business Hub
          </Link>
          <Link href="/dashboard/advertiser" className="rounded-lg border border-stone-200 p-3 text-sm hover:bg-stone-50">
            Local Advertising
          </Link>
        </div>
      </Card>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-stone-500">Loading...</div>}>
      <ProfileContent />
    </Suspense>
  );
}
