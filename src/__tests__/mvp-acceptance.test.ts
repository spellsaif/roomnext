import { beforeAll, describe, expect, it } from "vitest";
import { seedDemoData } from "@/db/seed-data";
import { getCitiesWithLocalities, getAllAmenities } from "@/modules/locations/service";
import {
  changePropertyStatusByOwner,
  createPropertyListing,
  getPropertyDetail,
  updatePropertyListing,
} from "@/modules/properties/service";
import { createPropertySchema } from "@/modules/properties/schemas";
import { searchProperties } from "@/modules/search/service";
import { submitEnquiry, updateEnquiryStatus, RateLimitError } from "@/modules/enquiries/service";
import { moderateListing } from "@/modules/moderation/service";
import { setUserRoles } from "@/modules/admin/service";
import { getAuditLogs } from "@/modules/admin/audit";
import { getUserNotifications } from "@/modules/notifications/service";
import { ROLE_SLUGS } from "@/modules/auth/rbac";
import { ForbiddenError } from "@/modules/auth/session";
import { clearRateLimitsForTest } from "@/lib/rate-limit";

describe("RoomNext MVP P0 Acceptance Criteria", () => {
  let cityId: string;
  let localityId: string;
  let amenityIds: string[];

  const ownerId = "seed-owner-1";
  const customerId = "seed-customer-1";
  const moderatorId = "seed-mod-1";
  const adminId = "seed-admin-1";

  beforeAll(async () => {
    clearRateLimitsForTest();
    await seedDemoData();
    const cities = await getCitiesWithLocalities();
    const amenities = await getAllAmenities();
    cityId = cities[0].id;
    localityId = cities[0].localities[0].id;
    amenityIds = amenities.slice(0, 2).map((a) => a.id);
  });

  it("validates required listing fields on the server", () => {
    const result = createPropertySchema.safeParse({
      title: "Hi",
      description: "Too short",
      accommodationType: "private_room",
      furnishingStatus: "furnished",
      rentRupees: 100, // below ₹500 min
      cityId: "not-a-uuid",
      addressLine1: "A",
    });
    expect(result.success).toBe(false);
  });

  it("creates listing as pending_review (never approved), enforces ownership on edit, and supports moderation + lifecycle", async () => {
    const parsed = createPropertySchema.parse({
      title: "Quiet Private Room in Tadong, Gangtok",
      description: "Clean private room with attached bathroom, Wi-Fi, and balcony.",
      accommodationType: "private_room",
      furnishingStatus: "furnished",
      genderPreference: "any",
      occupancy: 1,
      rentRupees: 14000,
      depositRupees: 14000,
      cityId,
      localityId,
      addressLine1: "42B Secret Street",
      showApproximateOnly: true,
      amenityIds,
      images: [{ url: "/uploads/test.jpg", isPrimary: true, displayOrder: 0 }],
      submitForReview: true,
    });

    const created = await createPropertyListing(ownerId, parsed);
    expect(created.status).toBe("pending_review");

    // Public viewer cannot see pending_review listing
    const publicBefore = await getPropertyDetail(created.id, customerId);
    expect(publicBefore).toBeNull();

    // Another user cannot edit owner's listing
    await expect(
      updatePropertyListing(customerId, created.id, { title: "Hacked Title" })
    ).rejects.toThrow(ForbiddenError);

    // Non-moderator cannot approve listing
    await expect(
      moderateListing({
        moderatorId: customerId,
        propertyId: created.id,
        decision: "approve",
      })
    ).rejects.toThrow(ForbiddenError);

    // Moderator approves listing -> creates audit log & notification
    const approved = await moderateListing({
      moderatorId,
      propertyId: created.id,
      decision: "approve",
    });
    expect(approved.status).toBe("approved");

    const logs = await getAuditLogs(10);
    expect(logs.some((l) => l.action === "listing.approve" && l.targetId === created.id)).toBe(
      true
    );

    const ownerNotifs = await getUserNotifications(ownerId);
    expect(ownerNotifs.some((n) => n.type === "listing_approved")).toBe(true);

    // Public viewer sees approved listing, with exact addressLine1 hidden
    const publicAfter = await getPropertyDetail(created.id, customerId);
    expect(publicAfter).not.toBeNull();
    expect(publicAfter!.location.addressLine1).toBeNull();

    // Owner sees full addressLine1
    const ownerView = await getPropertyDetail(created.id, ownerId);
    expect(ownerView!.location.addressLine1).toBe("42B Secret Street");

    // Search returns the newly approved listing
    const searchRes = await searchProperties({ q: "Quiet Private Room in Tadong, Gangtok" });
    expect(searchRes.items.some((p) => p.id === created.id)).toBe(true);

    // Owner can pause and reactivate back to approved
    const paused = await changePropertyStatusByOwner(ownerId, created.id, "paused");
    expect(paused.status).toBe("paused");

    const reactivated = await changePropertyStatusByOwner(ownerId, created.id, "reactivate");
    expect(reactivated.status).toBe("approved");
  });

  it("handles customer enquiries, owner-scoped updates, and rate limiting", async () => {
    clearRateLimitsForTest();
    const searchRes = await searchProperties({ limit: 1 });
    const targetListing = searchRes.items[0];
    expect(targetListing).toBeDefined();

    const enquiry = await submitEnquiry(customerId, targetListing.id, {
      message: "Hello, I would like to schedule a visit this weekend.",
      contactPhone: "+91 98111 22334",
    });
    expect(enquiry.customerId).toBe(customerId);
    expect(enquiry.ownerId).toBe(targetListing.ownerId);

    // Non-owner cannot update enquiry status
    await expect(
      updateEnquiryStatus(customerId, enquiry.id, "contacted")
    ).rejects.toThrow(ForbiddenError);

    // Owner can update enquiry status
    const updated = await updateEnquiryStatus(targetListing.ownerId, enquiry.id, "scheduled_visit");
    expect(updated.status).toBe("scheduled_visit");

    // Rate limiting triggers after 5 enquiries in window
    for (let i = 0; i < 4; i++) {
      await submitEnquiry(customerId, targetListing.id, {
        message: `Follow up enquiry number ${i + 2} for this room.`,
      });
    }
    await expect(
      submitEnquiry(customerId, targetListing.id, {
        message: "This 6th enquiry should be rate limited.",
      })
    ).rejects.toThrow(RateLimitError);
  });

  it("prevents staff from escalating or modifying their own roles", async () => {
    await expect(
      setUserRoles(adminId, adminId, [ROLE_SLUGS.SUPER_ADMIN])
    ).rejects.toThrow(ForbiddenError);
  });
});
