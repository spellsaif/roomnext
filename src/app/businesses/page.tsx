import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, PlusCircle } from "lucide-react";
import { getBusinessCategories, searchBusinesses } from "@/modules/businesses/service";
import { getCitiesWithLocalities } from "@/modules/locations/service";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Hotels, Motels & Lounges in Sikkim",
  description: "Discover hospitality businesses, stays, and lounges across Sikkim.",
};

async function BusinessesContent({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; city?: string; category?: string }>;
}) {
  const sp = await searchParams;
  const [categories, cities, items] = await Promise.all([
    getBusinessCategories(),
    getCitiesWithLocalities(),
    searchBusinesses({ q: sp.q, city: sp.city, category: sp.category }),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">
            Hospitality Directory — Hotels, Motels &amp; Lounges
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Explore moderated stays, lounges, offers, and send booking requests across Sikkim.
          </p>
        </div>
        <Link href="/dashboard/business">
          <Button>
            <PlusCircle className="h-4 w-4" />
            List Your Business
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <form
        action="/businesses"
        method="GET"
        className="mt-6 grid gap-3 rounded-xl border border-stone-200 bg-white p-4 sm:grid-cols-4"
      >
        <input
          type="text"
          name="q"
          defaultValue={sp.q ?? ""}
          placeholder="Search hotel, motel, or lounge..."
          className="h-10 rounded-lg border border-stone-300 px-3 text-sm"
        />
        <select
          name="city"
          defaultValue={sp.city ?? ""}
          className="h-10 rounded-lg border border-stone-300 bg-white px-3 text-sm"
        >
          <option value="">All Sikkim Towns</option>
          {cities.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          name="category"
          defaultValue={sp.category ?? ""}
          className="h-10 rounded-lg border border-stone-300 bg-white px-3 text-sm"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.slug}>
              {cat.name}
            </option>
          ))}
        </select>
        <Button type="submit">Filter</Button>
      </form>

      {items.length === 0 ? (
        <Card className="mt-8 p-12 text-center">
          <h2 className="text-lg font-semibold text-stone-900">No businesses listed yet</h2>
          <p className="mt-2 text-sm text-stone-600">
            Own a hotel, motel, homestay, or lounge in Sikkim? Create your profile to start
            receiving enquiries and booking requests.
          </p>
          <Link href="/dashboard/business" className="mt-5 inline-block">
            <Button>Register Your Business</Button>
          </Link>
        </Card>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((b) => (
            <Link key={b.id} href={`/businesses/${b.slug}`} className="group block">
              <Card className="overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="relative aspect-[16/10] bg-stone-100">
                  {b.coverImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={b.coverImageUrl}
                      alt={b.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-stone-400">
                      No cover photo
                    </div>
                  )}
                  <div className="absolute left-3 top-3">
                    <Badge>{b.categoryName}</Badge>
                  </div>
                </div>
                <div className="p-4">
                  <h3 className="text-base font-semibold text-stone-900 group-hover:text-stone-600">
                    {b.name}
                  </h3>
                  <p className="mt-1 flex items-center gap-1 text-sm text-stone-600">
                    <MapPin className="h-3.5 w-3.5 text-stone-500" />
                    {b.localityName ? `${b.localityName}, ` : ""}
                    {b.cityName}
                  </p>
                  <p className="mt-2 line-clamp-2 text-xs text-stone-500">{b.description}</p>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function BusinessesPage(props: {
  searchParams: Promise<{ q?: string; city?: string; category?: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-12 text-center text-stone-500">Loading...</div>}>
      <BusinessesContent searchParams={props.searchParams} />
    </Suspense>
  );
}
