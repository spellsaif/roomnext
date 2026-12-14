import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  MapPin,
  ShieldAlert,
  Sparkles,
  Users,
} from "lucide-react";
import { getServerSession } from "@/modules/auth/session";
import { getPropertyDetail } from "@/modules/properties/service";
import {
  ACCOMMODATION_LABELS,
  formatINR,
  FURNISHING_LABELS,
  GENDER_LABELS,
  STATUS_LABELS,
} from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { RoomActions } from "@/components/room-actions";
import { PhotoGallery } from "@/components/photo-gallery";
import { ShareListingButton } from "@/components/share-listing-button";
import { RecordRecentlyViewed } from "@/components/recently-viewed";
import { ViewTracker } from "@/components/view-tracker";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const property = await getPropertyDetail(id);
  if (!property) {
    return { title: "Room Not Found" };
  }
  return {
    title: `${property.title} — ${formatINR(property.rentPaise)}/mo`,
    description: property.description.slice(0, 155),
  };
}

async function RoomDetailContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession();
  const property = await getPropertyDetail(id, session?.id);

  if (!property) {
    notFound();
  }

  const isOwner = session?.id === property.ownerId;
  const primaryImage =
    property.images.find((i) => i.isPrimary) ?? property.images[0] ?? null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <ViewTracker targetType="property" targetId={property.id} />
      <RecordRecentlyViewed
        room={{
          id: property.id,
          slug: property.slug,
          title: property.title,
          rentPaise: property.rentPaise,
          cityName: property.location.cityName,
          localityName: property.location.localityName,
          imageUrl: primaryImage?.url ?? null,
        }}
      />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/search"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to search
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <ShareListingButton title={property.title} />
          <Badge variant={property.status === "approved" ? "success" : "warning"}>
            {STATUS_LABELS[property.status] ?? property.status}
          </Badge>
          {property.isFeatured && (
            <Badge variant="featured">
              <Sparkles className="h-3 w-3" />
              Promoted Listing
            </Badge>
          )}
        </div>
      </div>

      {/* Interactive Gallery + Lightbox */}
      <PhotoGallery images={property.images} title={property.title} />

      {/* Main Content + Sidebar */}
      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="primary">
                {ACCOMMODATION_LABELS[property.accommodationType] ?? property.accommodationType}
              </Badge>
              <Badge>{FURNISHING_LABELS[property.furnishingStatus] ?? property.furnishingStatus}</Badge>
              <Badge>
                <Users className="h-3 w-3" />
                {GENDER_LABELS[property.genderPreference] ?? property.genderPreference}
              </Badge>
            </div>

            <h1 className="mt-3 text-2xl font-bold text-stone-900 sm:text-3xl">
              {property.title}
            </h1>

            <p className="mt-2 flex items-center gap-1.5 text-sm text-stone-600">
              <MapPin className="h-4 w-4 shrink-0 text-stone-600" />
              <span>
                {property.location.localityName ? `${property.location.localityName}, ` : ""}
                {property.location.cityName}, {property.location.stateName}
                {property.location.landmark ? ` · ${property.location.landmark}` : ""}
              </span>
            </p>

            {property.location.addressLine1 ? (
              <p className="mt-1 text-xs text-stone-500">
                Full address: {property.location.addressLine1}
                {property.location.addressLine2 ? `, ${property.location.addressLine2}` : ""}
              </p>
            ) : (
              <p className="mt-1 text-xs text-stone-500">
                Approximate location shown. Exact street address is shared by the owner upon
                enquiry.
              </p>
            )}
          </div>

          {/* Pricing Breakdown */}
          <div className="grid gap-4 rounded-xl border border-stone-200 bg-white p-5 sm:grid-cols-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-stone-500">
                Monthly Rent
              </p>
              <p className="mt-1 text-2xl font-bold text-stone-900">
                {formatINR(property.rentPaise)}
              </p>
              <p className="text-xs text-stone-500">per {property.billingPeriod}</p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-stone-500">
                Security Deposit
              </p>
              <p className="mt-1 text-xl font-semibold text-stone-900">
                {property.depositPaise > 0 ? formatINR(property.depositPaise) : "No deposit"}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-stone-500">
                Other Charges
              </p>
              <p className="mt-1 text-xl font-semibold text-stone-900">
                {property.otherChargesPaise > 0
                  ? formatINR(property.otherChargesPaise)
                  : "None disclosed"}
              </p>
            </div>
          </div>

          {/* Description */}
          <div className="rounded-xl border border-stone-200 bg-white p-5">
            <h2 className="text-lg font-semibold text-stone-900">About this space</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-stone-700">
              {property.description}
            </p>
            <div className="mt-4 flex flex-wrap gap-4 border-t border-stone-100 pt-4 text-xs text-stone-500">
              <span>Occupancy: {property.occupancy} {property.occupancy === 1 ? "person" : "people"}</span>
              <span>Listed by: {property.ownerName}</span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                Updated {new Date(property.lastUpdatedAt).toLocaleDateString("en-IN")}
              </span>
            </div>
          </div>

          {/* Amenities */}
          {property.amenities.length > 0 && (
            <div className="rounded-xl border border-stone-200 bg-white p-5">
              <h2 className="text-lg font-semibold text-stone-900">Amenities &amp; Facilities</h2>
              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {property.amenities.map((am) => (
                  <div
                    key={am.id}
                    className="flex items-center gap-2 rounded-lg bg-stone-50 px-3 py-2 text-sm text-stone-800"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{am.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* House Rules */}
          {property.houseRules && (
            <div className="rounded-xl border border-stone-200 bg-white p-5">
              <h2 className="text-lg font-semibold text-stone-900">House Rules</h2>
              <p className="mt-2 whitespace-pre-line text-sm text-stone-700">
                {property.houseRules}
              </p>
            </div>
          )}

          {/* Safety Reminder */}
          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <p>
              <strong>Stay safe:</strong> Inspect the room in person and confirm the owner&apos;s
              identity before transferring any booking token or security deposit.
            </p>
          </div>
        </div>

        {/* Sticky Sidebar */}
        <div className="lg:col-span-4">
          <div className="sticky top-24">
            <RoomActions
              propertyId={property.id}
              initialSaved={property.isFavourited}
              isAuthenticated={Boolean(session)}
              isOwner={isOwner}
              propertyStatus={property.status}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RoomDetailPage(props: { params: Promise<{ id: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-16 text-center text-stone-500">
          Loading room details...
        </div>
      }
    >
      <RoomDetailContent params={props.params} />
    </Suspense>
  );
}
