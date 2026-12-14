"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TextInput } from "@astryxdesign/core/TextInput";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { HStack } from "@astryxdesign/core/HStack";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { PlatformSettingsMap } from "@/modules/admin/settings";

export function AdminSettingsClient({ initial }: { initial: PlatformSettingsMap }) {
  const router = useRouter();
  const [rateLimit, setRateLimit] = useState(String(initial.enquiry_rate_limit_max));
  const [expiryDays, setExpiryDays] = useState(String(initial.listing_auto_expiry_days));
  const [reqListingMod, setReqListingMod] = useState(initial.require_listing_moderation);
  const [reqBizMod, setReqBizMod] = useState(initial.require_business_moderation);
  const [announcement, setAnnouncement] = useState(initial.site_announcement);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enquiry_rate_limit_max: Number(rateLimit) || 5,
          listing_auto_expiry_days: Number(expiryDays) || 60,
          require_listing_moderation: reqListingMod,
          require_business_moderation: reqBizMod,
          site_announcement: announcement,
        }),
      });
      if (res.ok) {
        setMsg("Platform settings saved and audited.");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="p-6">
      <form onSubmit={save}>
        <VStack gap={4}>
          <Heading level={2}>Configurable Platform Rules</Heading>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput
              label="Enquiry Rate Limit (per 15 min)"
              inputMode="numeric"
              value={rateLimit}
              onChange={setRateLimit}
            />
            <TextInput
              label="Listing Auto-Expiry Reminder (days)"
              inputMode="numeric"
              value={expiryDays}
              onChange={setExpiryDays}
            />
          </div>

          <TextInput
            label="Site-wide Announcement Banner"
            isOptional
            value={announcement}
            onChange={setAnnouncement}
            placeholder="Optional banner message shown to visitors..."
          />

          <CheckboxInput
            label="Require moderator approval before new room listings go live"
            value={reqListingMod}
            onChange={setReqListingMod}
          />

          <CheckboxInput
            label="Require moderator approval before new hospitality businesses go live"
            value={reqBizMod}
            onChange={setReqBizMod}
          />

          {msg && <Text size="sm" className="text-emerald-800">{msg}</Text>}

          <HStack hAlign="end">
            <Button type="submit" isLoading={saving}>
              Save Settings
            </Button>
          </HStack>
        </VStack>
      </form>
    </Card>
  );
}
