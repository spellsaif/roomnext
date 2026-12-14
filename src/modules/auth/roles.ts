export const ROLE_SLUGS = {
  CUSTOMER: "customer",
  ROOM_OWNER: "room_owner",
  BUSINESS_OWNER: "business_owner",
  BUSINESS_STAFF: "business_staff",
  MODERATOR: "moderator",
  SUPPORT_AGENT: "support_agent",
  AD_MANAGER: "ad_manager",
  FINANCE_MANAGER: "finance_manager",
  SUPER_ADMIN: "super_admin",
} as const;

export type RoleSlug = (typeof ROLE_SLUGS)[keyof typeof ROLE_SLUGS];

export const PERMISSION_SLUGS = {
  LISTING_CREATE: "listing.create",
  LISTING_EDIT_OWN: "listing.edit_own",
  LISTING_REVIEW: "listing.review",
  REPORT_REVIEW: "report.review",
  ENQUIRY_CREATE: "enquiry.create",
  ENQUIRY_MANAGE_OWN: "enquiry.manage_own",
  BUSINESS_CREATE: "business.create",
  BUSINESS_REVIEW: "business.review",
  CAMPAIGN_APPROVE: "campaign.approve",
  REVIEW_MODERATE: "review.moderate",
  SUPPORT_MANAGE: "support.manage",
  USER_MANAGE: "user.manage",
  ROLE_ASSIGN: "role.assign",
  AUDIT_VIEW: "audit.view",
  ADMIN_OVERVIEW: "admin.overview",
} as const;

export type PermissionSlug = (typeof PERMISSION_SLUGS)[keyof typeof PERMISSION_SLUGS];
