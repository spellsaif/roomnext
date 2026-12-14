import { Suspense } from "react";
import Link from "next/link";
import { PlusCircle, Search } from "lucide-react";
import { HeaderAuthNav } from "./header-auth-nav";
import { MobileNavMenu } from "./mobile-nav-menu";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-7">
          <Link href="/" className="flex shrink-0 items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.jpg?v=3"
              alt="RoomNext"
              className="h-10 w-auto sm:h-11 object-contain"
            />
          </Link>

          <nav className="hidden items-center gap-1 sm:flex">
            <Link
              href="/search"
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-stone-700 transition hover:bg-stone-100 hover:text-[#1B4332]"
            >
              <Search className="h-4 w-4 text-stone-500" />
              Rooms
            </Link>
            <Link
              href="/businesses"
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-stone-700 transition hover:bg-stone-100 hover:text-[#1B4332]"
            >
              Stays &amp; Lounges
            </Link>
            <Link
              href="/dashboard/owner/listings/new"
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-[#1B4332] transition hover:bg-[#ECFDF5]"
            >
              <PlusCircle className="h-4 w-4 text-[#1B4332]" />
              List a Room
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <Suspense
            fallback={
              <div className="flex items-center gap-2">
                <div className="h-8 w-16 animate-pulse rounded-lg bg-stone-100" />
                <div className="h-8 w-24 animate-pulse rounded-lg bg-stone-100" />
              </div>
            }
          >
            <HeaderAuthNav />
          </Suspense>
          <MobileNavMenu />
        </div>
      </div>
    </header>
  );
}
