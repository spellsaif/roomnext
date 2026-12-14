import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getServerSession } from "@/modules/auth/session";
import { PERMISSION_SLUGS } from "@/modules/auth/rbac";
import { getAuditLogs } from "@/modules/admin/audit";
import { AuditLogsTable, type AuditLogRow } from "@/components/audit-logs-table";

async function AuditLogsContent() {
  const user = await getServerSession();
  if (!user) redirect("/auth/sign-in");
  if (!user.permissions.includes(PERMISSION_SLUGS.AUDIT_VIEW)) redirect("/admin");

  const logs = await getAuditLogs(100);
  const rows: AuditLogRow[] = logs.map((log) => ({
    id: log.id,
    time: new Date(log.createdAt).toLocaleString("en-IN"),
    actor: log.actorName ?? log.actorEmail ?? log.actorId ?? "System",
    action: log.action,
    target: `${log.targetType}:${log.targetId.slice(0, 8)}`,
    metadata: log.metadata ? JSON.stringify(log.metadata) : "—",
  }));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/admin"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Admin Console
      </Link>

      <h1 className="mt-4 mb-6 text-2xl font-bold text-stone-900">Audit Logs</h1>

      <AuditLogsTable logs={rows} />
    </div>
  );
}

export default function AuditLogsPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-stone-500">Loading...</div>}>
      <AuditLogsContent />
    </Suspense>
  );
}
