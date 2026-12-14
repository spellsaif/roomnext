import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-stone-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link href="/" className="inline-flex items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo.jpg?v=3"
                alt="RoomNext"
                className="h-11 w-auto object-contain"
              />
            </Link>
            <p className="mt-3 max-w-md text-sm text-stone-600">
              Trusted room, PG, and flat discovery across Sikkim. Connect directly with property
              owners with transparent pricing and moderated listings.
            </p>
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-stone-200 bg-stone-100/80 p-3 text-xs text-stone-700">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-stone-700" />
              <span>
                <strong>Safety tip:</strong> Always visit a room in person and verify ownership
                documents before paying any advance or security deposit.
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-stone-900">Discover</h4>
            <ul className="mt-3 space-y-2 text-sm text-stone-600">
              <li>
                <Link href="/search?city=gangtok" className="hover:text-stone-900 hover:underline">
                  Rooms in Gangtok
                </Link>
              </li>
              <li>
                <Link href="/search?city=namchi" className="hover:text-stone-900 hover:underline">
                  PGs in Namchi
                </Link>
              </li>
              <li>
                <Link href="/search?city=rangpo" className="hover:text-stone-900 hover:underline">
                  Rooms in Rangpo / Majitar
                </Link>
              </li>
              <li>
                <Link href="/search?city=gyalshing" className="hover:text-stone-900 hover:underline">
                  Rooms in Gyalshing / Pelling
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-stone-900">For Owners &amp; Partners</h4>
            <ul className="mt-3 space-y-2 text-sm text-stone-600">
              <li>
                <Link href="/dashboard/owner/listings/new" className="hover:text-stone-900 hover:underline">
                  Post a Room Listing
                </Link>
              </li>
              <li>
                <Link href="/dashboard/business" className="hover:text-stone-900 hover:underline">
                  Business Hub (Hotels &amp; Lounges)
                </Link>
              </li>
              <li>
                <Link href="/dashboard/advertiser" className="hover:text-stone-900 hover:underline">
                  Local Advertising
                </Link>
              </li>
              <li>
                <Link href="/compare" className="hover:text-stone-900 hover:underline">
                  Compare Saved Rooms
                </Link>
              </li>
              <li>
                <Link href="/support" className="hover:text-stone-900 hover:underline">
                  Support Center
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-stone-100 pt-6 text-xs text-stone-500">
          <span>© 2026 RoomNext Marketplace · Sikkim.</span>
          <div className="flex gap-4">
            <Link href="/safety" className="hover:text-stone-900 hover:underline">
              Safety Guide
            </Link>
            <Link href="/privacy" className="hover:text-stone-900 hover:underline">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-stone-900 hover:underline">
              Terms
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
