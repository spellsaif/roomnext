"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Selector } from "@astryxdesign/core/Selector";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { HStack } from "@astryxdesign/core/HStack";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface AdminTicketRow {
  ticket: {
    id: string;
    subject: string;
    category: string;
    status: string;
    createdAt: string | Date;
  };
  userName: string;
  userEmail: string;
}

export function AdminSupportClient({ items }: { items: AdminTicketRow[] }) {
  const router = useRouter();
  const [reply, setReply] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  async function respond(ticketId: string) {
    const body = reply[ticketId]?.trim();
    if (!body) return;
    setBusyId(ticketId);
    try {
      await fetch(`/api/support/${ticketId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          body,
          status: status[ticketId] || "resolved",
        }),
      });
      setReply((p) => ({ ...p, [ticketId]: "" }));
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <VStack gap={4}>
      {items.length === 0 ? (
        <Card className="p-12 text-center">
          <Text color="secondary">No support tickets yet.</Text>
        </Card>
      ) : (
        items.map(({ ticket, userName, userEmail }) => (
          <Card key={ticket.id} className="p-5">
            <VStack gap={3}>
              <HStack hAlign="between" vAlign="center">
                <Heading level={3}>{ticket.subject}</Heading>
                <Badge variant={ticket.status === "open" ? "warning" : "success"}>
                  {ticket.status}
                </Badge>
              </HStack>
              <Text size="xsm" color="secondary">
                From: {userName} ({userEmail}) · Category: {ticket.category} ·{" "}
                {new Date(ticket.createdAt).toLocaleString("en-IN")}
              </Text>
              <div className="grid gap-2 border-t border-stone-100 pt-3 sm:grid-cols-12 sm:items-end">
                <div className="sm:col-span-3">
                  <Selector
                    label="Status"
                    isLabelHidden
                    value={status[ticket.id] ?? "resolved"}
                    onChange={(v) => setStatus((p) => ({ ...p, [ticket.id]: v ?? "resolved" }))}
                    options={[
                      { value: "in_progress", label: "In Progress" },
                      { value: "resolved", label: "Resolved" },
                      { value: "closed", label: "Closed" },
                    ]}
                  />
                </div>
                <div className="sm:col-span-7">
                  <TextInput
                    label="Reply"
                    isLabelHidden
                    value={reply[ticket.id] ?? ""}
                    onChange={(v) => setReply((p) => ({ ...p, [ticket.id]: v }))}
                    placeholder="Send support response..."
                  />
                </div>
                <div className="sm:col-span-2">
                  <Button
                    size="sm"
                    isLoading={busyId === ticket.id}
                    onClick={() => respond(ticket.id)}
                    className="w-full"
                  >
                    Send
                  </Button>
                </div>
              </div>
            </VStack>
          </Card>
        ))
      )}
    </VStack>
  );
}
