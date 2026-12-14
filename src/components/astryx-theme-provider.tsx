"use client";

import type { ReactNode } from "react";
import { Theme } from "@astryxdesign/core/theme";
import "@/astryx-themes";
import { sikkimPineTheme } from "@/themes/sikkim-pine";
import "@/themes/sikkim-pine.css";

export function AstryxThemeProvider({ children }: { children: ReactNode }) {
  return (
    <Theme theme={sikkimPineTheme} mode="light">
      {children}
    </Theme>
  );
}
