import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "@/modules/auth/session";
import { getAllAmenities, getCitiesWithLocalities } from "@/modules/locations/service";
import { getPropertyDetail } from "@/modules/properties/service";
import { ListingForm } from "@/components/listing-form";

async function EditListingContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getServerSession();
  if (!user) redirect("/auth/sign-in");

  const [property, cities, amenities] = await Promise.all([
    getPropertyDetail(id, user.id),
    getCitiesWithLocalities(),
    getAllAmenities(),
  ]);

  if (!property || property.ownerId !== user.id) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-stone-900">Edit Listing</h1>
        <p className="mt-1 text-sm text-stone-600">
          Update your listing details or photos.
        </p>
      </div>
      <ListingForm
        cities={cities}
        amenities={amenities}
        initialData={{
          id: property.id,
          title: property.title,
          description: property.description,
          accommodationType: property.accommodationType,
          furnishingStatus: property.furnishingStatus,
          genderPreference: property.genderPreference,
          occupancy: property.occupancy,
          rentRupees: Math.round(property.rentPaise / 100),
          depositRupees: Math.round(property.depositPaise / 100),
          otherChargesRupees: Math.round(property.otherChargesPaise / 100),
          billingPeriod: property.billingPeriod,
          houseRules: property.houseRules ?? "",
          contactPreference: property.contactPreference,
          cityId: property.location.cityId,
          localityId: property.location.localityId ?? "",
          addressLine1: property.location.addressLine1 ?? "",
          addressLine2: property.location.addressLine2 ?? "",
          landmark: property.location.landmark ?? "",
          postalCode: property.location.postalCode ?? "",
          showApproximateOnly: property.location.showApproximateOnly,
          amenityIds: property.amenities.map((a) => a.id),
          images: property.images.map((img) => ({
            url: img.url,
            fileKey: img.fileKey,
            caption: img.caption,
            isPrimary: img.isPrimary,
            displayOrder: img.displayOrder,
          })),
        }}
      />
    </div>
  );
}

export default function EditListingPage(props: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="p-12 text-center text-stone-500">Loading...</div>}>
      <EditListingContent params={props.params} />
    </Suspense>
  );
}
