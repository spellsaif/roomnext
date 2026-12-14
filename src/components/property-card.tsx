import Link from "next/link";
import { MapPin, Sparkles, Users } from "lucide-react";
import { ACCOMMODATION_LABELS, formatINR, FURNISHING_LABELS, GENDER_LABELS } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export interface PropertyCardProps {
  id: string;
  slug: string;
  title: string;
  rentPaise: number;
  billingPeriod: string;
  accommodationType: string;
  furnishingStatus: string;
  genderPreference: string;
  cityName: string;
  localityName?: string | null;
  landmark?: string | null;
  primaryImageUrl?: string | null;
  isFeatured?: boolean;
  amenities?: { name: string; slug: string }[];
}

export function PropertyCard({
  slug,
  title,
  rentPaise,
  billingPeriod,
  accommodationType,
  furnishingStatus,
  genderPreference,
  cityName,
  localityName,
  landmark,
  primaryImageUrl,
  isFeatured,
  amenities = [],
}: PropertyCardProps) {
  return (
    <Link
      href={`/rooms/${slug}`}
      className="group block overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-stone-300 hover:shadow-xl"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-stone-100">
        {primaryImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={primaryImageUrl}
            alt={title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-stone-100 to-stone-200 text-sm text-stone-400">
            No photo uploaded
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/45 to-transparent" />

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-stone-800 shadow-xs backdrop-blur-xs">
            {ACCOMMODATION_LABELS[accommodationType] ?? accommodationType}
          </span>
          {isFeatured && (
            <Badge variant="featured" className="shadow-xs">
              <Sparkles className="h-3 w-3" />
              Promoted
            </Badge>
          )}
        </div>

        <div className="absolute bottom-3 left-3 rounded-xl bg-white/95 px-3 py-1.5 text-sm font-bold text-[#1B4332] shadow-md backdrop-blur-xs">
          {formatINR(rentPaise)}
          <span className="text-xs font-normal text-stone-500">
            /{billingPeriod === "monthly" ? "mo" : billingPeriod}
          </span>
        </div>
      </div>

      <div className="p-4">
        <h3 className="line-clamp-1 text-base font-semibold text-stone-900 transition-colors group-hover:text-[#1B4332]">
          {title}
        </h3>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-stone-600">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#2D6A4F]" />
          <span className="line-clamp-1">
            {localityName ? `${localityName}, ` : ""}
            {cityName}
            {landmark ? ` · ${landmark}` : ""}
          </span>
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-stone-600">
          <span className="rounded-md bg-stone-100 px-2 py-0.5 font-medium">
            {FURNISHING_LABELS[furnishingStatus] ?? furnishingStatus}
          </span>
          <span className="inline-flex items-center gap-1 rounded-md bg-[#ECFDF5] px-2 py-0.5 font-medium text-[#1B4332]">
            <Users className="h-3 w-3" />
            {GENDER_LABELS[genderPreference] ?? genderPreference}
          </span>
        </div>

        {amenities.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1 border-t border-stone-100 pt-2.5">
            {amenities.slice(0, 3).map((a) => (
              <span
                key={a.slug}
                className="text-xs text-stone-500 after:ml-1 after:content-['·'] last:after:content-none"
              >
                {a.name}
              </span>
            ))}
            {amenities.length > 3 && (
              <span className="text-xs text-stone-400">+{amenities.length - 3} more</span>
            )}
          </div>
        )}
      </div>
    </Link>
  );
}
