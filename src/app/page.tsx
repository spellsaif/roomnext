import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BedDouble,
  Building2,
  Coffee,
  Compass,
  Hotel,
  KeyRound,
  MapPin,
  Mountain,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { searchProperties } from "@/modules/search/service";
import { getCitiesWithLocalities } from "@/modules/locations/service";
import { searchBusinesses } from "@/modules/businesses/service";
import { getActiveAdsForPlacement } from "@/modules/advertising/service";
import { PropertyCard } from "@/components/property-card";
import { AdSlot } from "@/components/ad-slot";
import { RecentlyViewedSection } from "@/components/recently-viewed";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const TOWN_REGIONS: Record<string, string> = {
  gangtok: "East Sikkim · Capital",
  namchi: "South Sikkim · Cultural Hub",
  rangpo: "Pakyong · Education & Gateway",
  singtam: "East Sikkim · Transit Town",
  gyalshing: "West Sikkim · Kanchenjunga Views",
  mangan: "North Sikkim · Alpine Valley",
};

const QUICK_CATEGORIES = [
  {
    href: "/search?type=private_room",
    title: "Private Rooms",
    subtitle: "Independent rooms for professionals & students",
    icon: BedDouble,
  },
  {
    href: "/search?type=pg",
    title: "PG & Hostels",
    subtitle: "Furnished stays with meals & Wi-Fi",
    icon: KeyRound,
  },
  {
    href: "/search?type=flat",
    title: "Flats & 1BHKs",
    subtitle: "Full apartments for families & sharing",
    icon: Building2,
  },
  {
    href: "/businesses",
    title: "Hotels & Lounges",
    subtitle: "Mountain stays, motels & local hangouts",
    icon: Coffee,
  },
];

