import { Card } from "@/components/ui/card";

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <h1 className="text-3xl font-bold text-stone-900">Terms of Service</h1>
      <Card className="p-6 space-y-4 text-sm text-stone-700 leading-relaxed">
        <p>
          RoomNext connects room seekers, property owners, hospitality businesses, and local
          advertisers in Sikkim.
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li>Owners and businesses must publish accurate pricing, deposits, house rules, and photos.</li>
          <li>Fake, misleading, duplicate, or discriminatory listings may be rejected or suspended by moderators.</li>
          <li>An enquiry or booking request is not a confirmed lease or paid reservation until agreed between the parties.</li>
          <li>Advertisers must ensure campaign creatives are lawful and accurately represent their business.</li>
        </ul>
      </Card>
    </div>
  );
}
