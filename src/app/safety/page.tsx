import { ShieldCheck } from "lucide-react";
import { Card } from "@/components/ui/card";

export default function SafetyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex items-center gap-3">
        <ShieldCheck className="h-7 w-7 text-stone-800" />
        <h1 className="text-3xl font-bold text-stone-900">Renting Safely in Sikkim</h1>
      </div>

      <Card className="p-6 space-y-4 text-sm text-stone-700 leading-relaxed">
        <p>
          RoomNext moderates listings before they go live, but we do not act as a broker or
          guarantee every owner-submitted detail. Follow these safety practices before paying any
          advance or security deposit:
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li>Always visit the room, PG, or flat in person during daylight hours.</li>
          <li>Verify the owner or manager&apos;s identity and property authorization before paying.</li>
          <li>Never transfer booking tokens or deposits based solely on photos or chat messages.</li>
          <li>Get rent, deposit, notice period, and house rules documented in a written agreement.</li>
          <li>Use the <strong>Report</strong> button on any listing that asks for suspicious advance payments.</li>
        </ul>
      </Card>
    </div>
  );
}