async function HomeDiscoveryContent() {
  await connection();
  const [cities, listingsResult, businessesList, bannerAds] = await Promise.all([
    getCitiesWithLocalities(),
    searchProperties({ limit: 6, sort: "newest" }),
    searchBusinesses({ limit: 3 }),
    getActiveAdsForPlacement("homepage_banner"),
  ]);

  return (
    <>
      {/* Editorial Hero */}
      <section className="relative overflow-hidden bg-[#132A1E] text-white">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(45,106,79,0.65),transparent_60%)]" />
        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-medium text-emerald-50">
              <Mountain className="h-3.5 w-3.5 text-emerald-300" />
              Curated for Sikkim · Gangtok, Namchi, Rangpo &amp; Pelling
            </span>

            <h1 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-5xl sm:leading-[1.12]">
              Find a room, PG, or mountain stay you can trust
            </h1>
            <p className="mt-4 text-base text-stone-200 sm:text-lg">
              Moderated listings with upfront rent, deposit details, and direct enquiries—built
              exclusively for Sikkim.
            </p>

            {/* Search Bar */}
            <form
              action="/search"
              method="GET"
              className="mt-8 grid gap-2 rounded-2xl bg-white p-2.5 text-stone-900 shadow-2xl sm:grid-cols-12"
            >
              <div className="relative sm:col-span-5">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  name="q"
                  placeholder="Search MG Marg, Tadong, SMIT..."
                  className="h-12 w-full rounded-xl bg-stone-50 pl-10 pr-3 text-sm text-stone-900 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4332]/30"
                />
              </div>

              <div className="sm:col-span-3">
                <select
                  name="city"
                  defaultValue=""
                  aria-label="Town"
                  className="h-12 w-full rounded-xl bg-stone-50 px-3 text-sm font-medium text-stone-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4332]/30"
                >
                  <option value="">All Sikkim Towns</option>
                  {cities.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <select
                  name="type"
                  defaultValue=""
                  aria-label="Room Type"
                  className="h-12 w-full rounded-xl bg-stone-50 px-3 text-sm font-medium text-stone-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4332]/30"
                >
                  <option value="">Any Type</option>
                  <option value="private_room">Private Room</option>
                  <option value="shared_room">Shared Room</option>
                  <option value="pg">PG / Hostel</option>
                  <option value="flat">Flat / Apt</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <Button type="submit" className="h-12 w-full rounded-xl">
                  Search
                </Button>
              </div>
            </form>

            {/* Quick Town Links */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-xs">
              <span className="font-medium text-stone-300">Popular towns:</span>
              {cities.map((c) => (
                <Link
                  key={c.id}
                  href={`/search?city=${c.slug}`}
                  className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-3 py-1 font-medium text-white transition hover:bg-white/20"
                >
                  <MapPin className="h-3 w-3 text-emerald-300" />
                  {c.name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Category Quick-Browse Bento */}
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {QUICK_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <Link
                key={cat.href}
                href={cat.href}
                className="group flex items-start gap-3.5 rounded-2xl border border-stone-200 bg-white p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#1B4332]/40 hover:shadow-md"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#1B4332] transition group-hover:bg-[#1B4332] group-hover:text-white">
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <h2 className="text-sm font-semibold text-stone-900">{cat.title}</h2>
                    <ArrowUpRight className="h-3.5 w-3.5 text-stone-400 transition group-hover:text-[#1B4332]" />
                  </div>
                  <p className="mt-1 text-xs text-stone-500">{cat.subtitle}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Sponsored Banner (when active approved campaigns exist) */}
      {bannerAds.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
          <AdSlot
            ads={bannerAds.map((a) => ({
              campaignId: a.campaign.id,
              headline: a.creative.headline,
              body: a.creative.body,
              imageUrl: a.creative.imageUrl,
              destinationUrl: a.creative.destinationUrl,
            }))}
          />
        </section>
      )}

      {/* Explore Sikkim by Town */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
          <Compass className="h-4 w-4" />
          Browse by Region
        </div>
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-stone-900">
          Explore Sikkim Towns
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cities.map((c) => (
            <Link
              key={c.id}
              href={`/search?city=${c.slug}`}
              className="group flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#1B4332]/40 hover:shadow-md"
            >
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#2D6A4F]">
                  {TOWN_REGIONS[c.slug] ?? "Sikkim"}
                </p>
                <h3 className="mt-0.5 text-lg font-semibold text-stone-900 group-hover:text-[#1B4332]">
                  {c.name}
                </h3>
                <p className="mt-1 text-xs text-stone-500">
                  {c.localities.slice(0, 3).map((l) => l.name).join(" · ")}
                </p>
              </div>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-stone-100 text-stone-700 transition group-hover:bg-[#1B4332] group-hover:text-white">
                <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Latest Listings */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
              Verified Rooms &amp; PGs
            </span>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-stone-900">
              Recently updated rooms
            </h2>
          </div>
          <Link
            href="/search"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#1B4332] hover:underline"
          >
            Browse all rooms
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {listingsResult.items.length === 0 ? (
          <div className="mt-6 flex flex-col items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-8 text-center sm:flex-row sm:text-left">
            <div className="flex items-center gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#1B4332]">
                <BedDouble className="h-6 w-6" />
              </span>
              <div>
                <h3 className="text-base font-semibold text-stone-900">
                  Be the first owner to list a room in Sikkim
                </h3>
                <p className="mt-0.5 text-sm text-stone-600">
                  Publish your room, PG, or flat with photos and upfront rent in under 3 minutes.
                </p>
              </div>
            </div>
            <Link href="/dashboard/owner/listings/new">
              <Button>Post a Room</Button>
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {listingsResult.items.map((item) => (
              <PropertyCard key={item.id} {...item} />
            ))}
          </div>
        )}
      </section>

      {/* Hospitality Businesses in Sikkim */}
      <section className="mx-auto max-w-7xl border-t border-stone-200/80 px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
              Hospitality Directory
            </span>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-stone-900">
              Hotels, Motels &amp; Lounges in Sikkim
            </h2>
          </div>
          <Link
            href="/businesses"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#1B4332] hover:underline"
          >
            Explore directory
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {businessesList.length === 0 ? (
          <div className="mt-6 flex flex-col items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-8 text-center sm:flex-row sm:text-left">
            <div className="flex items-center gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-800">
                <Hotel className="h-6 w-6" />
              </span>
              <div>
                <h3 className="text-base font-semibold text-stone-900">
                  Run a hotel, motel, homestay, or lounge in Sikkim?
                </h3>
                <p className="mt-0.5 text-sm text-stone-600">
                  Create your business profile, showcase room categories &amp; offers, and receive
                  booking requests.
                </p>
              </div>
            </div>
            <Link href="/dashboard/business">
              <Button variant="outline">Register Business</Button>
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {businessesList.map((b) => (
              <Link
                key={b.id}
                href={`/businesses/${b.slug}`}
                className="group block overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
              >
                <div className="relative aspect-[4/3] bg-stone-100">
                  {b.coverImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={b.coverImageUrl}
                      alt={b.name}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-stone-400">
                      No photo
                    </div>
                  )}
                  <div className="absolute left-3 top-3">
                    <Badge>{b.categoryName}</Badge>
                  </div>
                </div>
                <div className="p-4">
                  <h3 className="text-base font-semibold text-stone-900 group-hover:text-[#1B4332]">
                    {b.name}
                  </h3>
                  <p className="mt-1 text-sm text-stone-600">
                    {b.localityName ? `${b.localityName}, ` : ""}
                    {b.cityName}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Recently Viewed Rooms */}
      <RecentlyViewedSection />

      {/* Trust & Owner CTA */}
      <section className="border-t border-stone-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="rounded-2xl border border-stone-200 bg-[#FAF8F5] p-6">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#1B4332]">
                <BadgeCheck className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-base font-semibold text-stone-900">
                Moderated before going live
              </h3>
              <p className="mt-1.5 text-sm text-stone-600">
                Every room and hospitality profile is reviewed by moderators before appearing in
                public search results.
              </p>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-[#FAF8F5] p-6">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                <Sparkles className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-base font-semibold text-stone-900">
                Clear rent &amp; deposit breakdown
              </h3>
              <p className="mt-1.5 text-sm text-stone-600">
                Monthly rent, security deposit, extra charges, and house rules are disclosed upfront.
              </p>
            </div>

            <div className="rounded-2xl border border-[#143326] bg-[#1B4332] p-6 shadow-md">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-white">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-base font-semibold text-white">
                Have a spare room or PG?
              </h3>
              <p className="mt-1.5 text-sm text-stone-100">
                Publish your listing in minutes, manage enquiries in one dashboard, and pause
                anytime once rented.
              </p>
              <Link
                href="/dashboard/owner/listings/new"
                className="mt-5 inline-flex items-center justify-center rounded-lg bg-white px-4 py-2 text-sm font-semibold text-stone-900 shadow-xs transition hover:bg-stone-100"
              >
                List your room for free
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-20 text-center text-stone-500">
          Loading rooms...
        </div>
      }
    >
      <HomeDiscoveryContent />
    </Suspense>
  );
}
