import { z } from "zod";

export const ACCOMMODATION_TYPES = ["private_room", "shared_room", "pg", "flat"] as const;
export const FURNISHING_STATUSES = ["furnished", "semi_furnished", "unfurnished"] as const;
export const GENDER_PREFERENCES = ["any", "male", "female", "coed"] as const;
export const BILLING_PERIODS = ["monthly", "weekly", "daily"] as const;
export const CONTACT_PREFERENCES = ["in_app", "phone", "whatsapp", "any"] as const;

export const propertyImageInputSchema = z.object({
  url: z.string().min(1, "Image URL is required"),
  fileKey: z.string().optional().nullable(),
  caption: z.string().max(160).optional().nullable(),
  isPrimary: z.boolean().default(false),
  displayOrder: z.number().int().min(0).default(0),
});

export const createPropertySchema = z.object({
  title: z.string().trim().min(5, "Title must be at least 5 characters").max(140),
  description: z.string().trim().min(20, "Description must be at least 20 characters").max(4000),
  accommodationType: z.enum(ACCOMMODATION_TYPES),
  furnishingStatus: z.enum(FURNISHING_STATUSES),
  genderPreference: z.enum(GENDER_PREFERENCES).default("any"),
  occupancy: z.coerce.number().int().min(1).max(20).default(1),
  rentRupees: z.coerce.number().int().min(500, "Rent must be at least ₹500").max(500000),
  depositRupees: z.coerce.number().int().min(0).max(2000000).default(0),
  otherChargesRupees: z.coerce.number().int().min(0).max(500000).default(0),
  billingPeriod: z.enum(BILLING_PERIODS).default("monthly"),
  availableFrom: z.string().optional().nullable(),
  houseRules: z.string().max(2000).optional().nullable(),
  contactPreference: z.enum(CONTACT_PREFERENCES).default("in_app"),
  cityId: z.string().uuid("Please select a valid city"),
  localityId: z.string().uuid().optional().nullable(),
  addressLine1: z.string().trim().min(4, "Address is required").max(250),
  addressLine2: z.string().trim().max(250).optional().nullable(),
  landmark: z.string().trim().max(160).optional().nullable(),
  postalCode: z.string().trim().max(12).optional().nullable(),
  showApproximateOnly: z.boolean().default(true),
  amenityIds: z.array(z.string().uuid()).default([]),
  images: z.array(propertyImageInputSchema).max(10).default([]),
  submitForReview: z.boolean().default(true),
});

export const updatePropertySchema = createPropertySchema.partial();

export const reportListingSchema = z.object({
  reason: z.enum(["fake", "misleading", "inappropriate", "already_rented", "scam", "other"]),
  details: z.string().trim().max(1000).optional(),
});

export const createEnquirySchema = z.object({
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(1500),
  moveInDate: z.string().optional().nullable(),
  contactPhone: z.string().trim().max(20).optional().nullable(),
});

export type CreatePropertyInput = z.infer<typeof createPropertySchema>;
export type UpdatePropertyInput = z.infer<typeof updatePropertySchema>;
