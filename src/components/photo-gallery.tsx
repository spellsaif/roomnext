"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface GalleryImage {
  id: string;
  url: string;
  caption?: string | null;
  isPrimary?: boolean;
}

export function PhotoGallery({
  images,
  title,
}: {
  images: GalleryImage[];
  title: string;
}) {
  const ordered = [...images].sort((a, b) => (a.isPrimary ? -1 : b.isPrimary ? 1 : 0));
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    if (!lightboxOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setLightboxOpen(false);
      if (e.key === "ArrowRight") setActiveIndex((i) => (i + 1) % ordered.length);
      if (e.key === "ArrowLeft") setActiveIndex((i) => (i - 1 + ordered.length) % ordered.length);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxOpen, ordered.length]);

  if (ordered.length === 0) {
    return (
      <div className="flex aspect-[16/9] items-center justify-center rounded-2xl border border-stone-200 bg-stone-100 text-stone-400">
        No photos uploaded
      </div>
    );
  }

  const active = ordered[activeIndex] ?? ordered[0];

  return (
    <>
      <div className="grid gap-3 md:grid-cols-12">
        <div
          onClick={() => setLightboxOpen(true)}
          className="group relative aspect-[16/10] cursor-pointer overflow-hidden rounded-2xl border border-stone-200 bg-stone-100 md:col-span-8"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={active.url}
            alt={active.caption || title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
          <div className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-lg bg-stone-900/80 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-xs">
            <Expand className="h-3.5 w-3.5" />
            {activeIndex + 1} / {ordered.length}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 md:col-span-4 md:grid-cols-2 md:content-start">
          {ordered.slice(0, 4).map((img, idx) => (
            <button
              key={img.id}
              type="button"
              onClick={() => {
                setActiveIndex(idx);
                if (idx === 3 && ordered.length > 4) setLightboxOpen(true);
              }}
              className={`relative aspect-[16/11] overflow-hidden rounded-xl border cursor-pointer ${
                idx === activeIndex ? "border-stone-900 ring-2 ring-stone-900/20" : "border-stone-200"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.url} alt="" className="h-full w-full object-cover" />
              {idx === 3 && ordered.length > 4 && (
                <div className="absolute inset-0 flex items-center justify-center bg-stone-900/60 text-xs font-semibold text-white">
                  +{ordered.length - 4} more
                </div>
              )}
            </button>
          ))}
        </div>
      </div>

      {lightboxOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/90 p-4">
          <div className="absolute right-4 top-4">
            <Button
              type="button"
              variant="secondary"
              size="icon"
              aria-label="Close gallery"
              onClick={() => setLightboxOpen(false)}
            >
              <X className="h-5 w-5" />
            </Button>
          </div>

          {ordered.length > 1 && (
            <div className="absolute left-4">
              <Button
                type="button"
                variant="secondary"
                size="icon"
                aria-label="Previous photo"
                onClick={() => setActiveIndex((i) => (i - 1 + ordered.length) % ordered.length)}
              >
                <ChevronLeft className="h-5 w-5" />
              </Button>
            </div>
          )}

          <div className="max-h-[85vh] max-w-5xl overflow-hidden rounded-xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={active.url}
              alt={active.caption || title}
              className="max-h-[80vh] w-auto object-contain"
            />
            <p className="mt-2 text-center text-xs text-stone-300">
              {activeIndex + 1} of {ordered.length}
              {active.caption ? ` · ${active.caption}` : ""}
            </p>
          </div>

          {ordered.length > 1 && (
            <div className="absolute right-4">
              <Button
                type="button"
                variant="secondary"
                size="icon"
                aria-label="Next photo"
                onClick={() => setActiveIndex((i) => (i + 1) % ordered.length)}
              >
                <ChevronRight className="h-5 w-5" />
              </Button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
