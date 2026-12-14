"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { HStack } from "@astryxdesign/core/HStack";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface ReviewModItem {
  review: {
    id: string;
    rating: number;
    title: string;
    comment: string;
    status: string;
    createdAt: string | Date;
  };
  businessName: string;
  businessSlug: string;
  authorName: string;
  authorEmail: string;
  reports: {
    report: { id: string; reason: string; status: string };
    reporterName: string;
  }[];
}

export function AdminReviewsClient({ items }: { items: ReviewModItem[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);

  async function toggleReview(reviewId: string, status: "visible" | "hidden") {
    setBusyId(reviewId);
    try {
      await fetch("/api/admin/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewId, status }),
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function resolveReport(reportId: string, reportStatus: "resolved" | "dismissed") {
    setBusyId(reportId);
    try {
      await fetch("/api/admin/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId, reportStatus }),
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
          <Text color="secondary">No customer reviews submitted yet.</Text>
        </Card>
      ) : (
        items.map(({ review, businessName, businessSlug, authorName, authorEmail, reports }) => (
          <Card key={review.id} className="p-5">
            <VStack gap={3}>
              <HStack hAlign="between" vAlign="center" wrap="wrap">
                <HStack gap={2} vAlign="center">
                  <Badge variant={review.status === "visible" ? "success" : "danger"}>
                    {review.status}
                  </Badge>
                  <Text size="xsm" weight="semibold">
                    {review.rating}/5 ★
                  </Text>
                  <Link href={`/businesses/${businessSlug}`} className="text-sm font-medium underline">
                    {businessName}
                  </Link>
                </HStack>
                <Button
                  size="sm"
                  variant={review.status === "visible" ? "destructive" : "outline"}
                  isLoading={busyId === review.id}
                  onClick={() =>
                    toggleReview(review.id, review.status === "visible" ? "hidden" : "visible")
                  }
                >
                  {review.status === "visible" ? "Hide Review" : "Restore Review"}
                </Button>
              </HStack>

              <Heading level={3}>{review.title}</Heading>
              <Text size="sm">{review.comment}</Text>
              <Text size="xsm" color="secondary">
                By {authorName} ({authorEmail}) · {new Date(review.createdAt).toLocaleString("en-IN")}
              </Text>

              {reports.length > 0 && (
                <VStack gap={2} className="rounded-lg bg-red-50/70 p-3">
                  <Text size="xsm" weight="semibold" className="text-red-900">
                    Reports ({reports.length})
                  </Text>
                  {reports.map(({ report, reporterName }) => (
                    <HStack key={report.id} hAlign="between" vAlign="center" wrap="wrap">
                      <Text size="xsm">
                        {report.reason} by {reporterName} ({report.status})
                      </Text>
                      {report.status === "open" && (
                        <HStack gap={2}>
                          <Button
                            size="sm"
                            variant="outline"
                            isLoading={busyId === report.id}
                            onClick={() => resolveReport(report.id, "resolved")}
                          >
                            Resolve
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            isLoading={busyId === report.id}
                            onClick={() => resolveReport(report.id, "dismissed")}
                          >
                            Dismiss
                          </Button>
                        </HStack>
                      )}
                    </HStack>
                  ))}
                </VStack>
              )}
            </VStack>
          </Card>
        ))
      )}
    </VStack>
  );
}
