import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getServerSession } from "@/modules/auth/session";
import { getAllAmenities, getCitiesWithLocalities } from "@/modules/locations/service";
import { ListingForm } from "@/components/listing-form";

async function NewListingContent() {
  const user = await getServerSession();
  if (!user) redirect("/auth/sign-in");

  const [cities, amenities] = await Promise.all([
    getCitiesWithLocalities(),
    getAllAmenities(),
  ]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-stone-900">Post a Room Listing</h1>
        <p className="mt-1 text-sm text-stone-600">
          Add accurate details, rent, deposit, and photos. Listings are reviewed before going live.
        </p>
      </div>
      <ListingForm cities={cities} amenities={amenities} />
    </div>
  );
}

export default function NewListingPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-stone-500">Loading...</div>}>
      <NewListingContent />
    </Suspense>
  );
}
