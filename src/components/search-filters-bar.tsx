"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Selector } from "@astryxdesign/core/Selector";
import { HStack } from "@astryxdesign/core/HStack";
import { VStack } from "@astryxdesign/core/VStack";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface CityOption {
  id: string;
  name: string;
  slug: string;
  localities: { id: string; name: string; slug: string }[];
}

interface AmenityOption {
  id: string;
  slug: string;
  name: string;
}

export function SearchFiltersBar({
  cities,
  amenities,
}: {
  cities: CityOption[];
  amenities: AmenityOption[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [city, setCity] = useState(searchParams.get("city") ?? "");
  const [locality, setLocality] = useState(searchParams.get("locality") ?? "");
  const [type, setType] = useState(searchParams.get("type") ?? "");
  const [furnishing, setFurnishing] = useState(searchParams.get("furnishing") ?? "");
  const [gender, setGender] = useState(searchParams.get("gender") ?? "");
  const [minRent, setMinRent] = useState(searchParams.get("minRent") ?? "");
  const [maxRent, setMaxRent] = useState(searchParams.get("maxRent") ?? "");
  const [sort, setSort] = useState(searchParams.get("sort") ?? "newest");
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>(
    searchParams.get("amenities")?.split(",").filter(Boolean) ?? []
  );

  const activeCity = cities.find((c) => c.slug === city || c.id === city);
  const localityOptions = activeCity?.localities ?? [];

  function applyFilters(e?: React.FormEvent) {
    e?.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (city) params.set("city", city);
    if (locality) params.set("locality", locality);
    if (type) params.set("type", type);
    if (furnishing) params.set("furnishing", furnishing);
    if (gender) params.set("gender", gender);
    if (minRent) params.set("minRent", minRent);
    if (maxRent) params.set("maxRent", maxRent);
    if (sort && sort !== "newest") params.set("sort", sort);
    if (selectedAmenities.length > 0) params.set("amenities", selectedAmenities.join(","));

    router.push(`/search?${params.toString()}`);
  }

  function resetFilters() {
    setQ("");
    setCity("");
    setLocality("");
    setType("");
    setFurnishing("");
    setGender("");
    setMinRent("");
    setMaxRent("");
    setSort("newest");
    setSelectedAmenities([]);
    router.push("/search");
  }

  function toggleAmenity(slug: string) {
    setSelectedAmenities((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  }

  return (
    <Card className="p-4">
      <form onSubmit={applyFilters}>
        <VStack gap={4}>
          <HStack hAlign="between" vAlign="center" className="border-b border-stone-100 pb-3">
            <HStack gap={2} vAlign="center">
              <SlidersHorizontal className="h-4 w-4 text-emerald-700" />
              <Text weight="semibold" size="sm">
                Filter Rooms
              </Text>
            </HStack>
            <Button type="button" variant="ghost" size="sm" onClick={resetFilters}>
              <X className="h-3.5 w-3.5" />
              Reset all
            </Button>
          </HStack>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <TextInput
              label="Keyword"
              isLabelHidden
              startIcon="search"
              value={q}
              onChange={(val) => setQ(val)}
              placeholder="Search keyword or landmark"
              hasClear
            />

            <Selector
              label="City"
              isLabelHidden
              value={city}
              onChange={(val) => {
                setCity(val ?? "");
                setLocality("");
              }}
              options={[
                { value: "", label: "All Cities" },
                ...cities.map((c) => ({ value: c.slug, label: c.name })),
              ]}
            />

            <Selector
              label="Locality"
              isLabelHidden
              isDisabled={!city}
              value={locality}
              onChange={(val) => setLocality(val ?? "")}
              options={[
                { value: "", label: "All Localities" },
                ...localityOptions.map((l) => ({ value: l.slug, label: l.name })),
              ]}
            />

            <Selector
              label="Accommodation Type"
              isLabelHidden
              value={type}
              onChange={(val) => setType(val ?? "")}
              options={[
                { value: "", label: "All Types" },
                { value: "private_room", label: "Private Room" },
                { value: "shared_room", label: "Shared Room" },
                { value: "pg", label: "PG / Hostel" },
                { value: "flat", label: "Flat / Apartment" },
              ]}
            />

            <Selector
              label="Furnishing"
              isLabelHidden
              value={furnishing}
              onChange={(val) => setFurnishing(val ?? "")}
              options={[
                { value: "", label: "Any Furnishing" },
                { value: "furnished", label: "Fully Furnished" },
                { value: "semi_furnished", label: "Semi-Furnished" },
                { value: "unfurnished", label: "Unfurnished" },
              ]}
            />

            <Selector
              label="Gender Preference"
              isLabelHidden
              value={gender}
              onChange={(val) => setGender(val ?? "")}
              options={[
                { value: "", label: "Any Gender" },
                { value: "any", label: "Open to All" },
                { value: "male", label: "Boys / Male" },
                { value: "female", label: "Girls / Female" },
                { value: "coed", label: "Co-Ed" },
              ]}
            />

            <div className="grid grid-cols-2 gap-2">
              <TextInput
                label="Min Rent"
                isLabelHidden
                inputMode="numeric"
                value={minRent}
                onChange={(val) => setMinRent(val)}
                placeholder="Min ₹"
              />
              <TextInput
                label="Max Rent"
                isLabelHidden
                inputMode="numeric"
                value={maxRent}
                onChange={(val) => setMaxRent(val)}
                placeholder="Max ₹"
              />
            </div>

            <Selector
              label="Sort by"
              isLabelHidden
              value={sort}
              onChange={(val) => setSort(val ?? "newest")}
              options={[
                { value: "newest", label: "Sort: Newest" },
                { value: "price_asc", label: "Sort: Rent Low to High" },
                { value: "price_desc", label: "Sort: Rent High to Low" },
              ]}
            />
          </div>

          <HStack gap={1.5} wrap="wrap" vAlign="center">
            <Text size="xsm" color="secondary" weight="medium">
              Amenities:
            </Text>
            {amenities.map((am) => {
              const active = selectedAmenities.includes(am.slug);
              return (
                <Button
                  key={am.id}
                  type="button"
                  size="sm"
                  variant={active ? "default" : "secondary"}
                  onClick={() => toggleAmenity(am.slug)}
                >
                  {am.name}
                </Button>
              );
            })}
          </HStack>

          <HStack hAlign="end">
            <Button type="submit">Apply Filters</Button>
          </HStack>
        </VStack>
      </form>
    </Card>
  );
}
