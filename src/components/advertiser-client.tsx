"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus } from "lucide-react";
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

interface CampaignRow {
  id: string;
  name: string;
  placement: string;
  cityName: string | null;
  startDate: string | Date;
  endDate: string | Date;
  status: string;
  rejectionReason: string | null;
  creative: { headline: string; body: string; destinationUrl: string } | null;
  impressions: number;
  clicks: number;
}

export function AdvertiserClient({
  cities,
  campaigns,
}: {
  cities: { id: string; name: string }[];
  campaigns: CampaignRow[];
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [placement, setPlacement] = useState("homepage_banner");
  const [targetCityId, setTargetCityId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [headline, setHeadline] = useState("");
  const [body, setBody] = useState("");
  const [destinationUrl, setDestinationUrl] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function uploadCreative(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok) setImageUrl(data.url);
    } finally {
      setUploading(false);
    }
  }

  async function createCampaign(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setSaving(true);
    try {
      const res = await fetch("/api/ads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          placement,
          targetCityId: targetCityId || null,
          startDate,
          endDate,
          headline,
          body,
          imageUrl: imageUrl || null,
          destinationUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) setErr(data.error || "Failed to submit campaign");
      else {
        setName("");
        setHeadline("");
        setBody("");
        setDestinationUrl("");
        setImageUrl("");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <VStack gap={6}>
      <Card className="p-6">
        <form onSubmit={createCampaign}>
          <VStack gap={4}>
            <Heading level={2}>Create Local Ad Campaign</Heading>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput
                label="Campaign Name"
                isRequired
                value={name}
                onChange={setName}
                placeholder="Gangtok Winter Cafe Promo"
              />
              <Selector
                label="Placement"
                value={placement}
                onChange={(v) => setPlacement(v ?? "homepage_banner")}
                options={[
                  { value: "homepage_banner", label: "Homepage Banner" },
                  { value: "search_sponsored", label: "Search Results Sponsored Slot" },
                  { value: "room_detail", label: "Room Detail Contextual" },
                  { value: "business_detail", label: "Business Detail Placement" },
                ]}
              />
              <Selector
                label="Target Sikkim Town"
                value={targetCityId}
                onChange={(v) => setTargetCityId(v ?? "")}
                options={[
                  { value: "", label: "All Sikkim" },
                  ...cities.map((c) => ({ value: c.id, label: c.name })),
                ]}
              />
              <TextInput
                label="Destination URL"
                isRequired
                value={destinationUrl}
                onChange={setDestinationUrl}
                placeholder="https://example.com"
              />
              <TextInput
                label="Start Date"
                isRequired
                value={startDate}
                onChange={setStartDate}
                placeholder="YYYY-MM-DD"
              />
              <TextInput
                label="End Date"
                isRequired
                value={endDate}
                onChange={setEndDate}
                placeholder="YYYY-MM-DD"
              />
            </div>

            <TextInput
              label="Ad Headline"
              isRequired
              value={headline}
              onChange={setHeadline}
              placeholder="Hot Momos & Coffee at MG Marg"
            />
            <TextArea
              label="Ad Body"
              isRequired
              rows={2}
              value={body}
              onChange={setBody}
              placeholder="Short description for your local promotion..."
            />

            <HStack gap={3} vAlign="center">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium">
                <ImagePlus className="h-4 w-4" />
                {uploading ? "Uploading..." : "Upload Creative Image"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={uploadCreative}
                  className="hidden"
                />
              </label>
              {imageUrl && <Text size="xsm" color="secondary">Creative uploaded</Text>}
            </HStack>

            {err && <Text size="sm" className="text-red-700">{err}</Text>}

            <HStack hAlign="end">
              <Button type="submit" isLoading={saving}>
                Submit Campaign for Review
              </Button>
            </HStack>
          </VStack>
        </form>
      </Card>

      <VStack gap={3}>
        <Heading level={2}>Your Campaigns ({campaigns.length})</Heading>
        {campaigns.length === 0 ? (
          <Card className="p-8 text-center">
            <Text color="secondary">No ad campaigns created yet.</Text>
          </Card>
        ) : (
          campaigns.map((c) => (
            <Card key={c.id} className="p-5">
              <HStack hAlign="between" vAlign="start" wrap="wrap" gap={3}>
                <VStack gap={1}>
                  <HStack gap={2} vAlign="center">
                    <Heading level={3}>{c.name}</Heading>
                    <Badge
                      variant={
                        c.status === "approved"
                          ? "success"
                          : c.status === "rejected"
                            ? "danger"
                            : "warning"
                      }
                    >
                      {c.status}
                    </Badge>
                  </HStack>
                  <Text size="xsm" color="secondary">
                    Placement: {c.placement.replace("_", " ")} · Target: {c.cityName ?? "All Sikkim"} ·{" "}
                    {new Date(c.startDate).toLocaleDateString("en-IN")} –{" "}
                    {new Date(c.endDate).toLocaleDateString("en-IN")}
                  </Text>
                  {c.creative && (
                    <Text size="sm">{c.creative.headline}</Text>
                  )}
                  {c.rejectionReason && (
                    <Text size="xsm" className="text-red-700">
                      Rejected: {c.rejectionReason}
                    </Text>
                  )}
                </VStack>
                <HStack gap={4}>
                  <VStack gap={0} hAlign="end">
                    <Text size="xsm" color="secondary">Impressions</Text>
                    <Heading level={3}>{c.impressions}</Heading>
                  </VStack>
                  <VStack gap={0} hAlign="end">
                    <Text size="xsm" color="secondary">Clicks</Text>
                    <Heading level={3}>{c.clicks}</Heading>
                  </VStack>
                </HStack>
              </HStack>
            </Card>
          ))
        )}
      </VStack>
    </VStack>
  );
}
