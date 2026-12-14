"use client";

import { useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { History } from "lucide-react";
import { formatINR } from "@/lib/utils";
import { Card } from "@/components/ui/card";

export interface RecentRoomItem {
  id: string;
  slug: string;
  title: string;
  rentPaise: number;
  cityName: string;
  localityName?: string | null;
  imageUrl?: string | null;
}

const STORAGE_KEY = "roomnext_recent_rooms";

export function RecordRecentlyViewed({ room }: { room: RecentRoomItem }) {
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const list: RecentRoomItem[] = raw ? JSON.parse(raw) : [];
      const filtered = list.filter((r) => r.id !== room.id);
      const next = [room, ...filtered].slice(0, 6);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  }, [room]);

  return null;
}

const emptySubscribe = () => () => {};
let cachedRaw: string | null = null;
let cachedParsed: RecentRoomItem[] = [];

function getRecentSnapshot(): RecentRoomItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      cachedParsed = raw ? JSON.parse(raw) : [];
    }
    return cachedParsed;
  } catch {
    return cachedParsed;
  }
}

const serverSnapshot: RecentRoomItem[] = [];

export function RecentlyViewedSection() {
  const items = useSyncExternalStore(emptySubscribe, getRecentSnapshot, () => serverSnapshot);

  if (items.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl border-t border-stone-200 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-4 flex items-center gap-2">
        <History className="h-5 w-5 text-stone-700" />
        <h2 className="text-lg font-bold text-stone-900">Recently Viewed</h2>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.slice(0, 4).map((item) => (
          <Link key={item.id} href={`/rooms/${item.slug}`} className="block">
            <Card className="p-3 transition hover:shadow-sm">
              <div className="flex items-center gap-3">
                <div className="h-14 w-16 shrink-0 overflow-hidden rounded-lg bg-stone-100">
                  {item.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.imageUrl} alt={item.title} className="h-full w-full object-cover" />
                  ) : null}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-stone-900">{item.title}</p>
                  <p className="truncate text-xs text-stone-500">
                    {item.localityName ? `${item.localityName}, ` : ""}
                    {item.cityName}
                  </p>
                  <p className="text-xs font-bold text-stone-900">{formatINR(item.rentPaise)}/mo</p>
                </div>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </section>
  );
}
