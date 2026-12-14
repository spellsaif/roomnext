import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "@/modules/auth/session";
import { getUserFavourites } from "@/modules/properties/service";
import { ACCOMMODATION_LABELS, formatINR, FURNISHING_LABELS, GENDER_LABELS } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

async function CompareContent() {
  const user = await getServerSession();
  if (!user) redirect("/auth/sign-in");

  const saved = await getUserFavourites(user.id);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Compare Saved Rooms</h1>
          <p className="mt-1 text-sm text-stone-600">
            Side-by-side comparison of rent, deposit, furnishing, and location for your saved rooms.
          </p>
        </div>
        <Link href="/search">
          <Button variant="outline">Browse Rooms</Button>
        </Link>
      </div>

      {saved.length === 0 ? (
        <Card className="mt-8 p-12 text-center">
          <p className="text-stone-600">Save at least one room to compare details side-by-side.</p>
          <Link href="/search" className="mt-4 inline-block">
            <Button>Find Rooms</Button>
          </Link>
        </Card>
      ) : (
        <Card className="mt-6 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase text-stone-500">
              <tr>
                <th className="px-4 py-3">Listing</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Rent</th>
                <th className="px-4 py-3">Deposit</th>
                <th className="px-4 py-3">Furnishing</th>
                <th className="px-4 py-3">Preference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {saved.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3 font-medium">
                    <Link href={`/rooms/${item.slug}`} className="text-stone-900 hover:underline">
                      {item.title}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-stone-600">
                    {item.localityName ? `${item.localityName}, ` : ""}
                    {item.cityName}
                  </td>
                  <td className="px-4 py-3">
                    {ACCOMMODATION_LABELS[item.accommodationType] ?? item.accommodationType}
                  </td>
                  <td className="px-4 py-3 font-semibold">{formatINR(item.rentPaise)}/mo</td>
                  <td className="px-4 py-3">
                    {item.depositPaise > 0 ? formatINR(item.depositPaise) : "None"}
                  </td>
                  <td className="px-4 py-3">
                    {FURNISHING_LABELS[item.furnishingStatus] ?? item.furnishingStatus}
                  </td>
                  <td className="px-4 py-3">
                    {GENDER_LABELS[item.genderPreference] ?? item.genderPreference}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}

export default function ComparePage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-stone-500">Loading...</div>}>
      <CompareContent />
    </Suspense>
  );
}
