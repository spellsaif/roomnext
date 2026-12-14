"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  link: string | null;
  isRead: boolean;
  createdAt: string | Date;
}

export function NotificationsClient({ initialItems }: { initialItems: NotificationItem[] }) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);

  async function markRead(id: string) {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notificationId: id }),
    });
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    router.refresh();
  }

  async function markAll() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={markAll}>
          <CheckCheck className="h-4 w-4" />
          Mark all read
        </Button>
      </div>

      {items.length === 0 ? (
        <Card className="p-12 text-center text-stone-500">
          <Bell className="mx-auto h-8 w-8 text-stone-300" />
          <p className="mt-2 text-sm">No notifications yet.</p>
        </Card>
      ) : (
        items.map((item) => (
          <Card
            key={item.id}
            className={`p-4 ${item.isRead ? "bg-white" : "border-stone-400 bg-stone-100/70"}`}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-stone-900">{item.title}</h3>
                <p className="mt-1 text-sm text-stone-600">{item.body}</p>
                <div className="mt-2 flex items-center gap-3 text-xs text-stone-400">
                  <span>{new Date(item.createdAt).toLocaleString("en-IN")}</span>
                  {item.link && (
                    <Link href={item.link} className="font-medium text-stone-800 hover:underline">
                      View details →
                    </Link>
                  )}
                </div>
              </div>
              {!item.isRead && (
                <Button size="sm" variant="ghost" onClick={() => markRead(item.id)}>
                  Mark read
                </Button>
              )}
            </div>
          </Card>
        ))
      )}
    </div>
  );
}
