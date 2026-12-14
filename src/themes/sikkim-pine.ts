import { defineTheme } from "@astryxdesign/core/theme";
import { themePalette } from "@astryxdesign/core/palette";
import { stoneTheme } from "@astryxdesign/theme-stone/built";

export const sikkimPineTheme = defineTheme({
  name: "sikkim-pine",
  extends: stoneTheme,
  palette: themePalette({
    accent: "#1b4332",
    neutral: "#57534e",
    vibrancy: 55,
    recipe: "astryx-oklch-v2",
  }),
  tokens: {
    "--color-accent": ["#1b4332", "#2d6a4f"],
    "--color-on-accent": ["#ffffff", "#ffffff"],
  },
});

export default sikkimPineTheme;
