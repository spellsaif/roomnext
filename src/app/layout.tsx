import "./globals.css";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { AstryxThemeProvider } from "@/components/astryx-theme-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "RoomNext — Find Rooms, PGs & Flats Across India",
    template: "%s | RoomNext",
  },
  description:
    "Discover moderated rental rooms, PGs, shared accommodations, and flats with transparent rent, deposits, and direct owner enquiries.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-[#FAF8F5] text-stone-900 font-sans">
        <AstryxThemeProvider>
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </AstryxThemeProvider>
      </body>
    </html>
  );
}
