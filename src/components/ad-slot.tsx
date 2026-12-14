"use client";

import { useEffect } from "react";
import { ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export interface AdSlotItem {
  campaignId: string;
  headline: string;
  body: string;
  imageUrl: string | null;
  destinationUrl: string;
}

export function AdSlot({ ads }: { ads: AdSlotItem[] }) {
  useEffect(() => {
    for (const ad of ads) {
      fetch("/api/ads/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ campaignId: ad.campaignId, eventType: "impression" }),
      }).catch(() => {});
    }
  }, [ads]);

  if (ads.length === 0) return null;

  function trackClick(campaignId: string) {
    fetch("/api/ads/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ campaignId, eventType: "click" }),
    }).catch(() => {});
  }

  return (
    <div className="space-y-3">
      {ads.map((ad) => (
        <a
          key={ad.campaignId}
          href={ad.destinationUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackClick(ad.campaignId)}
          className="block"
        >
          <Card className="border-stone-300 bg-stone-50/70 p-4 transition hover:border-stone-400">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                {ad.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={ad.imageUrl}
                    alt={ad.headline}
                    className="h-14 w-20 shrink-0 rounded-lg object-cover"
                  />
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="featured">Sponsored</Badge>
                    <h4 className="text-sm font-semibold text-stone-900">{ad.headline}</h4>
                  </div>
                  <p className="mt-1 text-xs text-stone-600">{ad.body}</p>
                </div>
              </div>
              <ExternalLink className="h-4 w-4 shrink-0 text-stone-500" />
            </div>
          </Card>
        </a>
      ))}
    </div>
  );
}
