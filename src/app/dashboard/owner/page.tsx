import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Edit, Eye, MessageSquare, PlusCircle } from "lucide-react";
import { getServerSession } from "@/modules/auth/session";
import { getOwnerListings } from "@/modules/properties/service";
import { getOwnerEnquiries } from "@/modules/enquiries/service";
import { getViewCountsForTargets } from "@/modules/analytics/service";
import { ACCOMMODATION_LABELS, formatINR, STATUS_LABELS } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { OwnerListingActions } from "@/components/owner-listing-actions";

async function OwnerDashboardContent() {
  const user = await getServerSession();
  if (!user) redirect("/auth/sign-in");

  const [listings, enquiries] = await Promise.all([
    getOwnerListings(user.id),
    getOwnerEnquiries(user.id),
  ]);

  const viewCounts = await getViewCountsForTargets(
    "property",
    listings.map((l) => l.id)
  );
  const totalViews = Array.from(viewCounts.values()).reduce((a, b) => a + b, 0);
  const conversionRate =
    totalViews > 0 ? Math.round((enquiries.length / totalViews) * 100) : 0;

  const newEnquiryCount = enquiries.filter((e) => e.enquiry.status === "new").length;
  const liveCount = listings.filter((l) => l.status === "approved").length;
  const pendingCount = listings.filter((l) => l.status === "pending_review").length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Owner Dashboard</h1>
          <p className="mt-1 text-sm text-stone-600">
            Manage your room listings, photos, availability, and customer enquiries.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard/owner/enquiries">
            <Button variant="outline">
              <MessageSquare className="h-4 w-4" />
              Enquiries ({enquiries.length})
              {newEnquiryCount > 0 && (
                <span className="ml-1 rounded-full bg-stone-900 px-1.5 py-0.5 text-[10px] text-white">
                  {newEnquiryCount} new
                </span>
              )}
            </Button>
          </Link>
          <Link href="/dashboard/owner/listings/new">
            <Button>
              <PlusCircle className="h-4 w-4" />
              New Listing
            </Button>
          </Link>
        </div>
      </div>

      {/* Owner Performance Summary */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs font-medium uppercase text-stone-500">Live Listings</p>
          <p className="mt-1 text-2xl font-bold text-stone-900">{liveCount}</p>
          <p className="text-xs text-stone-500">{listings.length} total created</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium uppercase text-stone-500">Pending Review</p>
          <p className="mt-1 text-2xl font-bold text-stone-900">{pendingCount}</p>
          <p className="text-xs text-stone-500">Awaiting moderation</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium uppercase text-stone-500">Total Enquiries</p>
          <p className="mt-1 text-2xl font-bold text-stone-900">{enquiries.length}</p>
          <p className="text-xs text-stone-500">{newEnquiryCount} unread / new</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium uppercase text-stone-500">Total Views</p>
          <p className="mt-1 text-2xl font-bold text-stone-900">{totalViews}</p>
          <p className="text-xs text-stone-500">{conversionRate}% view-to-enquiry</p>
        </Card>
      </div>

      {listings.length === 0 ? (
        <Card className="mt-8 p-12 text-center">
          <h2 className="text-lg font-semibold text-stone-900">No listings yet</h2>
          <p className="mt-2 text-sm text-stone-600">
            Create your first room, PG, or flat listing to start receiving enquiries.
          </p>
          <Link href="/dashboard/owner/listings/new" className="mt-5 inline-block">
            <Button>Create Listing</Button>
          </Link>
        </Card>
      ) : (
        <div className="mt-6 space-y-4">
          {listings.map((item) => (
            <Card key={item.id} className="p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex gap-4">
                  <div className="h-20 w-28 shrink-0 overflow-hidden rounded-lg bg-stone-100">
                    {item.primaryImageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.primaryImageUrl}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-stone-400">
                        No photo
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          item.status === "approved"
                            ? "success"
                            : item.status === "rejected"
                              ? "danger"
                              : item.status === "pending_review" ||
                                  item.status === "changes_requested"
                                ? "warning"
                                : "default"
                        }
                      >
                        {STATUS_LABELS[item.status] ?? item.status}
                      </Badge>
                      <span className="text-xs text-stone-500">
                        {ACCOMMODATION_LABELS[item.accommodationType] ?? item.accommodationType} ·{" "}
                        {viewCounts.get(item.id) ?? 0} views
                      </span>
                    </div>

                    <h3 className="mt-1 text-base font-semibold text-stone-900">{item.title}</h3>
                    <p className="text-sm text-stone-600">
                      {item.localityName ? `${item.localityName}, ` : ""}
                      {item.cityName} · <strong>{formatINR(item.rentPaise)}</strong>/
                      {item.billingPeriod}
                    </p>

                    {item.rejectionReason &&
                      ["rejected", "changes_requested"].includes(item.status) && (
                        <p className="mt-2 rounded-md bg-amber-50 px-2.5 py-1 text-xs text-amber-900">
                          <strong>Moderator note:</strong> {item.rejectionReason}
                        </p>
                      )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/rooms/${item.slug}`}>
                    <Button size="sm" variant="ghost">
                      <Eye className="h-4 w-4" />
                      Preview
                    </Button>
                  </Link>
                  <Link href={`/dashboard/owner/listings/${item.id}/edit`}>
                    <Button size="sm" variant="outline">
                      <Edit className="h-4 w-4" />
                      Edit
                    </Button>
                  </Link>
                  <OwnerListingActions propertyId={item.id} status={item.status} />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function OwnerDashboardPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-stone-500">Loading...</div>}>
      <OwnerDashboardContent />
    </Suspense>
  );
}
