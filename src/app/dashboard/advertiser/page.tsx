import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getServerSession } from "@/modules/auth/session";
import { getCitiesWithLocalities } from "@/modules/locations/service";
import { getAdvertiserCampaigns } from "@/modules/advertising/service";
import { AdvertiserClient } from "@/components/advertiser-client";

async function AdvertiserContent() {
  const user = await getServerSession();
  if (!user) redirect("/auth/sign-in");

  const [cities, campaigns] = await Promise.all([
    getCitiesWithLocalities(),
    getAdvertiserCampaigns(user.id),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-stone-900">Local Advertising Dashboard</h1>
      <p className="mt-1 mb-6 text-sm text-stone-600">
        Reach room seekers and travelers across Sikkim with clearly labelled sponsored placements.
      </p>
      <AdvertiserClient cities={cities} campaigns={campaigns} />
    </div>
  );
}

export default function AdvertiserPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-stone-500">Loading...</div>}>
      <AdvertiserContent />
    </Suspense>
  );
}
