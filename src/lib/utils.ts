import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatINR(paise: number): string {
  const rupees = Math.round(paise / 100);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(rupees);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

export const ACCOMMODATION_LABELS: Record<string, string> = {
  private_room: "Private Room",
  shared_room: "Shared Room",
  pg: "PG / Hostel",
  flat: "Flat / Apartment",
};

export const FURNISHING_LABELS: Record<string, string> = {
  furnished: "Fully Furnished",
  semi_furnished: "Semi-Furnished",
  unfurnished: "Unfurnished",
};

export const GENDER_LABELS: Record<string, string> = {
  any: "Any / Open to All",
  male: "Boys / Male",
  female: "Girls / Female",
  coed: "Co-Ed",
};

export const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  pending_review: "Pending Review",
  approved: "Live / Approved",
  rejected: "Rejected",
  changes_requested: "Changes Requested",
  paused: "Paused",
  rented: "Rented / Unavailable",
};
