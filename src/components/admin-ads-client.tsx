"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { HStack } from "@astryxdesign/core/HStack";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface AdQueueRow {
  id: string;
  name: string;
  placement: string;
  status: string;
  advertiserName: string;
  advertiserEmail: string;
  cityName: string | null;
  creative: { headline: string; body: string; destinationUrl: string } | null;
}

export function AdminAdsClient({ items }: { items: AdQueueRow[] }) {
  const router = useRouter();
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  async function decide(campaignId: string, decision: "approve" | "reject" | "pause") {
    setBusyId(campaignId);
    try {
      await fetch("/api/admin/ads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignId,
          decision,
          reason: reasons[campaignId] || undefined,
        }),
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <VStack gap={4}>
      {items.length === 0 ? (
        <Card className="p-12 text-center">
          <Text color="secondary">No ad campaigns submitted yet.</Text>
        </Card>
      ) : (
        items.map((c) => (
          <Card key={c.id} className="p-5">
            <VStack gap={3}>
              <HStack gap={2} vAlign="center">
                <Badge variant={c.status === "approved" ? "success" : "warning"}>
                  {c.status}
                </Badge>
                <Text size="xsm" color="secondary">
                  {c.placement.replace("_", " ")} · {c.cityName ?? "All Sikkim"}
                </Text>
              </HStack>
              <Heading level={3}>{c.name}</Heading>
              <Text size="xsm" color="secondary">
                Advertiser: {c.advertiserName} ({c.advertiserEmail})
              </Text>
              {c.creative && (
                <div className="rounded-lg bg-stone-50 p-3 text-sm">
                  <strong>{c.creative.headline}</strong>
                  <p className="text-xs text-stone-600">{c.creative.body}</p>
                  <p className="mt-1 text-xs text-stone-500">URL: {c.creative.destinationUrl}</p>
                </div>
              )}
              <div className="flex flex-col gap-2 border-t border-stone-100 pt-3 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <TextInput
                    label="Reason"
                    isLabelHidden
                    value={reasons[c.id] ?? ""}
                    onChange={(v) => setReasons((p) => ({ ...p, [c.id]: v }))}
                    placeholder="Reason if rejecting..."
                  />
                </div>
                <HStack gap={2}>
                  <Button
                    size="sm"
                    isLoading={busyId === c.id}
                    onClick={() => decide(c.id, "approve")}
                  >
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    isLoading={busyId === c.id}
                    onClick={() => decide(c.id, "pause")}
                  >
                    Pause
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    isLoading={busyId === c.id}
                    onClick={() => decide(c.id, "reject")}
                  >
                    Reject
                  </Button>
                </HStack>
              </div>
            </VStack>
          </Card>
        ))
      )}
    </VStack>
  );
}
