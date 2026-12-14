"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function OwnerListingActions({
  propertyId,
  status,
}: {
  propertyId: string;
  status: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function updateStatus(target: "pending_review" | "paused" | "rented" | "reactivate") {
    setBusy(true);
    try {
      await fetch(`/api/properties/${propertyId}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: target }),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      {["draft", "changes_requested", "rejected"].includes(status) && (
        <Button size="sm" disabled={busy} onClick={() => updateStatus("pending_review")}>
          Submit for Review
        </Button>
      )}
      {status === "approved" && (
        <>
          <Button size="sm" variant="outline" disabled={busy} onClick={() => updateStatus("paused")}>
            Pause
          </Button>
          <Button size="sm" variant="outline" disabled={busy} onClick={() => updateStatus("rented")}>
            Mark Rented
          </Button>
        </>
      )}
      {["paused", "rented"].includes(status) && (
        <Button size="sm" variant="outline" disabled={busy} onClick={() => updateStatus("reactivate")}>
          Reactivate
        </Button>
      )}
    </div>
  );
}
