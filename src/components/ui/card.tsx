"use client";

import * as React from "react";
import { Card as AstryxCard } from "@astryxdesign/core/Card";
import { cn } from "@/lib/utils";

export function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <AstryxCard padding={0} elevation="low">
      <div className={cn("w-full", className)}>{children}</div>
    </AstryxCard>
  );
}
