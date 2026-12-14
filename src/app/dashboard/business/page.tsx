import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getServerSession } from "@/modules/auth/session";
import { getCitiesWithLocalities } from "@/modules/locations/service";
import { getBusinessCategories, getUserBusinesses } from "@/modules/businesses/service";
import { getBusinessBookings } from "@/modules/bookings/service";
import { getViewCountsForTargets } from "@/modules/analytics/service";
import { BusinessHubClient } from "@/components/business-hub-client";
import { Card } from "@/components/ui/card";

async function BusinessHubContent() {
  const user = await getServerSession();
  if (!user) redirect("/auth/sign-in");

  const [categories, cities, ownedBusinesses] = await Promise.all([
    getBusinessCategories(),
    getCitiesWithLocalities(),
    getUserBusinesses(user.id),
  ]);

  const [bookingLists, viewCounts] = await Promise.all([
    Promise.all(
      ownedBusinesses.map(async (b) => {
        const rows = await getBusinessBookings(user.id, b.business.id);
        return rows.map((r) => ({ ...r, businessName: b.business.name }));
      })
    ),
    getViewCountsForTargets(
      "business",
      ownedBusinesses.map((b) => b.business.id)
    ),
  ]);

  const allBookings = bookingLists.flat();
  const totalViews = Array.from(viewCounts.values()).reduce((a, b) => a + b, 0);
  const acceptedBookings = allBookings.filter((b) => b.booking.status === "accepted").length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-stone-900">Business Hub</h1>
      <p className="mt-1 mb-6 text-sm text-stone-600">
        Manage your Sikkim hotel, motel, lounge, or homestay profile, room categories, offers, and
        booking requests.
      </p>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-xs font-medium uppercase text-stone-500">Profile Views</p>
          <p className="mt-1 text-2xl font-bold text-stone-900">{totalViews}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium uppercase text-stone-500">Booking Requests</p>
          <p className="mt-1 text-2xl font-bold text-stone-900">{allBookings.length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium uppercase text-stone-500">Accepted Stays</p>
          <p className="mt-1 text-2xl font-bold text-stone-900">{acceptedBookings}</p>
        </Card>
      </div>

      <BusinessHubClient
        categories={categories}
        cities={cities}
        ownedBusinesses={ownedBusinesses}
        bookingRequests={allBookings}
      />
    </div>
  );
}

export default function BusinessHubPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-stone-500">Loading...</div>}>
      <BusinessHubContent />
    </Suspense>
  );
}
