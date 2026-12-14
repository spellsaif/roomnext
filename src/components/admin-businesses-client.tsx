"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { HStack } from "@astryxdesign/core/HStack";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { STATUS_LABELS } from "@/lib/utils";

interface BizRow {
  business: {
    id: string;
    name: string;
    slug: string;
    description: string;
    status: string;
  };
  categoryName: string;
  ownerName: string;
  ownerEmail: string;
  cityName: string;
}

export function AdminBusinessesClient({ items }: { items: BizRow[] }) {
  const router = useRouter();
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function decide(
    businessId: string,
    decision: "approve" | "reject" | "request_changes"
  ) {
    setErr(null);
    setBusyId(businessId);
    try {
      const res = await fetch("/api/admin/businesses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessId,
          decision,
          publicReason: reasons[businessId] || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) setErr(data.error || "Failed");
      else router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <VStack gap={4}>
      {err && <Text size="sm" className="text-red-700">{err}</Text>}
      {items.length === 0 ? (
        <Card className="p-12 text-center">
          <Text color="secondary">No businesses in this queue.</Text>
        </Card>
      ) : (
        items.map(({ business, categoryName, ownerName, ownerEmail, cityName }) => (
          <Card key={business.id} className="p-5">
            <VStack gap={3}>
              <HStack gap={2} vAlign="center">
                <Badge>{categoryName}</Badge>
                <Badge variant={business.status === "approved" ? "success" : "warning"}>
                  {STATUS_LABELS[business.status] ?? business.status}
                </Badge>
              </HStack>
              <Link href={`/businesses/${business.slug}`}>
                <Heading level={3}>{business.name}</Heading>
              </Link>
              <Text size="sm" color="secondary">
                {cityName} · Owner: {ownerName} ({ownerEmail})
              </Text>
              <Text size="sm">{business.description}</Text>

              <div className="flex flex-col gap-2 border-t border-stone-100 pt-3 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <TextInput
                    label="Feedback"
                    isLabelHidden
                    value={reasons[business.id] ?? ""}
                    onChange={(v) => setReasons((p) => ({ ...p, [business.id]: v }))}
                    placeholder="Reason if rejecting or requesting changes..."
                  />
                </div>
                <HStack gap={2}>
                  <Button
                    size="sm"
                    isLoading={busyId === business.id}
                    onClick={() => decide(business.id, "approve")}
                  >
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    isLoading={busyId === business.id}
                    onClick={() => decide(business.id, "request_changes")}
                  >
                    Request Changes
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    isLoading={busyId === business.id}
                    onClick={() => decide(business.id, "reject")}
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
