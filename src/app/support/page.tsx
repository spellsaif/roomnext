import { Suspense } from "react";
import Link from "next/link";
import { getServerSession } from "@/modules/auth/session";
import { getUserSupportTickets } from "@/modules/support/service";
import { SupportClient } from "@/components/support-client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

async function SupportContent() {
  const user = await getServerSession();

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <Card className="p-8 text-center">
          <h1 className="text-2xl font-bold text-stone-900">RoomNext Support Center</h1>
          <p className="mt-2 text-sm text-stone-600">
            Sign in to open a support ticket or track existing cases with our Sikkim support team.
          </p>
          <Link href="/auth/sign-in" className="mt-5 inline-block">
            <Button>Sign in</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const tickets = await getUserSupportTickets(user.id);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-stone-900">Support Center</h1>
      <p className="mt-1 mb-6 text-sm text-stone-600">
        Need help with a room listing, business profile, or safety issue? Reach our team here.
      </p>
      <SupportClient initialTickets={tickets} />
    </div>
  );
}

export default function SupportPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-stone-500">Loading...</div>}>
      <SupportContent />
    </Suspense>
  );
}
