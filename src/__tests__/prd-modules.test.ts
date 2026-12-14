import { beforeAll, describe, expect, it } from "vitest";
import { seedDemoData } from "@/db/seed-data";
import { getCitiesWithLocalities } from "@/modules/locations/service";
import {
  addHotelRoomType,
  createBusinessProfile,
  getBusinessCategories,
  moderateBusiness,
  searchBusinesses,
} from "@/modules/businesses/service";
import { createBookingRequest, respondToBooking } from "@/modules/bookings/service";
import { replyToReview, reportReview, moderateReview, submitReview } from "@/modules/reviews/service";
import { recordPageView, getViewCountsForTargets } from "@/modules/analytics/service";
import { getPlatformSettings, updatePlatformSettings } from "@/modules/admin/settings";
import { createAdCampaign, getActiveAdsForPlacement, moderateAdCampaign } from "@/modules/advertising/service";
import { submitEnquiry } from "@/modules/enquiries/service";
import { getEnquiryThread, sendEnquiryMessage } from "@/modules/messaging/service";
import { searchProperties } from "@/modules/search/service";
import { ForbiddenError } from "@/modules/auth/session";
import { clearRateLimitsForTest } from "@/lib/rate-limit";

describe("RoomNext Full PRD Modules (Non-Payment)", () => {
  let cityId: string;
  let categoryId: string;

  const ownerId = "seed-owner-1";
  const customerId = "seed-customer-1";
  const moderatorId = "seed-mod-1";

  beforeAll(async () => {
    clearRateLimitsForTest();
    await seedDemoData();
    const [cities, categories] = await Promise.all([
      getCitiesWithLocalities(),
      getBusinessCategories(),
    ]);
    cityId = cities[0].id;
    categoryId = categories[0].id;
  });

  it("creates, moderates, adds room types, books, and reviews a hospitality business", async () => {
    const biz = await createBusinessProfile(ownerId, {
      categoryId,
      name: "Kanchenjunga Pine Hotel",
      description: "Boutique mountain hotel in Gangtok with valley views and warm hospitality.",
      cityId,
      addressLine1: "Upper Sichey Road",
    });
    expect(biz.status).toBe("pending_review");

    // Non-moderator cannot approve
    await expect(
      moderateBusiness({ moderatorId: customerId, businessId: biz.id, decision: "approve" })
    ).rejects.toThrow(ForbiddenError);

    // Moderator approves
    const approved = await moderateBusiness({
      moderatorId,
      businessId: biz.id,
      decision: "approve",
    });
    expect(approved.status).toBe("approved");

    const found = await searchBusinesses({ q: "Kanchenjunga Pine Hotel" });
    expect(found.some((b) => b.id === biz.id)).toBe(true);

    // Add room type
    const rt = await addHotelRoomType(ownerId, biz.id, {
      name: "Deluxe Suite",
      maxGuests: 2,
      indicativePriceRupees: 3200,
    });

    // Customer submits booking request
    const booking = await createBookingRequest(customerId, biz.id, {
      roomTypeId: rt.id,
      checkInDate: "2027-01-10",
      checkOutDate: "2027-01-12",
      guests: 2,
    });
    expect(booking.status).toBe("requested");

    // Non-owner cannot accept booking
    await expect(respondToBooking(customerId, booking.id, "accepted")).rejects.toThrow(ForbiddenError);

    // Owner accepts booking
    const accepted = await respondToBooking(ownerId, booking.id, "accepted", "Room confirmed!");
    expect(accepted.status).toBe("accepted");

    // Customer submits review & owner replies
    const review = await submitReview(customerId, biz.id, {
      rating: 5,
      title: "Peaceful stay",
      comment: "Wonderful view and very attentive staff.",
    });
    const replied = await replyToReview(ownerId, review.id, "Thank you for visiting!");
    expect(replied.ownerReply).toBe("Thank you for visiting!");
  });

  it("supports two-way in-app enquiry messaging scoped to participants", async () => {
    clearRateLimitsForTest();
    const res = await searchProperties({ limit: 1 });
    const prop = res.items[0];
    const enq = await submitEnquiry(customerId, prop.id, {
      message: "Hi, can I visit tomorrow afternoon?",
    });

    await sendEnquiryMessage(customerId, enq.id, "Looking forward to hearing back.");
    await sendEnquiryMessage(prop.ownerId, enq.id, "Sure, 4 PM works!");

    const thread = await getEnquiryThread(customerId, enq.id);
    expect(thread.length).toBe(2);

    // Outsider cannot read thread
    await expect(getEnquiryThread(moderatorId, enq.id)).rejects.toThrow(ForbiddenError);
  });

  it("serves local ad campaigns only after approval and within schedule", async () => {
    const start = new Date(Date.now() - 86400000).toISOString();
    const end = new Date(Date.now() + 86400000 * 7).toISOString();

    const { campaign } = await createAdCampaign(ownerId, {
      name: "MG Marg Cafe Promo",
      placement: "homepage_banner",
      targetCityId: cityId,
      startDate: start,
      endDate: end,
      headline: "Warm Coffee at MG Marg",
      body: "Visit our cozy cafe near the square.",
      destinationUrl: "https://example.com",
    });

    // Not served before approval
    const before = await getActiveAdsForPlacement("homepage_banner");
    expect(before.some((a) => a.campaign.id === campaign.id)).toBe(false);

    // Moderator/Admin approves
    await moderateAdCampaign({
      moderatorId: "seed-admin-1",
      campaignId: campaign.id,
      decision: "approve",
    });

    const after = await getActiveAdsForPlacement("homepage_banner");
    expect(after.some((a) => a.campaign.id === campaign.id)).toBe(true);
  });

  it("records deduplicated detail page views, supports review reporting/moderation, and updates platform settings", async () => {
    const res = await searchProperties({ limit: 1 });
    const prop = res.items[0];

    await recordPageView("property", prop.id, "viewer-1");
    await recordPageView("property", prop.id, "viewer-1"); // deduplicated
    await recordPageView("property", prop.id, "viewer-2");

    const counts = await getViewCountsForTargets("property", [prop.id]);
    expect(counts.get(prop.id)).toBe(2);

    // Report and hide a review
    const bizList = await searchBusinesses({ limit: 1 });
    const biz = bizList[0];
    const rev = await submitReview(customerId, biz.id, {
      rating: 2,
      title: "Suspicious review",
      comment: "Testing review moderation workflow.",
    });
    const rep = await reportReview(ownerId, rev.id, { reason: "spam" });
    expect(rep.status).toBe("open");

    const hidden = await moderateReview(moderatorId, rev.id, "hidden");
    expect(hidden.status).toBe("hidden");

    // Platform settings (non-admin rejected, admin succeeds)
    await expect(
      updatePlatformSettings(customerId, { enquiry_rate_limit_max: 10 })
    ).rejects.toThrow(ForbiddenError);

    const updatedSettings = await updatePlatformSettings("seed-admin-1", {
      enquiry_rate_limit_max: 8,
      site_announcement: "Welcome to RoomNext Sikkim!",
    });
    expect(updatedSettings.enquiry_rate_limit_max).toBe(8);
    const readBack = await getPlatformSettings();
    expect(readBack.site_announcement).toBe("Welcome to RoomNext Sikkim!");
  });
});
