import { Card } from "@/components/ui/card";

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <h1 className="text-3xl font-bold text-stone-900">Privacy Policy</h1>
      <Card className="p-6 space-y-4 text-sm text-stone-700 leading-relaxed">
        <p>
          RoomNext collects only the account, listing, enquiry, and booking information needed to
          operate the Sikkim room and hospitality discovery marketplace.
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li>Private contact details (email and phone) are not displayed publicly on room listings.</li>
          <li>When you submit an enquiry or booking request, your name, email, and any phone number you provide are shared with that specific owner or business.</li>
          <li>Local advertisement impression and click tracking never exposes personal user data to advertisers.</li>
          <li>You can update your profile details anytime in Profile &amp; Settings or request account assistance via the Support Center.</li>
        </ul>
      </Card>
    </div>
  );
}
