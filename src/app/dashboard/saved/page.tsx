import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "@/modules/auth/session";
import { getUserFavourites } from "@/modules/properties/service";
import { PropertyCard } from "@/components/property-card";
import { Button } from "@/components/ui/button";

async function SavedRoomsContent() {
  const user = await getServerSession();
  if (!user) redirect("/auth/sign-in");

  const items = await getUserFavourites(user.id);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Saved Rooms</h1>
          <p className="mt-1 text-sm text-stone-600">
            Rooms and PGs you have bookmarked for comparison.
          </p>
        </div>
        <Link href="/search">
          <Button variant="outline">Browse more</Button>
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-stone-300 bg-white p-12 text-center">
          <p className="text-stone-600">You haven&apos;t saved any rooms yet.</p>
          <Link href="/search" className="mt-4 inline-block">
            <Button>Find Rooms</Button>
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <PropertyCard key={item.id} {...item} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function SavedRoomsPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-stone-500">Loading...</div>}>
      <SavedRoomsContent />
    </Suspense>
  );
}
