"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ImagePlus, Star, Trash2 } from "lucide-react";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Selector } from "@astryxdesign/core/Selector";
import { TextArea } from "@astryxdesign/core/TextArea";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { HStack } from "@astryxdesign/core/HStack";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface CityOption {
  id: string;
  name: string;
  localities: { id: string; name: string; postalCode: string | null }[];
}

interface AmenityOption {
  id: string;
  slug: string;
  name: string;
}

interface ImageItem {
  url: string;
  fileKey?: string | null;
  caption?: string | null;
  isPrimary: boolean;
  displayOrder: number;
}

export interface ListingFormInitialData {
  id?: string;
  title: string;
  description: string;
  accommodationType: string;
  furnishingStatus: string;
  genderPreference: string;
  occupancy: number;
  rentRupees: number;
  depositRupees: number;
  otherChargesRupees: number;
  billingPeriod: string;
  houseRules: string;
  contactPreference: string;
  cityId: string;
  localityId: string;
  addressLine1: string;
  addressLine2: string;
  landmark: string;
  postalCode: string;
  showApproximateOnly: boolean;
  amenityIds: string[];
  images: ImageItem[];
}

export function ListingForm({
  cities,
  amenities,
  initialData,
}: {
  cities: CityOption[];
  amenities: AmenityOption[];
  initialData?: ListingFormInitialData;
}) {
  const router = useRouter();
  const isEditing = Boolean(initialData?.id);

  const [title, setTitle] = useState(initialData?.title ?? "");
  const [description, setDescription] = useState(initialData?.description ?? "");
  const [accommodationType, setAccommodationType] = useState(
    initialData?.accommodationType ?? "private_room"
  );
  const [furnishingStatus, setFurnishingStatus] = useState(
    initialData?.furnishingStatus ?? "furnished"
  );
  const [genderPreference, setGenderPreference] = useState(
    initialData?.genderPreference ?? "any"
  );
  const [occupancy, setOccupancy] = useState(String(initialData?.occupancy ?? 1));
  const [rentRupees, setRentRupees] = useState(String(initialData?.rentRupees ?? ""));
  const [depositRupees, setDepositRupees] = useState(String(initialData?.depositRupees ?? "0"));
  const [otherChargesRupees, setOtherChargesRupees] = useState(
    String(initialData?.otherChargesRupees ?? "0")
  );
  const [billingPeriod, setBillingPeriod] = useState(initialData?.billingPeriod ?? "monthly");
  const [houseRules, setHouseRules] = useState(initialData?.houseRules ?? "");
  const [contactPreference, setContactPreference] = useState(
    initialData?.contactPreference ?? "in_app"
  );

  const [cityId, setCityId] = useState(initialData?.cityId ?? cities[0]?.id ?? "");
  const [localityId, setLocalityId] = useState(initialData?.localityId ?? "");
  const [addressLine1, setAddressLine1] = useState(initialData?.addressLine1 ?? "");
  const [addressLine2, setAddressLine2] = useState(initialData?.addressLine2 ?? "");
  const [landmark, setLandmark] = useState(initialData?.landmark ?? "");
  const [postalCode, setPostalCode] = useState(initialData?.postalCode ?? "");
  const [showApproximateOnly, setShowApproximateOnly] = useState(
    initialData?.showApproximateOnly ?? true
  );

  const [selectedAmenities, setSelectedAmenities] = useState<string[]>(
    initialData?.amenityIds ?? []
  );
  const [images, setImages] = useState<ImageItem[]>(initialData?.images ?? []);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeCity = cities.find((c) => c.id === cityId);
  const localities = activeCity?.localities ?? [];

  function toggleAmenity(id: string) {
    setSelectedAmenities((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    setError(null);
    try {
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/upload", { method: "POST", body: fd });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Failed to upload image");
          break;
        }
        setImages((prev) => [
          ...prev,
          {
            url: data.url,
            fileKey: data.fileKey,
            isPrimary: prev.length === 0,
            displayOrder: prev.length,
          },
        ]);
      }
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  function moveImage(index: number, dir: -1 | 1) {
    const next = [...images];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setImages(next.map((img, i) => ({ ...img, displayOrder: i })));
  }

  function setPrimaryImage(index: number) {
    setImages((prev) => prev.map((img, i) => ({ ...img, isPrimary: i === index })));
  }

  function removeImage(index: number) {
    setImages((prev) => {
      const filtered = prev.filter((_, i) => i !== index);
      if (filtered.length > 0 && !filtered.some((img) => img.isPrimary)) {
        filtered[0].isPrimary = true;
      }
      return filtered.map((img, i) => ({ ...img, displayOrder: i }));
    });
  }

  async function handleSave(submitForReview: boolean) {
    setError(null);
    setSubmitting(true);
    try {
      const payload = {
        title,
        description,
        accommodationType,
        furnishingStatus,
        genderPreference,
        occupancy: Number(occupancy) || 1,
        rentRupees: Number(rentRupees),
        depositRupees: Number(depositRupees) || 0,
        otherChargesRupees: Number(otherChargesRupees) || 0,
        billingPeriod,
        houseRules: houseRules || null,
        contactPreference,
        cityId,
        localityId: localityId || null,
        addressLine1,
        addressLine2: addressLine2 || null,
        landmark: landmark || null,
        postalCode: postalCode || null,
        showApproximateOnly,
        amenityIds: selectedAmenities,
        images: images.map((img, idx) => ({ ...img, displayOrder: idx })),
        submitForReview,
      };

      const url = isEditing ? `/api/properties/${initialData!.id}` : "/api/properties";
      const method = isEditing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save listing");
      } else {
        router.push("/dashboard/owner");
        router.refresh();
      }
    } catch {
      setError("Network error while saving listing");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <VStack gap={6}>
      <Card className="p-6">
        <VStack gap={4}>
          <Heading level={2}>1. Basic Details</Heading>

          <TextInput
            label="Listing Title"
            isRequired
            value={title}
            onChange={(val) => setTitle(val)}
            placeholder="e.g. Sunlit Private Room near MG Marg"
          />

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Selector
              label="Accommodation Type"
              value={accommodationType}
              onChange={(val) => setAccommodationType(val ?? "private_room")}
              options={[
                { value: "private_room", label: "Private Room" },
                { value: "shared_room", label: "Shared Room" },
                { value: "pg", label: "PG / Hostel" },
                { value: "flat", label: "Flat / Apartment" },
              ]}
            />

            <Selector
              label="Furnishing"
              value={furnishingStatus}
              onChange={(val) => setFurnishingStatus(val ?? "furnished")}
              options={[
                { value: "furnished", label: "Fully Furnished" },
                { value: "semi_furnished", label: "Semi-Furnished" },
                { value: "unfurnished", label: "Unfurnished" },
              ]}
            />

            <Selector
              label="Gender Preference"
              value={genderPreference}
              onChange={(val) => setGenderPreference(val ?? "any")}
              options={[
                { value: "any", label: "Open to All" },
                { value: "male", label: "Boys / Male" },
                { value: "female", label: "Girls / Female" },
                { value: "coed", label: "Co-Ed" },
              ]}
            />

            <TextInput
              label="Occupancy"
              inputMode="numeric"
              value={occupancy}
              onChange={(val) => setOccupancy(val)}
            />
          </div>

          <TextArea
            label="Description"
            isRequired
            rows={4}
            value={description}
            onChange={(val) => setDescription(val)}
            placeholder="Describe the room size, ventilation, nearby transit, included services..."
          />
        </VStack>
      </Card>

      <Card className="p-6">
        <VStack gap={4}>
          <Heading level={2}>2. Rent &amp; Charges (INR)</Heading>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <TextInput
              label="Rent (₹)"
              isRequired
              inputMode="numeric"
              value={rentRupees}
              onChange={(val) => setRentRupees(val)}
              placeholder="15000"
            />
            <Selector
              label="Billing Period"
              value={billingPeriod}
              onChange={(val) => setBillingPeriod(val ?? "monthly")}
              options={[
                { value: "monthly", label: "Monthly" },
                { value: "weekly", label: "Weekly" },
                { value: "daily", label: "Daily" },
              ]}
            />
            <TextInput
              label="Security Deposit (₹)"
              inputMode="numeric"
              value={depositRupees}
              onChange={(val) => setDepositRupees(val)}
            />
            <TextInput
              label="Other Monthly Charges (₹)"
              inputMode="numeric"
              value={otherChargesRupees}
              onChange={(val) => setOtherChargesRupees(val)}
            />
          </div>
        </VStack>
      </Card>

      <Card className="p-6">
        <VStack gap={4}>
          <Heading level={2}>3. Location &amp; Contact</Heading>
          <div className="grid gap-4 sm:grid-cols-2">
            <Selector
              label="City"
              value={cityId}
              onChange={(val) => {
                setCityId(val ?? "");
                setLocalityId("");
              }}
              options={cities.map((c) => ({ value: c.id, label: c.name }))}
            />

            <Selector
              label="Locality"
              value={localityId}
              onChange={(val) => setLocalityId(val ?? "")}
              options={[
                { value: "", label: "Select locality" },
                ...localities.map((l) => ({ value: l.id, label: l.name })),
              ]}
            />

            <TextInput
              label="Street Address"
              isRequired
              value={addressLine1}
              onChange={(val) => setAddressLine1(val)}
              placeholder="House/Flat No, Street / Block"
            />

            <TextInput
              label="Address Line 2"
              isOptional
              value={addressLine2}
              onChange={(val) => setAddressLine2(val)}
              placeholder="Floor, Wing, or Society"
            />

            <TextInput
              label="Landmark"
              isOptional
              value={landmark}
              onChange={(val) => setLandmark(val)}
              placeholder="e.g. 3 mins walk from Deorali Taxi Stand"
            />

            <TextInput
              label="Postal Code"
              isOptional
              value={postalCode}
              onChange={(val) => setPostalCode(val)}
              placeholder="737101"
            />

            <Selector
              label="Contact Preference"
              value={contactPreference}
              onChange={(val) => setContactPreference(val ?? "in_app")}
              options={[
                { value: "in_app", label: "In-app Enquiries" },
                { value: "phone", label: "Phone" },
                { value: "whatsapp", label: "WhatsApp" },
                { value: "any", label: "Any Approved Method" },
              ]}
            />
          </div>

          <CheckboxInput
            label="Show approximate location publicly (hide exact street/house number until enquiry)"
            value={showApproximateOnly}
            onChange={(checked) => setShowApproximateOnly(checked)}
          />
        </VStack>
      </Card>

      <Card className="p-6">
        <VStack gap={4}>
          <Heading level={2}>4. Amenities &amp; House Rules</Heading>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {amenities.map((am) => (
              <CheckboxInput
                key={am.id}
                label={am.name}
                value={selectedAmenities.includes(am.id)}
                onChange={() => toggleAmenity(am.id)}
              />
            ))}
          </div>

          <TextArea
            label="House Rules & Restrictions"
            isOptional
            rows={3}
            value={houseRules}
            onChange={(val) => setHouseRules(val)}
            placeholder="e.g. Visitor timings, smoking/pets policy, notice period..."
          />
        </VStack>
      </Card>

      <Card className="p-6">
        <VStack gap={4}>
          <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
            <VStack gap={0.5}>
              <Heading level={2}>5. Photos</Heading>
              <Text size="xsm" color="secondary">
                JPEG, PNG, or WebP up to 5 MB each. Reorder or mark a primary cover image.
              </Text>
            </VStack>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-sm font-medium text-stone-800 hover:bg-stone-50">
              <ImagePlus className="h-4 w-4 text-emerald-700" />
              {uploading ? "Uploading..." : "Upload Photos"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                disabled={uploading}
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </HStack>

          {images.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {images.map((img, idx) => (
                <div
                  key={`${img.url}-${idx}`}
                  className="overflow-hidden rounded-xl border border-stone-200 bg-stone-50"
                >
                  <div className="relative aspect-[16/10] bg-stone-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.url} alt="" className="h-full w-full object-cover" />
                    {img.isPrimary && (
                      <span className="absolute left-2 top-2 rounded-full bg-emerald-700 px-2 py-0.5 text-[10px] font-semibold text-white">
                        Primary
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-1 p-2">
                    <div className="flex gap-1">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => moveImage(idx, -1)}
                        disabled={idx === 0}
                        title="Move left"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => moveImage(idx, 1)}
                        disabled={idx === images.length - 1}
                        title="Move right"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => setPrimaryImage(idx)}
                        title="Set as primary"
                      >
                        <Star
                          className={`h-3.5 w-3.5 ${
                            img.isPrimary ? "fill-emerald-600 text-emerald-600" : ""
                          }`}
                        />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => removeImage(idx)}
                        title="Remove"
                      >
                        <Trash2 className="h-3.5 w-3.5 text-red-600" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </VStack>
      </Card>

      {error && (
        <Text size="sm" className="rounded-xl border border-red-200 bg-red-50 p-4 font-medium text-red-700">
          {error}
        </Text>
      )}

      <HStack gap={3} hAlign="end" wrap="wrap">
        <Button
          type="button"
          variant="outline"
          isLoading={submitting}
          onClick={() => handleSave(false)}
        >
          Save as Draft
        </Button>
        <Button
          type="button"
          isLoading={submitting}
          onClick={() => handleSave(true)}
        >
          {submitting ? "Submitting..." : "Submit for Review"}
        </Button>
      </HStack>
    </VStack>
  );
}
