import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "@/modules/auth/session";
import { getCustomerEnquiries } from "@/modules/enquiries/service";
import { formatINR } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EnquiryThread } from "@/components/enquiry-thread";

async function CustomerEnquiriesContent() {
  const user = await getServerSession();
  if (!user) redirect("/auth/sign-in");

  const rows = await getCustomerEnquiries(user.id);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">My Enquiries</h1>
          <p className="mt-1 text-sm text-stone-600">
            Track enquiries you&apos;ve sent to room owners.
          </p>
        </div>
        <Link href="/search">
          <Button variant="outline">Find more rooms</Button>
        </Link>
      </div>

      {rows.length === 0 ? (
        <Card className="mt-8 p-12 text-center">
          <p className="text-stone-600">You haven&apos;t sent any enquiries yet.</p>
          <Link href="/search" className="mt-4 inline-block">
            <Button>Search Rooms</Button>
          </Link>
        </Card>
      ) : (
        <div className="mt-6 space-y-4">
          {rows.map(({ enquiry, propertyTitle, propertySlug, rentPaise, cityName, localityName }) => (
            <Card key={enquiry.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Link
                    href={`/rooms/${propertySlug}`}
                    className="text-base font-semibold text-stone-900 hover:text-orange-600"
                  >
                    {propertyTitle}
                  </Link>
                  <p className="text-xs text-stone-500">
                    {localityName ? `${localityName}, ` : ""}
                    {cityName} · {formatINR(rentPaise)}/mo
                  </p>
                </div>
                <Badge
                  variant={
                    enquiry.status === "scheduled_visit"
                      ? "success"
                      : enquiry.status === "contacted"
                        ? "primary"
                        : "default"
                  }
                >
                  {enquiry.status.replace("_", " ")}
                </Badge>
              </div>
              <p className="mt-3 rounded-lg bg-stone-50 p-3 text-sm text-stone-700">
                {enquiry.message}
              </p>
              <p className="mt-2 text-xs text-stone-400">
                Sent on {new Date(enquiry.createdAt).toLocaleString("en-IN")}
              </p>
              <div className="mt-2 border-t border-stone-100 pt-2">
                <EnquiryThread enquiryId={enquiry.id} />
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function CustomerEnquiriesPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-stone-500">Loading...</div>}>
      <CustomerEnquiriesContent />
    </Suspense>
  );
}
