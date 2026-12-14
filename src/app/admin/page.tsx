import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle, Building2, CheckSquare, FileText, Headphones, Megaphone, MessageSquareWarning, Settings, Users } from "lucide-react";
import { getServerSession } from "@/modules/auth/session";
import { PERMISSION_SLUGS } from "@/modules/auth/rbac";
import { getAdminOverview } from "@/modules/admin/service";
import { Card } from "@/components/ui/card";

async function AdminOverviewContent() {
  const user = await getServerSession();
  if (!user) redirect("/auth/sign-in");

  const canView =
    user.permissions.includes(PERMISSION_SLUGS.ADMIN_OVERVIEW) ||
    user.permissions.includes(PERMISSION_SLUGS.LISTING_REVIEW);

  if (!canView) {
    redirect("/");
  }

  const stats = await getAdminOverview();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-stone-900">Admin &amp; Moderation Console</h1>
      <p className="mt-1 text-sm text-stone-600">
        Platform health, listing moderation, user reports, and role-based access control.
      </p>

      {/* Metrics */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <p className="text-xs font-medium uppercase text-stone-500">Pending Review</p>
          <p className="mt-1 text-3xl font-bold text-orange-600">
            {stats.pendingReviewListings}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            {stats.approvedListings} approved / {stats.totalListings} total
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-medium uppercase text-stone-500">Open Reports</p>
          <p className="mt-1 text-3xl font-bold text-red-600">{stats.openReports}</p>
          <p className="mt-1 text-xs text-stone-500">Flagged listings awaiting review</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-medium uppercase text-stone-500">Registered Users</p>
          <p className="mt-1 text-3xl font-bold text-stone-900">{stats.totalUsers}</p>
          <p className="mt-1 text-xs text-stone-500">{stats.activeUsers} active accounts</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-medium uppercase text-stone-500">Total Enquiries &amp; Views</p>
          <p className="mt-1 text-3xl font-bold text-emerald-700">{stats.totalEnquiries}</p>
          <p className="mt-1 text-xs text-stone-500">{stats.totalViews} detail page views</p>
        </Card>
      </div>

      {/* Navigation Cards */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {user.permissions.includes(PERMISSION_SLUGS.LISTING_REVIEW) && (
          <Link href="/admin/moderation">
            <Card className="h-full p-5 transition hover:border-orange-300 hover:shadow-sm">
              <CheckSquare className="h-6 w-6 text-orange-600" />
              <h2 className="mt-3 text-base font-semibold text-stone-900">Listing Moderation</h2>
              <p className="mt-1 text-sm text-stone-600">
                Approve, reject, or request changes on submitted room listings.
              </p>
            </Card>
          </Link>
        )}

        {user.permissions.includes(PERMISSION_SLUGS.REPORT_REVIEW) && (
          <Link href="/admin/reports">
            <Card className="h-full p-5 transition hover:border-orange-300 hover:shadow-sm">
              <AlertTriangle className="h-6 w-6 text-red-600" />
              <h2 className="mt-3 text-base font-semibold text-stone-900">Reports Queue</h2>
              <p className="mt-1 text-sm text-stone-600">
                Investigate user reports for suspicious or misleading listings.
              </p>
            </Card>
          </Link>
        )}

        {user.permissions.includes(PERMISSION_SLUGS.USER_MANAGE) && (
          <Link href="/admin/users">
            <Card className="h-full p-5 transition hover:border-orange-300 hover:shadow-sm">
              <Users className="h-6 w-6 text-stone-800" />
              <h2 className="mt-3 text-base font-semibold text-stone-900">Users &amp; Roles</h2>
              <p className="mt-1 text-sm text-stone-600">
                Manage account statuses and role assignments.
              </p>
            </Card>
          </Link>
        )}

        {user.permissions.includes(PERMISSION_SLUGS.AUDIT_VIEW) && (
          <Link href="/admin/audit-logs">
            <Card className="h-full p-5 transition hover:border-stone-400 hover:shadow-sm">
              <FileText className="h-6 w-6 text-indigo-600" />
              <h2 className="mt-3 text-base font-semibold text-stone-900">Audit Logs</h2>
              <p className="mt-1 text-sm text-stone-600">
                Inspect immutable history of moderation and admin actions.
              </p>
            </Card>
          </Link>
        )}

        {user.permissions.includes(PERMISSION_SLUGS.BUSINESS_REVIEW) && (
          <Link href="/admin/businesses">
            <Card className="h-full p-5 transition hover:border-stone-400 hover:shadow-sm">
              <Building2 className="h-6 w-6 text-stone-800" />
              <h2 className="mt-3 text-base font-semibold text-stone-900">
                Hospitality Businesses
              </h2>
              <p className="mt-1 text-sm text-stone-600">
                Approve or review hotel, motel, and lounge profiles.
              </p>
            </Card>
          </Link>
        )}

        {user.permissions.includes(PERMISSION_SLUGS.CAMPAIGN_APPROVE) && (
          <Link href="/admin/ads">
            <Card className="h-full p-5 transition hover:border-stone-400 hover:shadow-sm">
              <Megaphone className="h-6 w-6 text-stone-800" />
              <h2 className="mt-3 text-base font-semibold text-stone-900">Ad Campaigns</h2>
              <p className="mt-1 text-sm text-stone-600">
                Review and approve local advertising campaigns.
              </p>
            </Card>
          </Link>
        )}

        {user.permissions.includes(PERMISSION_SLUGS.SUPPORT_MANAGE) && (
          <Link href="/admin/support">
            <Card className="h-full p-5 transition hover:border-stone-400 hover:shadow-sm">
              <Headphones className="h-6 w-6 text-stone-800" />
              <h2 className="mt-3 text-base font-semibold text-stone-900">Support Tickets</h2>
              <p className="mt-1 text-sm text-stone-600">
                Respond to user and owner support requests.
              </p>
            </Card>
          </Link>
        )}

        {user.permissions.includes(PERMISSION_SLUGS.REVIEW_MODERATE) && (
          <Link href="/admin/reviews">
            <Card className="h-full p-5 transition hover:border-stone-400 hover:shadow-sm">
              <MessageSquareWarning className="h-6 w-6 text-stone-800" />
              <h2 className="mt-3 text-base font-semibold text-stone-900">Review Moderation</h2>
              <p className="mt-1 text-sm text-stone-600">
                Hide/restore business reviews and resolve review reports.
              </p>
            </Card>
          </Link>
        )}

        {user.permissions.includes(PERMISSION_SLUGS.USER_MANAGE) && (
          <Link href="/admin/settings">
            <Card className="h-full p-5 transition hover:border-stone-400 hover:shadow-sm">
              <Settings className="h-6 w-6 text-stone-800" />
              <h2 className="mt-3 text-base font-semibold text-stone-900">Platform Settings</h2>
              <p className="mt-1 text-sm text-stone-600">
                Configure rate limits, moderation toggles, and announcements.
              </p>
            </Card>
          </Link>
        )}
      </div>
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-stone-500">Loading...</div>}>
      <AdminOverviewContent />
    </Suspense>
  );
}
