import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { searchProperties } from "@/modules/search/service";
import { getAllAmenities, getCitiesWithLocalities } from "@/modules/locations/service";
import { getActiveAdsForPlacement } from "@/modules/advertising/service";
import { SearchFiltersBar } from "@/components/search-filters-bar";
import { PropertyCard } from "@/components/property-card";
import { AdSlot } from "@/components/ad-slot";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Search Rooms, PGs & Flats",
  description: "Filter verified-review rental rooms by city, locality, rent range, and amenities.",
};

async function SearchResultsContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const getParam = (key: string) => {
    const v = sp[key];
    return Array.isArray(v) ? v[0] : v;
  };

  const page = Math.max(1, Number(getParam("page") ?? 1) || 1);

  const [cities, amenities, result, sponsoredAds] = await Promise.all([
    getCitiesWithLocalities(),
    getAllAmenities(),
    searchProperties({
      q: getParam("q"),
      city: getParam("city"),
      locality: getParam("locality"),
      accommodationType: getParam("type"),
      furnishingStatus: getParam("furnishing"),
      genderPreference: getParam("gender"),
      minRentRupees: getParam("minRent") ? Number(getParam("minRent")) : undefined,
      maxRentRupees: getParam("maxRent") ? Number(getParam("maxRent")) : undefined,
      amenitySlugs: getParam("amenities")?.split(",").filter(Boolean),
      sort: (getParam("sort") as "newest" | "price_asc" | "price_desc") ?? "newest",
      page,
      limit: 12,
    }),
    getActiveAdsForPlacement("search_sponsored"),
  ]);

  const buildPageHref = (targetPage: number) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) {
      const val = Array.isArray(v) ? v[0] : v;
      if (val && k !== "page") params.set(k, val);
    }
    params.set("page", String(targetPage));
    return `/search?${params.toString()}`;
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-stone-900">Discover Rooms &amp; PGs</h1>
        <p className="mt-1 text-sm text-stone-600">
          Showing {result.total} approved {result.total === 1 ? "listing" : "listings"}
        </p>
      </div>

      <SearchFiltersBar cities={cities} amenities={amenities} />

      {sponsoredAds.length > 0 && (
        <div className="mt-4">
          <AdSlot
            ads={sponsoredAds.map((a) => ({
              campaignId: a.campaign.id,
              headline: a.creative.headline,
              body: a.creative.body,
              imageUrl: a.creative.imageUrl,
              destinationUrl: a.creative.destinationUrl,
            }))}
          />
        </div>
      )}

      {result.items.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-stone-300 bg-white p-12 text-center">
          <h2 className="text-lg font-semibold text-stone-900">No rooms match your filters</h2>
          <p className="mt-2 text-sm text-stone-600">
            Try widening your budget range, clearing a locality filter, or searching another city.
          </p>
          <Link href="/search" className="mt-5 inline-block">
            <Button variant="outline">Clear all filters</Button>
          </Link>
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {result.items.map((item) => (
              <PropertyCard key={item.id} {...item} />
            ))}
          </div>

          {result.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-3">
              {page > 1 && (
                <Link href={buildPageHref(page - 1)}>
                  <Button variant="outline" size="sm">
                    Previous
                  </Button>
                </Link>
              )}
              <span className="text-sm text-stone-600">
                Page {result.page} of {result.totalPages}
              </span>
              {page < result.totalPages && (
                <Link href={buildPageHref(page + 1)}>
                  <Button variant="outline" size="sm">
                    Next
                  </Button>
                </Link>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function SearchPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-center text-stone-500">
          Searching rooms...
        </div>
      }
    >
      <SearchResultsContent searchParams={props.searchParams} />
    </Suspense>
  );
}
