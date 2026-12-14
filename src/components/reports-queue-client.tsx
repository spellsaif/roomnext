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

interface ReportItem {
  report: {
    id: string;
    reason: string;
    details: string | null;
    status: string;
    createdAt: string | Date;
  };
  propertyTitle: string;
  propertySlug: string;
  propertyStatus: string;
  reporterName: string;
  reporterEmail: string;
}

export function ReportsQueueClient({ items }: { items: ReportItem[] }) {
  const router = useRouter();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  async function resolve(
    reportId: string,
    status: "resolved" | "dismissed",
    pauseListing = false
  ) {
    setBusyId(reportId);
    try {
      await fetch("/api/admin/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportId,
          status,
          resolutionNote: notes[reportId] || undefined,
          pauseListing,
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
          <Text color="secondary">No reports in this queue.</Text>
        </Card>
      ) : (
        items.map(
          ({ report, propertyTitle, propertySlug, propertyStatus, reporterName, reporterEmail }) => (
            <Card key={report.id} className="p-5">
              <VStack gap={3}>
                <VStack gap={1}>
                  <HStack gap={2} vAlign="center">
                    <Badge variant={report.status === "open" ? "danger" : "default"}>
                      {report.status}
                    </Badge>
                    <Text size="xsm" color="secondary" weight="medium">
                      Reason: {report.reason}
                    </Text>
                  </HStack>
                  <Link
                    href={`/rooms/${propertySlug}`}
                    className="block text-base font-semibold text-stone-900 hover:text-stone-600"
                  >
                    <Heading level={3}>
                      {propertyTitle} ({propertyStatus})
                    </Heading>
                  </Link>
                  <Text size="xsm" color="secondary">
                    Reported by {reporterName} ({reporterEmail}) on{" "}
                    {new Date(report.createdAt).toLocaleString("en-IN")}
                  </Text>
                </VStack>

                {report.details && (
                  <Text size="sm" className="rounded-lg bg-stone-50 p-3 text-stone-700">
                    {report.details}
                  </Text>
                )}

                {report.status === "open" && (
                  <div className="flex flex-col gap-2 border-t border-stone-100 pt-3 sm:flex-row sm:items-end">
                    <div className="flex-1">
                      <TextInput
                        label="Resolution note"
                        isLabelHidden
                        value={notes[report.id] ?? ""}
                        onChange={(val) =>
                          setNotes((prev) => ({ ...prev, [report.id]: val }))
                        }
                        placeholder="Internal resolution note..."
                      />
                    </div>
                    <HStack gap={2} wrap="wrap">
                      <Button
                        size="sm"
                        variant="destructive"
                        isLoading={busyId === report.id}
                        onClick={() => resolve(report.id, "resolved", true)}
                      >
                        Resolve &amp; Pause Listing
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        isLoading={busyId === report.id}
                        onClick={() => resolve(report.id, "resolved", false)}
                      >
                        Resolve
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        isLoading={busyId === report.id}
                        onClick={() => resolve(report.id, "dismissed", false)}
                      >
                        Dismiss
                      </Button>
                    </HStack>
                  </div>
                )}
              </VStack>
            </Card>
          )
        )
      )}
    </VStack>
  );
}
