"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";

const LINKS = [
  { href: "/search", label: "Find Rooms" },
  { href: "/businesses", label: "Stays & Lounges" },
  { href: "/dashboard/owner/listings/new", label: "List a Room" },
  { href: "/dashboard/saved", label: "Saved Rooms" },
  { href: "/compare", label: "Compare Saved" },
  { href: "/dashboard/enquiries", label: "My Enquiries" },
  { href: "/dashboard/bookings", label: "My Bookings" },
  { href: "/dashboard/owner", label: "Owner Hub" },
  { href: "/dashboard/business", label: "Business Hub" },
  { href: "/dashboard/advertiser", label: "Local Ads" },
  { href: "/dashboard/profile", label: "Profile & Settings" },
  { href: "/support", label: "Support Center" },
];

export function MobileNavMenu() {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative md:hidden">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Open navigation menu"
        onClick={() => setOpen((v) => !v)}
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </Button>

      {open && (
        <div className="fixed inset-x-0 top-16 z-50 border-b border-stone-200 bg-white p-4 shadow-lg">
          <nav className="grid grid-cols-2 gap-2">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100 hover:text-stone-900"
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </div>
  );
}
