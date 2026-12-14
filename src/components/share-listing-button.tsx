"use client";

import { useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { HStack } from "@astryxdesign/core/HStack";
import { Button } from "@/components/ui/button";

export function ShareListingButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be blocked in non-HTTPS contexts
    }
  }

  function shareWhatsApp() {
    const text = encodeURIComponent(`Check out "${title}" on RoomNext Sikkim: ${window.location.href}`);
    window.open(`https://wa.me/?text=${text}`, "_blank", "noopener,noreferrer");
  }

  return (
    <HStack gap={2}>
      <Button type="button" size="sm" variant="outline" onClick={copyLink}>
        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
        {copied ? "Copied!" : "Copy Link"}
      </Button>
      <Button type="button" size="sm" variant="outline" onClick={shareWhatsApp}>
        <Share2 className="h-3.5 w-3.5" />
        WhatsApp
      </Button>
    </HStack>
  );
}
