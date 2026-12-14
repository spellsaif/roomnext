"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Selector } from "@astryxdesign/core/Selector";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { HStack } from "@astryxdesign/core/HStack";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface TicketItem {
  id: string;
  subject: string;
  category: string;
  status: string;
  createdAt: string | Date;
}

export function SupportClient({ initialTickets }: { initialTickets: TicketItem[] }) {
  const router = useRouter();
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("general");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const [thread, setThread] = useState<{ message: { id: string; body: string; createdAt: string }; senderName: string }[]>([]);
  const [replyBody, setReplyBody] = useState("");

  async function createTicket(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, category, message }),
      });
      const data = await res.json();
      if (!res.ok) setErr(data.error || "Failed to create ticket");
      else {
        setSubject("");
        setMessage("");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function openThread(ticketId: string) {
    setActiveTicketId(ticketId);
    const res = await fetch(`/api/support/${ticketId}/messages`);
    if (res.ok) {
      const data = await res.json();
      setThread(data.messages ?? []);
    }
  }

  async function sendReply(ticketId: string) {
    if (!replyBody.trim()) return;
    const res = await fetch(`/api/support/${ticketId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: replyBody }),
    });
    if (res.ok) {
      setReplyBody("");
      await openThread(ticketId);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <Card className="p-5">
          <form onSubmit={createTicket}>
            <VStack gap={3}>
              <Heading level={2}>Open a Support Ticket</Heading>
              <TextInput
                label="Subject"
                isRequired
                value={subject}
                onChange={setSubject}
                placeholder="Issue with listing, enquiry, or account"
              />
              <Selector
                label="Category"
                value={category}
                onChange={(v) => setCategory(v ?? "general")}
                options={[
                  { value: "general", label: "General Question" },
                  { value: "listing", label: "Room Listing Issue" },
                  { value: "business", label: "Business Profile" },
                  { value: "safety", label: "Safety / Fraud Report" },
                  { value: "account", label: "Account Access" },
                ]}
              />
              <TextArea
                label="Message"
                isRequired
                rows={4}
                value={message}
                onChange={setMessage}
                placeholder="Describe how our team can help..."
              />
              {err && <Text size="xsm" className="text-red-700">{err}</Text>}
              <Button type="submit" isLoading={busy} className="w-full">
                Submit Ticket
              </Button>
            </VStack>
          </form>
        </Card>
      </div>

      <div className="lg:col-span-7 space-y-4">
        <Heading level={2}>Your Support Tickets ({initialTickets.length})</Heading>
        {initialTickets.length === 0 ? (
          <Card className="p-8 text-center">
            <Text color="secondary">No support tickets yet.</Text>
          </Card>
        ) : (
          initialTickets.map((t) => (
            <Card key={t.id} className="p-4">
              <VStack gap={2}>
                <HStack hAlign="between" vAlign="center">
                  <Heading level={3}>{t.subject}</Heading>
                  <Badge variant={t.status === "open" ? "warning" : "success"}>{t.status}</Badge>
                </HStack>
                <Text size="xsm" color="secondary">
                  Category: {t.category} · Opened {new Date(t.createdAt).toLocaleDateString("en-IN")}
                </Text>
                <HStack hAlign="end">
                  <Button size="sm" variant="outline" onClick={() => openThread(t.id)}>
                    {activeTicketId === t.id ? "Refresh Thread" : "View Conversation"}
                  </Button>
                </HStack>

                {activeTicketId === t.id && (
                  <VStack gap={2} className="mt-2 border-t border-stone-100 pt-3">
                    {thread.map((m) => (
                      <div key={m.message.id} className="rounded-lg bg-stone-50 p-2.5 text-sm">
                        <Text size="xsm" weight="semibold">
                          {m.senderName}
                        </Text>
                        <Text size="sm" display="block">
                          {m.message.body}
                        </Text>
                      </div>
                    ))}
                    <HStack gap={2}>
                      <div className="flex-1">
                        <TextInput
                          label="Reply"
                          isLabelHidden
                          value={replyBody}
                          onChange={setReplyBody}
                          placeholder="Write a reply..."
                        />
                      </div>
                      <Button size="sm" onClick={() => sendReply(t.id)}>
                        Send
                      </Button>
                    </HStack>
                  </VStack>
                )}
              </VStack>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
