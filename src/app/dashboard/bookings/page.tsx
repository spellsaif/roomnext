import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "@/modules/auth/session";
import { getCustomerBookings } from "@/modules/bookings/service";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

async function CustomerBookingsContent() {
  const user = await getServerSession();
  if (!user) redirect("/auth/sign-in");

  const rows = await getCustomerBookings(user.id);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">My Booking Requests</h1>
          <p className="mt-1 text-sm text-stone-600">
            Track availability and stay requests sent to Sikkim hotels, motels, and lounges.
          </p>
        </div>
        <Link href="/businesses">
          <Button variant="outline">Browse Stays &amp; Lounges</Button>
        </Link>
      </div>

      {rows.length === 0 ? (
        <Card className="mt-8 p-12 text-center">
          <p className="text-stone-600">You haven&apos;t submitted any booking requests yet.</p>
          <Link href="/businesses" className="mt-4 inline-block">
            <Button>Explore Businesses</Button>
          </Link>
        </Card>
      ) : (
        <div className="mt-6 space-y-4">
          {rows.map(({ booking, businessName, businessSlug, roomTypeName }) => (
            <Card key={booking.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Link
                    href={`/businesses/${businessSlug}`}
                    className="text-base font-semibold text-stone-900 hover:underline"
                  >
                    {businessName} {roomTypeName ? `— ${roomTypeName}` : ""}
                  </Link>
                  <p className="text-xs text-stone-500">
                    {new Date(booking.checkInDate).toLocaleDateString("en-IN")} →{" "}
                    {new Date(booking.checkOutDate).toLocaleDateString("en-IN")} · {booking.guests}{" "}
                    guests
                  </p>
                </div>
                <Badge
                  variant={
                    booking.status === "accepted"
                      ? "success"
                      : booking.status === "declined"
                        ? "danger"
                        : "warning"
                  }
                >
                  {booking.status.replace("_", " ")}
                </Badge>
              </div>
              {booking.businessResponseNote && (
                <p className="mt-3 rounded-lg bg-stone-50 p-3 text-sm text-stone-700">
                  <strong>Business response:</strong> {booking.businessResponseNote}
                </p>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function CustomerBookingsPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-stone-500">Loading...</div>}>
      <CustomerBookingsContent />
    </Suspense>
  );
}
