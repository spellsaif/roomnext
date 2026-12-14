"use client";

import { useState } from "react";
import Link from "next/link";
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
import { STATUS_LABELS } from "@/lib/utils";

interface CategoryOption {
  id: string;
  slug: string;
  name: string;
}

interface CityOption {
  id: string;
  name: string;
  localities: { id: string; name: string }[];
}

interface OwnedBusiness {
  business: {
    id: string;
    name: string;
    slug: string;
    status: string;
    rejectionReason: string | null;
  };
  categoryName: string;
  cityName: string;
}

export function BusinessHubClient({
  categories,
  cities,
  ownedBusinesses,
  bookingRequests,
}: {
  categories: CategoryOption[];
  cities: CityOption[];
  ownedBusinesses: OwnedBusiness[];
  bookingRequests: {
    businessName: string;
    booking: {
      id: string;
      checkInDate: string | Date;
      checkOutDate: string | Date;
      guests: number;
      status: string;
      customerNote: string | null;
      contactPhone: string | null;
    };
    customerName: string;
    customerEmail: string;
    roomTypeName: string | null;
  }[];
}) {
  const router = useRouter();
  const [showCreate, setShowCreate] = useState(ownedBusinesses.length === 0);

  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [cityId, setCityId] = useState(cities[0]?.id ?? "");
  const [localityId, setLocalityId] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [openingHours, setOpeningHours] = useState("");
  const [menuOrServices, setMenuOrServices] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageKey, setImageKey] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // Quick add room type / offer / event for selected business
  const [activeBizId, setActiveBizId] = useState(ownedBusinesses[0]?.business.id ?? "");
  const [rtName, setRtName] = useState("");
  const [rtPrice, setRtPrice] = useState("");
  const [offerTitle, setOfferTitle] = useState("");
  const [offerDesc, setOfferDesc] = useState("");
  const [offerCode, setOfferCode] = useState("");
  const [bookingNote, setBookingNote] = useState<Record<string, string>>({});

  const activeCity = cities.find((c) => c.id === cityId);

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok) {
        setImageUrl(data.url);
        setImageKey(data.fileKey);
      } else {
        setErr(data.error || "Upload failed");
      }
    } finally {
      setUploading(false);
    }
  }

  async function createBusiness(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setSaving(true);
    try {
      const res = await fetch("/api/businesses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId,
          name,
          description,
          cityId,
          localityId: localityId || null,
          addressLine1,
          contactPhone,
          openingHours,
          menuOrServices,
          images: imageUrl ? [{ url: imageUrl, fileKey: imageKey, isCover: true }] : [],
        }),
      });
      const data = await res.json();
      if (!res.ok) setErr(data.error || "Could not create business");
      else {
        setShowCreate(false);
        setName("");
        setDescription("");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function addRoomType(e: React.FormEvent) {
    e.preventDefault();
    if (!activeBizId) return;
    await fetch(`/api/businesses/${activeBizId}/rooms`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: rtName,
        maxGuests: 2,
        indicativePriceRupees: Number(rtPrice) || 1500,
      }),
    });
    setRtName("");
    setRtPrice("");
    router.refresh();
  }

  async function addOffer(e: React.FormEvent) {
    e.preventDefault();
    if (!activeBizId) return;
    await fetch(`/api/businesses/${activeBizId}/offers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: offerTitle,
        description: offerDesc,
        promoCode: offerCode || undefined,
      }),
    });
    setOfferTitle("");
    setOfferDesc("");
    setOfferCode("");
    router.refresh();
  }

  async function respondBooking(
    bookingId: string,
    status: "accepted" | "declined" | "change_proposed"
  ) {
    await fetch(`/api/bookings/${bookingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, responseNote: bookingNote[bookingId] || undefined }),
    });
    router.refresh();
  }

  return (
    <VStack gap={6}>
      <HStack hAlign="between" vAlign="center" wrap="wrap" gap={3}>
        <Heading level={2}>Your Hospitality Businesses ({ownedBusinesses.length})</Heading>
        <Button onClick={() => setShowCreate((v) => !v)}>
          {showCreate ? "Hide Registration Form" : "+ Register Business"}
        </Button>
      </HStack>

      {showCreate && (
        <Card className="p-6">
          <form onSubmit={createBusiness}>
            <VStack gap={4}>
              <Heading level={3}>Register Hotel, Motel, Lounge, or Homestay</Heading>
              <div className="grid gap-4 sm:grid-cols-2">
                <Selector
                  label="Category"
                  value={categoryId}
                  onChange={(v) => setCategoryId(v ?? "")}
                  options={categories.map((c) => ({ value: c.id, label: c.name }))}
                />
                <TextInput
                  label="Business Name"
                  isRequired
                  value={name}
                  onChange={setName}
                  placeholder="e.g. Summit Pine Hotel & Lounge"
                />
                <Selector
                  label="Sikkim Town / City"
                  value={cityId}
                  onChange={(v) => {
                    setCityId(v ?? "");
                    setLocalityId("");
                  }}
                  options={cities.map((c) => ({ value: c.id, label: c.name }))}
                />
                <Selector
                  label="Locality"
                  value={localityId}
                  onChange={(v) => setLocalityId(v ?? "")}
                  options={[
                    { value: "", label: "Select locality" },
                    ...(activeCity?.localities ?? []).map((l) => ({ value: l.id, label: l.name })),
                  ]}
                />
                <TextInput
                  label="Street Address"
                  isRequired
                  value={addressLine1}
                  onChange={setAddressLine1}
                  placeholder="MG Marg / Tadong Main Road"
                />
                <TextInput
                  label="Contact Phone"
                  isOptional
                  value={contactPhone}
                  onChange={setContactPhone}
                  placeholder="+91 98..."
                />
                <TextInput
                  label="Opening Hours"
                  isOptional
                  value={openingHours}
                  onChange={setOpeningHours}
                  placeholder="Check-in 12 PM / Open 9 AM - 11 PM"
                />
              </div>

              <TextArea
                label="Description"
                isRequired
                rows={3}
                value={description}
                onChange={setDescription}
                placeholder="Describe your hospitality business, ambiance, views, and guest experience..."
              />

              <TextArea
                label="Menu or Services (Optional)"
                isOptional
                rows={2}
                value={menuOrServices}
                onChange={setMenuOrServices}
                placeholder="For lounges or cafes: signature dishes, drinks, live music, etc."
              />

              <HStack gap={3} vAlign="center">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium">
                  <ImagePlus className="h-4 w-4" />
                  {uploading ? "Uploading..." : "Upload Cover Photo"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
                {imageUrl && (
                  <Text size="xsm" color="secondary">
                    Cover photo attached
                  </Text>
                )}
              </HStack>

              {err && <Text size="sm" className="text-red-700">{err}</Text>}

              <HStack hAlign="end">
                <Button type="submit" isLoading={saving}>
                  Submit Business for Review
                </Button>
              </HStack>
            </VStack>
          </form>
        </Card>
      )}

      {ownedBusinesses.length > 0 && (
        <VStack gap={4}>
          {ownedBusinesses.map(({ business, categoryName, cityName }) => (
            <Card key={business.id} className="p-5">
              <HStack hAlign="between" vAlign="center" wrap="wrap" gap={3}>
                <VStack gap={0.5}>
                  <HStack gap={2} vAlign="center">
                    <Heading level={3}>{business.name}</Heading>
                    <Badge>{categoryName}</Badge>
                    <Badge variant={business.status === "approved" ? "success" : "warning"}>
                      {STATUS_LABELS[business.status] ?? business.status}
                    </Badge>
                  </HStack>
                  <Text size="sm" color="secondary">
                    {cityName}
                  </Text>
                  {business.rejectionReason && (
                    <Text size="xsm" className="text-amber-800">
                      Moderator note: {business.rejectionReason}
                    </Text>
                  )}
                </VStack>
                <HStack gap={2}>
                  <Link href={`/businesses/${business.slug}`}>
                    <Button size="sm" variant="outline">
                      View Profile
                    </Button>
                  </Link>
                  <Button
                    size="sm"
                    variant={activeBizId === business.id ? "default" : "secondary"}
                    onClick={() => setActiveBizId(business.id)}
                  >
                    Manage Rooms &amp; Offers
                  </Button>
                </HStack>
              </HStack>
            </Card>
          ))}

          {activeBizId && (
            <div className="grid gap-4 md:grid-cols-2">
              <Card className="p-5">
                <form onSubmit={addRoomType}>
                  <VStack gap={3}>
                    <Heading level={3}>Add Hotel / Stay Room Category</Heading>
                    <TextInput
                      label="Room Category Name"
                      isRequired
                      value={rtName}
                      onChange={setRtName}
                      placeholder="Deluxe Mountain View Room"
                    />
                    <TextInput
                      label="Indicative Price per Night (₹)"
                      isRequired
                      inputMode="numeric"
                      value={rtPrice}
                      onChange={setRtPrice}
                      placeholder="2800"
                    />
                    <Button type="submit" size="sm">
                      Add Room Type
                    </Button>
                  </VStack>
                </form>
              </Card>

              <Card className="p-5">
                <form onSubmit={addOffer}>
                  <VStack gap={3}>
                    <Heading level={3}>Add Promotional Offer</Heading>
                    <TextInput
                      label="Offer Title"
                      isRequired
                      value={offerTitle}
                      onChange={setOfferTitle}
                      placeholder="20% Off Weekend Stays"
                    />
                    <TextInput
                      label="Promo Code"
                      isOptional
                      value={offerCode}
                      onChange={setOfferCode}
                      placeholder="SIKKIM20"
                    />
                    <TextArea
                      label="Offer Details"
                      isRequired
                      rows={2}
                      value={offerDesc}
                      onChange={setOfferDesc}
                      placeholder="Valid for direct bookings..."
                    />
                    <Button type="submit" size="sm">
                      Publish Offer
                    </Button>
                  </VStack>
                </form>
              </Card>
            </div>
          )}
        </VStack>
      )}

      {/* Booking Requests */}
      <VStack gap={3}>
        <Heading level={2}>Incoming Booking Requests ({bookingRequests.length})</Heading>
        {bookingRequests.length === 0 ? (
          <Card className="p-8 text-center">
            <Text color="secondary">No booking requests received yet.</Text>
          </Card>
        ) : (
          bookingRequests.map(
            ({ businessName, booking, customerName, customerEmail, roomTypeName }) => (
              <Card key={booking.id} className="p-5">
                <VStack gap={3}>
                  <HStack hAlign="between" vAlign="center" wrap="wrap">
                    <VStack gap={0.5}>
                      <Heading level={3}>
                        {businessName} {roomTypeName ? `— ${roomTypeName}` : ""}
                      </Heading>
                      <Text size="sm" color="secondary">
                        Guest: {customerName} ({customerEmail})
                        {booking.contactPhone ? ` · ${booking.contactPhone}` : ""}
                      </Text>
                      <Text size="xsm" color="secondary">
                        {new Date(booking.checkInDate).toLocaleDateString("en-IN")} →{" "}
                        {new Date(booking.checkOutDate).toLocaleDateString("en-IN")} ·{" "}
                        {booking.guests} guests
                      </Text>
                    </VStack>
                    <Badge
                      variant={
                        booking.status === "accepted"
                          ? "success"
                          : booking.status === "declined"
                            ? "danger"
                            : "warning"
                      }
                    >
                      {booking.status.replace("_", " ")}
                    </Badge>
                  </HStack>

                  {booking.customerNote && (
                    <Text size="sm" className="rounded-lg bg-stone-50 p-2.5">
                      {booking.customerNote}
                    </Text>
                  )}

                  {booking.status === "requested" && (
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                      <div className="flex-1">
                        <TextInput
                          label="Response Note"
                          isLabelHidden
                          value={bookingNote[booking.id] ?? ""}
                          onChange={(v) =>
                            setBookingNote((prev) => ({ ...prev, [booking.id]: v }))
                          }
                          placeholder="Optional message to guest..."
                        />
                      </div>
                      <HStack gap={2}>
                        <Button size="sm" onClick={() => respondBooking(booking.id, "accepted")}>
                          Accept
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => respondBooking(booking.id, "change_proposed")}
                        >
                          Propose Change
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => respondBooking(booking.id, "declined")}
                        >
                          Decline
                        </Button>
                      </HStack>
                    </div>
                  )}
                </VStack>
              </Card>
            )
          )
        )}
      </VStack>
    </VStack>
  );
}
