import Link from "next/link";
import { Bell, Heart, LayoutDashboard, MessageSquare, ShieldCheck, UserCircle } from "lucide-react";
import { getServerSession } from "@/modules/auth/session";
import { PERMISSION_SLUGS } from "@/modules/auth/rbac";
import { getUnreadNotificationCount } from "@/modules/notifications/service";
import { SignOutButton } from "./sign-out-button";
import { Button } from "./ui/button";

export async function HeaderAuthNav() {
  const user = await getServerSession();

  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Link href="/auth/sign-in">
          <Button variant="ghost" size="sm">
            Sign in
          </Button>
        </Link>
        <Link href="/auth/sign-up">
          <Button size="sm">Get started</Button>
        </Link>
      </div>
    );
  }

  const unreadCount = await getUnreadNotificationCount(user.id);
  const isStaff =
    user.permissions.includes(PERMISSION_SLUGS.ADMIN_OVERVIEW) ||
    user.permissions.includes(PERMISSION_SLUGS.LISTING_REVIEW);

  return (
    <div className="flex items-center gap-1 sm:gap-2">
      <Link
        href="/dashboard/saved"
        className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-100"
        title="Saved Rooms"
      >
        <Heart className="h-4 w-4" />
        <span className="hidden md:inline">Saved</span>
      </Link>

      <Link
        href="/dashboard/enquiries"
        className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-100"
        title="My Enquiries"
      >
        <MessageSquare className="h-4 w-4" />
        <span className="hidden md:inline">Enquiries</span>
      </Link>

      <Link
        href="/dashboard/owner"
        className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-100"
        title="Owner Dashboard"
      >
        <LayoutDashboard className="h-4 w-4" />
        <span className="hidden lg:inline">Owner Hub</span>
      </Link>

      <Link
        href="/dashboard/business"
        className="hidden items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-100 xl:inline-flex"
        title="Business Hub"
      >
        Business
      </Link>

      <Link
        href="/dashboard/bookings"
        className="hidden items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-100 xl:inline-flex"
        title="My Bookings"
      >
        Bookings
      </Link>

      {isStaff && (
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B4332] px-2.5 py-1.5 text-sm font-medium text-white hover:bg-[#143326]"
          title="Admin & Moderation Console"
        >
          <ShieldCheck className="h-4 w-4" />
          <span className="hidden sm:inline">Admin</span>
        </Link>
      )}

      <Link
        href="/notifications"
        className="relative inline-flex items-center justify-center rounded-lg p-2 text-stone-700 hover:bg-stone-100"
        title="Notifications"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#1B4332] px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </Link>

      <Link
        href="/dashboard/profile"
        className="inline-flex items-center justify-center rounded-lg p-2 text-stone-700 hover:bg-stone-100"
        title="Profile & Settings"
      >
        <UserCircle className="h-4 w-4" />
      </Link>

      <SignOutButton />
    </div>
  );
}
