"use client";

import { useEffect } from "react";

export function ViewTracker({
  targetType,
  targetId,
}: {
  targetType: "property" | "business";
  targetId: string;
}) {
  useEffect(() => {
    fetch("/api/analytics/view", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetType, targetId }),
    }).catch(() => {});
  }, [targetType, targetId]);

  return null;
}
