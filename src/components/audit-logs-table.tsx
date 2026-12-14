"use client";

import { Table } from "@astryxdesign/core/Table";
import { Card } from "@/components/ui/card";

export interface AuditLogRow extends Record<string, unknown> {
  id: string;
  time: string;
  actor: string;
  action: string;
  target: string;
  metadata: string;
}

export function AuditLogsTable({ logs }: { logs: AuditLogRow[] }) {
  return (
    <Card className="overflow-hidden p-2">
      <Table
        idKey="id"
        data={logs}
        hasHover
        isStriped
        columns={[
          { key: "time", header: "Time" },
          { key: "actor", header: "Actor" },
          { key: "action", header: "Action" },
          { key: "target", header: "Target" },
          { key: "metadata", header: "Metadata" },
        ]}
      />
    </Card>
  );
}
