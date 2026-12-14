"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Flag, Star } from "lucide-react";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Selector } from "@astryxdesign/core/Selector";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { HStack } from "@astryxdesign/core/HStack";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function BusinessDetailClient({
  businessId,
  roomTypes,
  isAuthenticated,
  isOwner,
  businessStatus,
  reviews,
}: {
  businessId: string;
  roomTypes: { id: string; name: string; indicativePricePaise: number }[];
  isAuthenticated: boolean;
  isOwner: boolean;
  businessStatus: string;
  reviews: {
    review: {
      id: string;
      rating: number;
      title: string;
      comment: string;
      ownerReply: string | null;
      createdAt: string | Date;
    };
    authorName: string;
  }[];
}) {
  const router = useRouter();
  const [roomTypeId, setRoomTypeId] = useState(roomTypes[0]?.id ?? "");
  const [checkInDate, setCheckInDate] = useState("");
  const [checkOutDate, setCheckOutDate] = useState("");
  const [guests, setGuests] = useState("1");
  const [contactPhone, setContactPhone] = useState("");
  const [customerNote, setCustomerNote] = useState("");
  const [bookingBusy, setBookingBusy] = useState(false);
  const [bookingMsg, setBookingMsg] = useState<string | null>(null);
  const [bookingErr, setBookingErr] = useState<string | null>(null);

  const [rating, setRating] = useState("5");
  const [revTitle, setRevTitle] = useState("");
  const [revComment, setRevComment] = useState("");
  const [revBusy, setRevBusy] = useState(false);
  const [revMsg, setRevMsg] = useState<string | null>(null);

  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [reportingReviewId, setReportingReviewId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState("spam");
  const [reportNote, setReportNote] = useState<string | null>(null);

  async function reportReviewSubmit(reviewId: string) {
    const res = await fetch(`/api/reviews/${reviewId}/report`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: reportReason }),
    });
    if (res.ok) {
      setReportNote("Review reported to moderators.");
      setReportingReviewId(null);
    }
  }

  async function submitBooking(e: React.FormEvent) {
    e.preventDefault();
    setBookingErr(null);
    setBookingMsg(null);
    setBookingBusy(true);
    try {
      const res = await fetch(`/api/businesses/${businessId}/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomTypeId: roomTypeId || null,
          checkInDate,
          checkOutDate,
          guests: Number(guests) || 1,
          contactPhone,
          customerNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) setBookingErr(data.error || "Failed to submit booking request");
      else {
        setBookingMsg(
          "Booking request sent! Track business confirmation in My Bookings (no payment collected online)."
        );
        setCustomerNote("");
      }
    } finally {
      setBookingBusy(false);
    }
  }

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    setRevMsg(null);
    setRevBusy(true);
    try {
      const res = await fetch(`/api/businesses/${businessId}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating: Number(rating),
          title: revTitle,
          comment: revComment,
        }),
      });
      const data = await res.json();
      if (!res.ok) setRevMsg(data.error || "Could not post review");
      else {
        setRevTitle("");
        setRevComment("");
        router.refresh();
      }
    } finally {
      setRevBusy(false);
    }
  }

  async function submitOwnerReply(reviewId: string) {
    const reply = replyText[reviewId]?.trim();
    if (!reply) return;
    await fetch(`/api/reviews/${reviewId}/reply`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reply }),
    });
    router.refresh();
  }

  return (
    <VStack gap={6}>
      {/* Booking Request Card */}
      <Card className="p-5">
        <VStack gap={3}>
          <Heading level={3}>Request Booking / Availability</Heading>
          <Text size="xsm" color="secondary">
            Submit a booking request directly to the business. Confirmed only after business
            acceptance.
          </Text>

          {businessStatus !== "approved" ? (
            <Text size="sm" color="secondary">
              Booking requests open once the business is approved.
            </Text>
          ) : isOwner ? (
            <Link href="/dashboard/business">
              <Button variant="outline" className="w-full">
                Manage in Business Hub
              </Button>
            </Link>
          ) : !isAuthenticated ? (
            <Link href="/auth/sign-in">
              <Button className="w-full">Sign in to Request Booking</Button>
            </Link>
          ) : (
            <form onSubmit={submitBooking}>
              <VStack gap={3}>
                {roomTypes.length > 0 && (
                  <Selector
                    label="Room Category"
                    value={roomTypeId}
                    onChange={(val) => setRoomTypeId(val ?? "")}
                    options={roomTypes.map((r) => ({
                      value: r.id,
                      label: `${r.name} (₹${Math.round(r.indicativePricePaise / 100)}/night)`,
                    }))}
                  />
                )}
                <div className="grid gap-2 sm:grid-cols-2">
                  <TextInput
                    label="Check-in Date"
                    isRequired
                    value={checkInDate}
                    onChange={setCheckInDate}
                    placeholder="YYYY-MM-DD"
                  />
                  <TextInput
                    label="Check-out Date"
                    isRequired
                    value={checkOutDate}
                    onChange={setCheckOutDate}
                    placeholder="YYYY-MM-DD"
                  />
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <TextInput
                    label="Guests"
                    inputMode="numeric"
                    value={guests}
                    onChange={setGuests}
                  />
                  <TextInput
                    label="Phone"
                    isOptional
                    value={contactPhone}
                    onChange={setContactPhone}
                    placeholder="+91 98..."
                  />
                </div>
                <TextArea
                  label="Notes or Table/Stay Request"
                  isOptional
                  rows={2}
                  value={customerNote}
                  onChange={setCustomerNote}
                  placeholder="Any special requests or arrival time..."
                />
                {bookingErr && (
                  <Text size="xsm" className="rounded-lg bg-red-50 p-2 text-red-700">
                    {bookingErr}
                  </Text>
                )}
                {bookingMsg && (
                  <Text size="xsm" className="rounded-lg bg-emerald-50 p-2 text-emerald-800">
                    {bookingMsg}
                  </Text>
                )}
                <Button type="submit" className="w-full" isLoading={bookingBusy}>
                  Send Booking Request
                </Button>
              </VStack>
            </form>
          )}
        </VStack>
      </Card>

      {/* Reviews Section */}
      <Card className="p-5">
        <VStack gap={4}>
          <Heading level={3}>Guest Reviews ({reviews.length})</Heading>

          {isAuthenticated && !isOwner && businessStatus === "approved" && (
            <form onSubmit={handleReviewSubmit} className="border-b border-stone-100 pb-4">
              <VStack gap={3}>
                <div className="grid gap-2 sm:grid-cols-3">
                  <Selector
                    label="Rating"
                    value={rating}
                    onChange={(val) => setRating(val ?? "5")}
                    options={[
                      { value: "5", label: "5 ★ Excellent" },
                      { value: "4", label: "4 ★ Good" },
                      { value: "3", label: "3 ★ Average" },
                      { value: "2", label: "2 ★ Fair" },
                      { value: "1", label: "1 ★ Poor" },
                    ]}
                  />
                  <div className="sm:col-span-2">
                    <TextInput
                      label="Review Title"
                      isRequired
                      value={revTitle}
                      onChange={setRevTitle}
                      placeholder="Great mountain view & hospitality"
                    />
                  </div>
                </div>
                <TextArea
                  label="Your Review"
                  isRequired
                  rows={2}
                  value={revComment}
                  onChange={setRevComment}
                  placeholder="Share your experience..."
                />
                {revMsg && (
                  <Text size="xsm" className="text-red-700">
                    {revMsg}
                  </Text>
                )}
                <HStack hAlign="end">
                  <Button type="submit" size="sm" isLoading={revBusy}>
                    Post Review
                  </Button>
                </HStack>
              </VStack>
            </form>
          )}

          {reviews.length === 0 ? (
            <Text size="sm" color="secondary">
              No reviews yet.
            </Text>
          ) : (
            <VStack gap={3}>
              {reviews.map(({ review, authorName }) => (
                <div key={review.id} className="rounded-lg border border-stone-100 bg-stone-50 p-3">
                  <HStack hAlign="between" vAlign="center">
                    <Text weight="semibold" size="sm">
                      {review.title}
                    </Text>
                    <HStack gap={0.5} vAlign="center">
                      <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                      <Text size="xsm" weight="semibold">
                        {review.rating}/5
                      </Text>
                    </HStack>
                  </HStack>
                  <Text size="sm" color="secondary" className="mt-1">
                    {review.comment}
                  </Text>
                  <HStack hAlign="between" vAlign="center">
                    <Text size="xsm" color="secondary" className="mt-1">
                      By {authorName} · {new Date(review.createdAt).toLocaleDateString("en-IN")}
                    </Text>
                    {isAuthenticated && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setReportingReviewId((cur) => (cur === review.id ? null : review.id))
                        }
                      >
                        <Flag className="h-3 w-3" />
                        Report
                      </Button>
                    )}
                  </HStack>

                  {reportingReviewId === review.id && (
                    <HStack gap={2} className="mt-2">
                      <Selector
                        label="Reason"
                        isLabelHidden
                        value={reportReason}
                        onChange={(v) => setReportReason(v ?? "spam")}
                        options={[
                          { value: "spam", label: "Spam" },
                          { value: "abusive", label: "Abusive" },
                          { value: "fake", label: "Fake review" },
                          { value: "off_topic", label: "Off-topic" },
                        ]}
                      />
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => reportReviewSubmit(review.id)}
                      >
                        Submit
                      </Button>
                    </HStack>
                  )}
                  {reportNote && (
                    <Text size="xsm" className="mt-1 text-emerald-800">
                      {reportNote}
                    </Text>
                  )}

                  {review.ownerReply ? (
                    <div className="mt-2 rounded-md border-l-2 border-stone-400 bg-white p-2 text-xs text-stone-700">
                      <strong>Owner reply:</strong> {review.ownerReply}
                    </div>
                  ) : (
                    isOwner && (
                      <HStack gap={2} className="mt-2">
                        <div className="flex-1">
                          <TextInput
                            label="Reply"
                            isLabelHidden
                            value={replyText[review.id] ?? ""}
                            onChange={(val) =>
                              setReplyText((prev) => ({ ...prev, [review.id]: val }))
                            }
                            placeholder="Write an owner reply..."
                          />
                        </div>
                        <Button size="sm" variant="outline" onClick={() => submitOwnerReply(review.id)}>
                          Reply
                        </Button>
                      </HStack>
                    )
                  )}
                </div>
              ))}
            </VStack>
          )}
        </VStack>
      </Card>
    </VStack>
  );
}
