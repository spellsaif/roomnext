import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, Clock, Globe, MapPin, Phone, Tag } from "lucide-react";
import { getServerSession } from "@/modules/auth/session";
import { getBusinessDetail } from "@/modules/businesses/service";
import { getBusinessReviews } from "@/modules/reviews/service";
import { formatINR, STATUS_LABELS } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { BusinessDetailClient } from "@/components/business-detail-client";
import { PhotoGallery } from "@/components/photo-gallery";
import { ShareListingButton } from "@/components/share-listing-button";
import { ViewTracker } from "@/components/view-tracker";

async function BusinessDetailContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession();
  const business = await getBusinessDetail(id, session?.id);

  if (!business) notFound();

  const reviews = await getBusinessReviews(business.id);
  const isOwner = session?.id === business.ownerId;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <ViewTracker targetType="business" targetId={business.id} />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/businesses"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Hospitality Directory
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <ShareListingButton title={business.name} />
          <Badge>{business.category.name}</Badge>
          <Badge variant={business.status === "approved" ? "success" : "warning"}>
            {STATUS_LABELS[business.status] ?? business.status}
          </Badge>
        </div>
      </div>

      {business.images.length > 0 && (
        <div className="mb-8">
          <PhotoGallery
            images={business.images.map((i) => ({ ...i, isPrimary: i.isCover }))}
            title={business.name}
          />
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div>
            <h1 className="text-3xl font-bold text-stone-900">{business.name}</h1>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-stone-600">
              <MapPin className="h-4 w-4 text-stone-500" />
              {business.location.addressLine1},{" "}
              {business.location.localityName ? `${business.location.localityName}, ` : ""}
              {business.location.cityName}, {business.location.stateName}
            </p>
            <div className="mt-3 flex flex-wrap gap-4 text-xs text-stone-600">
              {business.openingHours && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {business.openingHours}
                </span>
              )}
              {business.contactPhone && (
                <span className="inline-flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5" />
                  {business.contactPhone}
                </span>
              )}
              {business.websiteUrl && (
                <a
                  href={business.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 underline"
                >
                  <Globe className="h-3.5 w-3.5" />
                  Website
                </a>
              )}
            </div>
          </div>

          <Card className="p-5">
            <h2 className="text-lg font-semibold text-stone-900">About</h2>
            <p className="mt-2 whitespace-pre-line text-sm text-stone-700">
              {business.description}
            </p>
          </Card>

          {business.roomTypes.length > 0 && (
            <Card className="p-5">
              <h2 className="text-lg font-semibold text-stone-900">Room Categories</h2>
              <div className="mt-3 space-y-3">
                {business.roomTypes.map((rt) => (
                  <div
                    key={rt.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-stone-200 p-3"
                  >
                    <div>
                      <h3 className="text-sm font-semibold text-stone-900">{rt.name}</h3>
                      {rt.description && (
                        <p className="text-xs text-stone-600">{rt.description}</p>
                      )}
                      <p className="text-xs text-stone-500">Max guests: {rt.maxGuests}</p>
                    </div>
                    <p className="text-base font-bold text-stone-900">
                      {formatINR(rt.indicativePricePaise)}
                      <span className="text-xs font-normal text-stone-500">/night</span>
                    </p>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {business.menuOrServices && (
            <Card className="p-5">
              <h2 className="text-lg font-semibold text-stone-900">Menu &amp; Services</h2>
              <p className="mt-2 whitespace-pre-line text-sm text-stone-700">
                {business.menuOrServices}
              </p>
            </Card>
          )}

          {business.offers.length > 0 && (
            <Card className="p-5">
              <h2 className="text-lg font-semibold text-stone-900">Active Offers</h2>
              <div className="mt-3 space-y-2">
                {business.offers.map((o) => (
                  <div key={o.id} className="rounded-lg bg-stone-50 p-3">
                    <div className="flex items-center gap-2">
                      <Tag className="h-4 w-4 text-stone-700" />
                      <strong className="text-sm text-stone-900">{o.title}</strong>
                      {o.promoCode && <Badge>{o.promoCode}</Badge>}
                    </div>
                    <p className="mt-1 text-xs text-stone-600">{o.description}</p>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {business.events.length > 0 && (
            <Card className="p-5">
              <h2 className="text-lg font-semibold text-stone-900">Upcoming Events</h2>
              <div className="mt-3 space-y-2">
                {business.events.map((ev) => (
                  <div key={ev.id} className="rounded-lg bg-stone-50 p-3">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-stone-700" />
                      <strong className="text-sm text-stone-900">{ev.title}</strong>
                      <span className="text-xs text-stone-500">
                        {new Date(ev.eventDate).toLocaleDateString("en-IN")}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-stone-600">{ev.description}</p>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>

        <div className="lg:col-span-4">
          <BusinessDetailClient
            businessId={business.id}
            roomTypes={business.roomTypes}
            isAuthenticated={Boolean(session)}
            isOwner={isOwner}
            businessStatus={business.status}
            reviews={reviews}
          />
        </div>
      </div>
    </div>
  );
}

export default function BusinessDetailPage(props: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="p-12 text-center text-stone-500">Loading...</div>}>
      <BusinessDetailContent params={props.params} />
    </Suspense>
  );
}
