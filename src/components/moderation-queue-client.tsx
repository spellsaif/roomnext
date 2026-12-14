"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { HStack } from "@astryxdesign/core/HStack";
import { ACCOMMODATION_LABELS, formatINR, STATUS_LABELS } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface QueueItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  accommodationType: string;
  rentPaise: number;
  status: string;
  ownerName: string;
  ownerEmail: string;
  cityName: string;
  localityName: string | null;
  addressLine1: string;
  images: { id: string; url: string }[];
}

export function ModerationQueueClient({ items }: { items: QueueItem[] }) {
  const router = useRouter();
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function decide(
    propertyId: string,
    decision: "approve" | "reject" | "request_changes"
  ) {
    setError(null);
    setBusyId(propertyId);
    try {
      const res = await fetch("/api/admin/moderation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId,
          decision,
          publicReason: reasons[propertyId] || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Moderation action failed");
      } else {
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <VStack gap={4}>
      {error && (
        <Text size="sm" className="rounded-lg bg-red-50 p-3 font-medium text-red-700">
          {error}
        </Text>
      )}

      {items.length === 0 ? (
        <Card className="p-12 text-center">
          <Text color="secondary">No listings in this queue.</Text>
        </Card>
      ) : (
        items.map((item) => (
          <Card key={item.id} className="p-5">
            <VStack gap={4}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <VStack gap={1}>
                  <HStack gap={2} vAlign="center" wrap="wrap">
                    <Badge variant={item.status === "approved" ? "success" : "warning"}>
                      {STATUS_LABELS[item.status] ?? item.status}
                    </Badge>
                    <Text size="xsm" color="secondary">
                      {ACCOMMODATION_LABELS[item.accommodationType] ?? item.accommodationType}
                    </Text>
                  </HStack>
                  <Link
                    href={`/rooms/${item.slug}`}
                    className="block text-lg font-semibold text-stone-900 hover:text-stone-600"
                  >
                    <Heading level={3}>{item.title}</Heading>
                  </Link>
                  <Text size="sm" color="secondary">
                    {item.addressLine1} · {item.localityName ? `${item.localityName}, ` : ""}
                    {item.cityName} · <strong>{formatINR(item.rentPaise)}/mo</strong>
                  </Text>
                  <Text size="xsm" color="secondary">
                    Owner: {item.ownerName} ({item.ownerEmail})
                  </Text>
                </VStack>

                {item.images.length > 0 && (
                  <HStack gap={2}>
                    {item.images.slice(0, 3).map((img) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={img.id}
                        src={img.url}
                        alt=""
                        className="h-16 w-24 rounded-lg border border-stone-200 object-cover"
                      />
                    ))}
                  </HStack>
                )}
              </div>

              <Text size="sm" className="rounded-lg bg-stone-50 p-3 text-stone-700" maxLines={3}>
                {item.description}
              </Text>

              <div className="flex flex-col gap-3 border-t border-stone-100 pt-3 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <TextInput
                    label="Moderator feedback"
                    isLabelHidden
                    value={reasons[item.id] ?? ""}
                    onChange={(val) =>
                      setReasons((prev) => ({ ...prev, [item.id]: val }))
                    }
                    placeholder="Reason / feedback for owner (required for reject or changes)..."
                  />
                </div>
                <HStack gap={2} wrap="wrap">
                  <Button
                    size="sm"
                    isLoading={busyId === item.id}
                    onClick={() => decide(item.id, "approve")}
                  >
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    isLoading={busyId === item.id}
                    onClick={() => decide(item.id, "request_changes")}
                  >
                    Request Changes
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    isLoading={busyId === item.id}
                    onClick={() => decide(item.id, "reject")}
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
