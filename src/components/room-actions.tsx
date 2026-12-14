"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Flag, Heart, Info, Send } from "lucide-react";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Selector } from "@astryxdesign/core/Selector";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { HStack } from "@astryxdesign/core/HStack";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function RoomActions({
  propertyId,
  initialSaved,
  isAuthenticated,
  isOwner,
  propertyStatus,
}: {
  propertyId: string;
  initialSaved: boolean;
  isAuthenticated: boolean;
  isOwner: boolean;
  propertyStatus: string;
}) {
  const router = useRouter();
  const [saved, setSaved] = useState(initialSaved);
  const [savingFav, setSavingFav] = useState(false);

  const [message, setMessage] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [moveInDate, setMoveInDate] = useState("");
  const [submittingEnquiry, setSubmittingEnquiry] = useState(false);
  const [enquirySuccess, setEnquirySuccess] = useState<string | null>(null);
  const [enquiryError, setEnquiryError] = useState<string | null>(null);

  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState("misleading");
  const [reportDetails, setReportDetails] = useState("");
  const [reportStatus, setReportStatus] = useState<string | null>(null);

  async function handleToggleFavourite() {
    if (!isAuthenticated) {
      router.push(`/auth/sign-in?next=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    setSavingFav(true);
    try {
      const res = await fetch(`/api/properties/${propertyId}/favourite`, { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setSaved(data.saved);
      }
    } finally {
      setSavingFav(false);
    }
  }

  async function handleEnquirySubmit(e: React.FormEvent) {
    e.preventDefault();
    setEnquiryError(null);
    setEnquirySuccess(null);
    setSubmittingEnquiry(true);
    try {
      const res = await fetch(`/api/properties/${propertyId}/enquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          contactPhone: contactPhone || undefined,
          moveInDate: moveInDate || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEnquiryError(data.error || "Failed to send enquiry");
      } else {
        setEnquirySuccess(
          "Enquiry sent! The owner has been notified and you can track responses in My Enquiries."
        );
        setMessage("");
        setContactPhone("");
        setMoveInDate("");
      }
    } catch {
      setEnquiryError("Network error while sending enquiry");
    } finally {
      setSubmittingEnquiry(false);
    }
  }

  async function handleReportSubmit(e: React.FormEvent) {
    e.preventDefault();
    setReportStatus(null);
    const res = await fetch(`/api/properties/${propertyId}/report`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: reportReason, details: reportDetails }),
    });
    const data = await res.json();
    if (res.ok) {
      setReportStatus("Thank you. Our moderation team will review this report.");
      setReportDetails("");
    } else {
      setReportStatus(data.error || "Could not submit report.");
    }
  }

  return (
    <VStack gap={4}>
      <HStack gap={2}>
        <Button
          type="button"
          variant={saved ? "default" : "outline"}
          className="flex-1"
          onClick={handleToggleFavourite}
          isLoading={savingFav}
        >
          <Heart className={`h-4 w-4 ${saved ? "fill-current" : ""}`} />
          {saved ? "Saved" : "Save Room"}
        </Button>

        {isAuthenticated && !isOwner && (
          <Button
            type="button"
            variant="outline"
            onClick={() => setShowReport((v) => !v)}
            title="Report suspicious or misleading listing"
          >
            <Flag className="h-4 w-4" />
            Report
          </Button>
        )}
      </HStack>

      {showReport && (
        <Card className="border-red-200 bg-red-50/60 p-4">
          <form onSubmit={handleReportSubmit}>
            <VStack gap={3}>
              <Heading level={4}>Report this listing</Heading>
              <Selector
                label="Reason"
                value={reportReason}
                onChange={(val) => setReportReason(val ?? "misleading")}
                options={[
                  { value: "misleading", label: "Misleading details or photos" },
                  { value: "fake", label: "Fake or duplicate listing" },
                  { value: "already_rented", label: "Already rented / unavailable" },
                  { value: "scam", label: "Suspicious payment request / scam" },
                  { value: "inappropriate", label: "Inappropriate content" },
                  { value: "other", label: "Other" },
                ]}
              />
              <TextArea
                label="Details"
                isOptional
                rows={2}
                value={reportDetails}
                onChange={(val) => setReportDetails(val)}
                placeholder="Optional details for our moderation team..."
              />
              {reportStatus && (
                <Text size="xsm" weight="medium" className="text-red-900">
                  {reportStatus}
                </Text>
              )}
              <HStack gap={2} hAlign="end">
                <Button type="button" size="sm" variant="ghost" onClick={() => setShowReport(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" variant="destructive">
                  Submit Report
                </Button>
              </HStack>
            </VStack>
          </form>
        </Card>
      )}

      <Card className="p-5">
        <VStack gap={3}>
          <Heading level={3}>Enquire with Owner</Heading>

          {propertyStatus !== "approved" ? (
            <Text size="sm" color="secondary">
              Enquiries are only enabled for approved live listings.
            </Text>
          ) : isOwner ? (
            <VStack gap={2}>
              <Text size="sm" color="secondary">
                This is your own listing.
              </Text>
              <Link href={`/dashboard/owner/listings/${propertyId}/edit`}>
                <Button variant="outline" size="sm" className="w-full">
                  Edit Listing
                </Button>
              </Link>
            </VStack>
          ) : !isAuthenticated ? (
            <VStack gap={3}>
              <Text size="sm" color="secondary">
                Sign in to message the owner, schedule a visit, or save this room.
              </Text>
              <Link href="/auth/sign-in" className="block">
                <Button className="w-full">Sign in to Enquire</Button>
              </Link>
            </VStack>
          ) : (
            <form onSubmit={handleEnquirySubmit}>
              <VStack gap={3}>
                <TextArea
                  label="Your message"
                  isRequired
                  rows={3}
                  value={message}
                  onChange={(val) => setMessage(val)}
                  placeholder="Hi, I'm interested in this room. Is it available from next month?"
                />

                <div className="grid gap-2 sm:grid-cols-2">
                  <TextInput
                    label="Move-in date"
                    isOptional
                    value={moveInDate}
                    onChange={(val) => setMoveInDate(val)}
                    placeholder="YYYY-MM-DD"
                  />
                  <TextInput
                    type="tel"
                    label="Phone"
                    isOptional
                    value={contactPhone}
                    onChange={(val) => setContactPhone(val)}
                    placeholder="+91 98..."
                  />
                </div>

                <HStack gap={2} className="rounded-lg bg-stone-50 p-2.5">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-stone-500" />
                  <Text size="xsm" color="secondary">
                    Submitting shares your name, email, and any phone number you enter above with
                    this property owner. Your private details are never shown publicly.
                  </Text>
                </HStack>

                {enquiryError && (
                  <Text size="xsm" className="rounded-lg bg-red-50 p-2.5 font-medium text-red-700">
                    {enquiryError}
                  </Text>
                )}
                {enquirySuccess && (
                  <Text
                    size="xsm"
                    className="rounded-lg bg-emerald-50 p-2.5 font-medium text-emerald-800"
                  >
                    {enquirySuccess}
                  </Text>
                )}

                <Button type="submit" className="w-full" isLoading={submittingEnquiry}>
                  <Send className="h-4 w-4" />
                  {submittingEnquiry ? "Sending..." : "Send Enquiry"}
                </Button>
              </VStack>
            </form>
          )}
        </VStack>
      </Card>
    </VStack>
  );
}
