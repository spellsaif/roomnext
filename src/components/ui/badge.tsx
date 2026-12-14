"use client";

import * as React from "react";
import { Badge as AstryxBadge } from "@astryxdesign/core/Badge";

export interface BadgeProps {
  variant?: "default" | "primary" | "success" | "warning" | "danger" | "featured";
  className?: string;
  children: React.ReactNode;
}

export function Badge({ variant = "default", className, children }: BadgeProps) {
  const mappedVariant =
    variant === "default"
      ? "neutral"
      : variant === "primary"
        ? "neutral"
        : variant === "danger"
          ? "error"
          : variant === "featured"
            ? "info"
            : variant;

  return (
    <span className={className}>
      <AstryxBadge variant={mappedVariant} label={children} />
    </span>
  );
}
