import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getServerSession } from "@/modules/auth/session";
import { getOwnerEnquiries } from "@/modules/enquiries/service";
import { OwnerEnquiryCard } from "@/components/owner-enquiry-card";
import { Card } from "@/components/ui/card";

async function OwnerEnquiriesContent() {
  const user = await getServerSession();
  if (!user) redirect("/auth/sign-in");

  const rows = await getOwnerEnquiries(user.id);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/dashboard/owner"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Owner Dashboard
      </Link>

      <h1 className="mt-4 text-2xl font-bold text-stone-900">Incoming Enquiries</h1>
      <p className="mt-1 mb-6 text-sm text-stone-600">
        Respond to interested room seekers and track visit schedules.
      </p>

      {rows.length === 0 ? (
        <Card className="p-12 text-center text-stone-600">
          No enquiries received yet.
        </Card>
      ) : (
        <div className="space-y-4">
          {rows.map((r) => (
            <OwnerEnquiryCard
              key={r.enquiry.id}
              enquiry={r.enquiry}
              propertyTitle={r.propertyTitle}
              customerName={r.customerName}
              customerEmail={r.customerEmail}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function OwnerEnquiriesPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-stone-500">Loading...</div>}>
      <OwnerEnquiriesContent />
    </Suspense>
  );
}
