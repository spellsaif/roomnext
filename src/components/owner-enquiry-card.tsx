"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { HStack } from "@astryxdesign/core/HStack";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EnquiryThread } from "@/components/enquiry-thread";

export function OwnerEnquiryCard({
  enquiry,
  propertyTitle,
  customerName,
  customerEmail,
}: {
  enquiry: {
    id: string;
    message: string;
    contactPhone: string | null;
    moveInDate: string | Date | null;
    status: string;
    ownerNotes: string | null;
    createdAt: string | Date;
  };
  propertyTitle: string;
  customerName: string;
  customerEmail: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(enquiry.status);
  const [notes, setNotes] = useState(enquiry.ownerNotes ?? "");
  const [saving, setSaving] = useState(false);

  async function saveUpdate() {
    setSaving(true);
    try {
      await fetch(`/api/enquiries/${enquiry.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, ownerNotes: notes }),
      });
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="p-5">
      <VStack gap={3}>
        <HStack hAlign="between" vAlign="start" gap={2} wrap="wrap">
          <VStack gap={0.5}>
            <Heading level={3}>{propertyTitle}</Heading>
            <Text size="sm" color="secondary">
              From: <strong>{customerName}</strong> ({customerEmail})
              {enquiry.contactPhone ? ` · ${enquiry.contactPhone}` : ""}
            </Text>
          </VStack>
          <Badge variant={status === "new" ? "primary" : "default"}>
            {status.replace("_", " ")}
          </Badge>
        </HStack>

        <Text size="sm" className="rounded-lg bg-stone-50 p-3 text-stone-800">
          {enquiry.message}
        </Text>

        <Text size="xsm" color="secondary">
          Received {new Date(enquiry.createdAt).toLocaleString("en-IN")}
          {enquiry.moveInDate
            ? ` · Preferred move-in: ${new Date(enquiry.moveInDate).toLocaleDateString("en-IN")}`
            : ""}
        </Text>

        <div className="grid gap-2 border-t border-stone-100 pt-3 sm:grid-cols-12 sm:items-end">
          <div className="sm:col-span-4">
            <Selector
              label="Status"
              isLabelHidden
              value={status}
              onChange={(val) => setStatus(val ?? "new")}
              options={[
                { value: "new", label: "New" },
                { value: "contacted", label: "Contacted" },
                { value: "scheduled_visit", label: "Scheduled Visit" },
                { value: "closed", label: "Closed" },
                { value: "spam", label: "Mark as Spam" },
              ]}
            />
          </div>
          <div className="sm:col-span-6">
            <TextInput
              label="Private owner notes"
              isLabelHidden
              value={notes}
              onChange={(val) => setNotes(val)}
              placeholder="Private owner notes..."
            />
          </div>
          <div className="sm:col-span-2">
            <Button size="sm" onClick={saveUpdate} isLoading={saving} className="w-full">
              {saving ? "Saving..." : "Update"}
            </Button>
          </div>
        </div>

        <div className="border-t border-stone-100 pt-2">
          <EnquiryThread enquiryId={enquiry.id} />
        </div>
      </VStack>
    </Card>
  );
}
