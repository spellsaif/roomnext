"use client";

import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { HStack } from "@astryxdesign/core/HStack";
import { Button } from "@/components/ui/button";

interface ThreadMsg {
  message: {
    id: string;
    senderId: string;
    body: string;
    createdAt: string;
  };
  senderName: string;
}

export function EnquiryThread({ enquiryId }: { enquiryId: string }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ThreadMsg[]>([]);
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(false);

  async function loadMessages() {
    setLoading(true);
    try {
      const res = await fetch(`/api/enquiries/${enquiryId}/messages`);
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages ?? []);
      }
    } finally {
      setLoading(false);
    }
  }

  async function toggleOpen() {
    const next = !open;
    setOpen(next);
    if (next) {
      await loadMessages();
    }
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    const res = await fetch(`/api/enquiries/${enquiryId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body }),
    });
    if (res.ok) {
      setBody("");
      await loadMessages();
    }
  }

  return (
    <VStack gap={2}>
      <HStack hAlign="start">
        <Button size="sm" variant="ghost" onClick={toggleOpen}>
          <MessageCircle className="h-4 w-4" />
          {open ? "Hide Messages" : "Messages"}
        </Button>
      </HStack>

      {open && (
        <VStack gap={2} className="rounded-lg border border-stone-200 bg-stone-50 p-3">
          {loading && messages.length === 0 ? (
            <Text size="xsm" color="secondary">
              Loading conversation...
            </Text>
          ) : messages.length === 0 ? (
            <Text size="xsm" color="secondary">
              No messages yet. Start the conversation below.
            </Text>
          ) : (
            messages.map((m) => (
              <div key={m.message.id} className="rounded-md bg-white p-2 border border-stone-100">
                <Text size="xsm" weight="semibold">
                  {m.senderName}
                </Text>{" "}
                <Text size="xsm" color="secondary">
                  · {new Date(m.message.createdAt).toLocaleString("en-IN")}
                </Text>
                <Text size="sm" display="block" className="mt-0.5">
                  {m.message.body}
                </Text>
              </div>
            ))
          )}

          <form onSubmit={send}>
            <HStack gap={2}>
              <div className="flex-1">
                <TextInput
                  label="Message"
                  isLabelHidden
                  value={body}
                  onChange={setBody}
                  placeholder="Write a message..."
                />
              </div>
              <Button type="submit" size="sm">
                Send
              </Button>
            </HStack>
          </form>
        </VStack>
      )}
    </VStack>
  );
}
