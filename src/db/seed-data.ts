import { eq, inArray, ne } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import { db } from "./index";
import { ensureSchema } from "./bootstrap";
import {
  accounts,
  amenities,
  businessCategories,
  cities,
  countries,
  localities,
  locations,
  permissions,
  properties,
  propertyAmenities,
  propertyImages,
  rolePermissions,
  roles,
  states,
  users,
} from "./schema";
import {
  assignRoleToUser,
  PERMISSION_SLUGS,
  ROLE_PERMISSION_MAP,
  ROLE_SLUGS,
  type RoleSlug,
} from "@/modules/auth/rbac";

let baseSeeded = false;

export async function seedBaseData(): Promise<void> {
  if (baseSeeded) return;
  await ensureSchema();

  // 1. Seed Roles
  const roleDefs: { slug: RoleSlug; name: string; description: string }[] = [
    { slug: ROLE_SLUGS.CUSTOMER, name: "Customer", description: "Search, save, and enquire on rooms" },
    { slug: ROLE_SLUGS.ROOM_OWNER, name: "Room Owner", description: "Publish and manage room listings" },
    { slug: ROLE_SLUGS.BUSINESS_OWNER, name: "Business Owner", description: "Manage hospitality business profile" },
    { slug: ROLE_SLUGS.BUSINESS_STAFF, name: "Business Staff", description: "Scoped staff access for a business" },
    { slug: ROLE_SLUGS.MODERATOR, name: "Moderator", description: "Review listings and user reports" },
    { slug: ROLE_SLUGS.SUPPORT_AGENT, name: "Support Agent", description: "Handle customer support & reports" },
    { slug: ROLE_SLUGS.AD_MANAGER, name: "Advertisement Manager", description: "Manage ad campaigns" },
    { slug: ROLE_SLUGS.FINANCE_MANAGER, name: "Finance Manager", description: "Manage payments & refunds" },
    { slug: ROLE_SLUGS.SUPER_ADMIN, name: "Super Admin", description: "Full platform administration" },
  ];

  for (const r of roleDefs) {
    await db.insert(roles).values(r).onConflictDoNothing();
  }

  // 2. Seed Permissions
  const permDefs = [
    { slug: PERMISSION_SLUGS.LISTING_CREATE, description: "Create room listings" },
    { slug: PERMISSION_SLUGS.LISTING_EDIT_OWN, description: "Edit owned room listings" },
    { slug: PERMISSION_SLUGS.LISTING_REVIEW, description: "Approve or reject room listings" },
    { slug: PERMISSION_SLUGS.REPORT_REVIEW, description: "Review and resolve listing reports" },
    { slug: PERMISSION_SLUGS.ENQUIRY_CREATE, description: "Submit enquiries on listings" },
    { slug: PERMISSION_SLUGS.ENQUIRY_MANAGE_OWN, description: "Manage enquiries on owned listings" },
    { slug: PERMISSION_SLUGS.BUSINESS_CREATE, description: "Create and manage hospitality businesses" },
    { slug: PERMISSION_SLUGS.BUSINESS_REVIEW, description: "Approve or reject business profiles" },
    { slug: PERMISSION_SLUGS.CAMPAIGN_APPROVE, description: "Approve or reject local ad campaigns" },
    { slug: PERMISSION_SLUGS.REVIEW_MODERATE, description: "Hide or restore customer reviews" },
    { slug: PERMISSION_SLUGS.SUPPORT_MANAGE, description: "Manage customer support tickets" },
    { slug: PERMISSION_SLUGS.USER_MANAGE, description: "Search and suspend/activate users" },
    { slug: PERMISSION_SLUGS.ROLE_ASSIGN, description: "Assign and revoke user roles" },
    { slug: PERMISSION_SLUGS.AUDIT_VIEW, description: "View platform audit logs" },
    { slug: PERMISSION_SLUGS.ADMIN_OVERVIEW, description: "View admin overview dashboard" },
  ];

  for (const p of permDefs) {
    await db.insert(permissions).values(p).onConflictDoNothing();
  }

  // 3. Map Roles to Permissions
  const allRoles = await db.select().from(roles);
  const allPerms = await db.select().from(permissions);
  const roleBySlug = new Map(allRoles.map((r) => [r.slug, r.id]));
  const permBySlug = new Map(allPerms.map((p) => [p.slug, p.id]));

  for (const [roleSlug, permSlugs] of Object.entries(ROLE_PERMISSION_MAP)) {
    const roleId = roleBySlug.get(roleSlug);
    if (!roleId) continue;
    for (const pSlug of permSlugs) {
      const permId = permBySlug.get(pSlug);
      if (!permId) continue;
      await db.insert(rolePermissions).values({ roleId, permissionId: permId }).onConflictDoNothing();
    }
  }

  // 4. Seed Amenities
  const amenityDefs = [
    { slug: "wifi", name: "High-Speed Wi-Fi", icon: "wifi", category: "connectivity" },
    { slug: "ac", name: "Air Conditioning", icon: "wind", category: "comfort" },
    { slug: "attached-bath", name: "Attached Bathroom", icon: "bath", category: "room" },
    { slug: "meals", name: "Meals Included", icon: "utensils", category: "food" },
    { slug: "laundry", name: "Washing Machine / Laundry", icon: "shirt", category: "utility" },
    { slug: "power-backup", name: "24/7 Power Backup", icon: "zap", category: "utility" },
    { slug: "parking", name: "Two-Wheeler Parking", icon: "bike", category: "parking" },
    { slug: "cctv", name: "CCTV Security", icon: "shield", category: "safety" },
    { slug: "kitchen", name: "Kitchen Access", icon: "cooking-pot", category: "food" },
    { slug: "study-table", name: "Study Desk & Chair", icon: "lamp-desk", category: "room" },
    { slug: "ro-water", name: "RO Drinking Water", icon: "droplet", category: "utility" },
    { slug: "gym", name: "Fitness / Gym", icon: "dumbbell", category: "lifestyle" },
  ];

  for (const a of amenityDefs) {
    await db.insert(amenities).values(a).onConflictDoNothing();
  }

  // 4b. Seed Hospitality Business Categories
  const categoryDefs = [
    { slug: "hotel", name: "Hotel", description: "Hotels with room categories, stays, and booking requests" },
    { slug: "motel", name: "Motel", description: "Highway and transit motels for travelers" },
    { slug: "lounge", name: "Lounge", description: "Lounges, cafes, and social spaces with menus and events" },
    { slug: "homestay_resort", name: "Homestay & Resort", description: "Boutique mountain homestays and resorts" },
  ];
  for (const c of categoryDefs) {
    await db.insert(businessCategories).values(c).onConflictDoNothing();
  }

  // 5. Seed Locations (India - Sikkim launch market only)
  // Remove any legacy non-Sikkim states/cities/properties if present
  const nonSikkimCities = await db
    .select({ id: cities.id })
    .from(cities)
    .innerJoin(states, eq(cities.stateId, states.id))
    .where(ne(states.code, "SK"));

  if (nonSikkimCities.length > 0) {
    const cityIds = nonSikkimCities.map((c) => c.id);
    const oldLocs = await db
      .select({ id: locations.id })
      .from(locations)
      .where(inArray(locations.cityId, cityIds));
    if (oldLocs.length > 0) {
      const locIds = oldLocs.map((l) => l.id);
      await db.delete(properties).where(inArray(properties.locationId, locIds));
      await db.delete(locations).where(inArray(locations.id, locIds));
    }
    await db.delete(cities).where(inArray(cities.id, cityIds));
  }
  await db.delete(states).where(ne(states.code, "SK"));

  let [india] = await db.select().from(countries).where(eq(countries.code, "IN")).limit(1);
  if (!india) {
    [india] = await db.insert(countries).values({ code: "IN", name: "India" }).returning();
  }

  const locationSeed: {
    stateName: string;
    stateCode: string;
    cities: { name: string; slug: string; localities: { name: string; slug: string; postalCode: string }[] }[];
  }[] = [
    {
      stateName: "Sikkim",
      stateCode: "SK",
      cities: [
        {
          name: "Gangtok",
          slug: "gangtok",
          localities: [
            { name: "MG Marg", slug: "mg-marg", postalCode: "737101" },
            { name: "Tadong", slug: "tadong", postalCode: "737102" },
            { name: "Deorali", slug: "deorali", postalCode: "737102" },
            { name: "Burtuk", slug: "burtuk", postalCode: "737101" },
            { name: "Sichey", slug: "sichey", postalCode: "737101" },
            { name: "Ranipool", slug: "ranipool", postalCode: "737135" },
          ],
        },
        {
          name: "Namchi",
          slug: "namchi",
          localities: [
            { name: "Central Park", slug: "central-park", postalCode: "737126" },
            { name: "Assangthang", slug: "assangthang", postalCode: "737126" },
            { name: "Jorethang Road", slug: "jorethang-road", postalCode: "737126" },
          ],
        },
        {
          name: "Rangpo",
          slug: "rangpo",
          localities: [
            { name: "Majitar", slug: "majitar", postalCode: "737136" },
            { name: "Mining", slug: "mining", postalCode: "737136" },
            { name: "Rangpo Bazar", slug: "rangpo-bazar", postalCode: "737132" },
          ],
        },
        {
          name: "Singtam",
          slug: "singtam",
          localities: [
            { name: "Golitar", slug: "golitar", postalCode: "737134" },
            { name: "Chisopani", slug: "chisopani", postalCode: "737134" },
          ],
        },
        {
          name: "Gyalshing",
          slug: "gyalshing",
          localities: [
            { name: "Pelling", slug: "pelling", postalCode: "737113" },
            { name: "Kyongsa", slug: "kyongsa", postalCode: "737111" },
          ],
        },
        {
          name: "Mangan",
          slug: "mangan",
          localities: [
            { name: "Mangan Bazar", slug: "mangan-bazar", postalCode: "737116" },
            { name: "Pentok", slug: "pentok", postalCode: "737116" },
          ],
        },
      ],
    },
  ];

  for (const st of locationSeed) {
    const existingStates = await db.select().from(states).where(eq(states.code, st.stateCode));
    let stateRow = existingStates[0];
    if (!stateRow) {
      [stateRow] = await db
        .insert(states)
        .values({ countryId: india.id, name: st.stateName, code: st.stateCode })
        .returning();
    }

    for (const ct of st.cities) {
      let [cityRow] = await db.select().from(cities).where(eq(cities.slug, ct.slug)).limit(1);
      if (!cityRow) {
        [cityRow] = await db
          .insert(cities)
          .values({ stateId: stateRow.id, name: ct.name, slug: ct.slug, isActive: true })
          .returning();
      }

      for (const loc of ct.localities) {
        await db
          .insert(localities)
          .values({
            cityId: cityRow.id,
            name: loc.name,
            slug: loc.slug,
            postalCode: loc.postalCode,
          })
          .onConflictDoNothing();
      }
    }
  }

  baseSeeded = true;
}

async function createSeedUser(params: {
  id: string;
  name: string;
  email: string;
  password: string;
  phone?: string;
  roles: RoleSlug[];
}) {
  const [existing] = await db.select().from(users).where(eq(users.email, params.email)).limit(1);
  if (existing) {
    for (const r of params.roles) {
      await assignRoleToUser(existing.id, r);
    }
    return existing;
  }

  const hashedPassword = await hashPassword(params.password);
  const [user] = await db
    .insert(users)
    .values({
      id: params.id,
      name: params.name,
      email: params.email,
      emailVerified: true,
      phone: params.phone ?? null,
      status: "active",
    })
    .returning();

  await db.insert(accounts).values({
    id: `acc-${params.id}`,
    accountId: params.id,
    providerId: "credential",
    userId: params.id,
    password: hashedPassword,
  });

  for (const r of params.roles) {
    await assignRoleToUser(params.id, r);
  }

  return user;
}

export async function seedDemoData(): Promise<void> {
  await seedBaseData();

  // Demo users (password for all: Password123!)
  await createSeedUser({
    id: "seed-admin-1",
    name: "Aarav Mehta (Admin)",
    email: "admin@roomnext.in",
    password: "Password123!",
    phone: "+91 98100 00001",
    roles: [ROLE_SLUGS.SUPER_ADMIN, ROLE_SLUGS.MODERATOR, ROLE_SLUGS.CUSTOMER],
  });

  await createSeedUser({
    id: "seed-mod-1",
    name: "Priya Sharma (Moderator)",
    email: "moderator@roomnext.in",
    password: "Password123!",
    phone: "+91 98100 00002",
    roles: [ROLE_SLUGS.MODERATOR, ROLE_SLUGS.CUSTOMER],
  });

  const owner = await createSeedUser({
    id: "seed-owner-1",
    name: "Rajesh Verma",
    email: "owner@roomnext.in",
    password: "Password123!",
    phone: "+91 98100 00003",
    roles: [ROLE_SLUGS.ROOM_OWNER, ROLE_SLUGS.CUSTOMER],
  });

  await createSeedUser({
    id: "seed-customer-1",
    name: "Ananya Iyer",
    email: "customer@roomnext.in",
    password: "Password123!",
    phone: "+91 98100 00004",
    roles: [ROLE_SLUGS.CUSTOMER],
  });

  const existingProps = await db.select().from(properties).limit(1);
  if (existingProps.length > 0) return;

  const [india] = await db.select().from(countries).where(eq(countries.code, "IN")).limit(1);
  const allCities = await db.select().from(cities);
  const allLocalities = await db.select().from(localities);
  const allAmenities = await db.select().from(amenities);

  const cityBySlug = new Map(allCities.map((c) => [c.slug, c]));
  const locBySlug = new Map(allLocalities.map((l) => [l.slug, l]));
  const amenityBySlug = new Map(allAmenities.map((a) => [a.slug, a]));

  const sampleListings = [
    {
      title: "Sunlit Valley-View Private Room near MG Marg",
      slug: "sunlit-valley-view-private-room-mg-marg",
      citySlug: "gangtok",
      localitySlug: "mg-marg",
      addressLine1: "Upper Arithang, Near Lal Bazar",
      landmark: "4 mins walk from MG Marg",
      accommodationType: "private_room",
      furnishingStatus: "furnished",
      genderPreference: "any",
      occupancy: 1,
      rentPaise: 1150000, // ₹11,500
      depositPaise: 1150000,
      otherChargesPaise: 50000,
      houseRules: "No smoking indoors. Visitors allowed till 9:30 PM. Quiet hours after 10:30 PM.",
      status: "approved",
      isFeatured: false,
      description:
        "Bright, warm wooden-floored private room with mountain view, queen bed, wardrobe, study desk, geyser, and attached bathroom. Ideal for working professionals and students in central Gangtok.",
      amenitySlugs: ["wifi", "attached-bath", "power-backup", "ro-water", "study-table"],
      images: [
        "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=1200&q=80",
      ],
    },
    {
      title: "Student-Friendly PG with Meals in Tadong",
      slug: "student-friendly-pg-meals-tadong",
      citySlug: "gangtok",
      localitySlug: "tadong",
      addressLine1: "NH-10, Near Sikkim University Tadong",
      landmark: "3 mins walk from Sikkim University Gate",
      accommodationType: "pg",
      furnishingStatus: "furnished",
      genderPreference: "coed",
      occupancy: 2,
      rentPaise: 850000, // ₹8,500
      depositPaise: 850000,
      otherChargesPaise: 0,
      houseRules: "Home-cooked breakfast and dinner included. Gate closes at 10 PM.",
      status: "approved",
      isFeatured: true,
      description:
        "Comfortable twin-sharing and single PG rooms walking distance from Sikkim University and Tadong market. Includes high-speed fiber Wi-Fi, geyser, RO water, and home-style meals.",
      amenitySlugs: ["wifi", "meals", "laundry", "cctv", "power-backup", "ro-water"],
      images: [
        "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80",
      ],
    },
    {
      title: "Cozy 1BHK Furnished Flat in Deorali",
      slug: "cozy-1bhk-furnished-flat-deorali",
      citySlug: "gangtok",
      localitySlug: "deorali",
      addressLine1: "Deorali Bazar Road, Near Ropeway Station",
      landmark: "2 mins from Deorali Taxi Stand",
      accommodationType: "flat",
      furnishingStatus: "furnished",
      genderPreference: "any",
      occupancy: 2,
      rentPaise: 1500000, // ₹15,000
      depositPaise: 3000000,
      otherChargesPaise: 80000,
      houseRules: "11-month standard rental agreement. Family or working professionals preferred.",
      status: "approved",
      isFeatured: false,
      description:
        "Independent 1BHK apartment with modular kitchen, balcony overlooking the hills, washing machine, and two-wheeler parking. Easy cab access to MG Marg and Tadong.",
      amenitySlugs: ["wifi", "kitchen", "laundry", "parking", "power-backup", "cctv"],
      images: [
        "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80",
      ],
    },
    {
      title: "Boys Shared Room near SMIT Majitar",
      slug: "boys-shared-room-smit-majitar",
      citySlug: "rangpo",
      localitySlug: "majitar",
      addressLine1: "Majitar Main Road, Opposite SMIT Gate",
      landmark: "2 mins walk from SMIT Campus",
      accommodationType: "shared_room",
      furnishingStatus: "semi_furnished",
      genderPreference: "male",
      occupancy: 2,
      rentPaise: 650000, // ₹6,500
      depositPaise: 650000,
      otherChargesPaise: 30000,
      houseRules: "Quiet study environment maintained. No loud music after 10 PM.",
      status: "approved",
      isFeatured: false,
      description:
        "Clean twin-sharing room tailored for SMIT students. Separate study desks, bookshelves, RO drinking water, and optional tiffin service nearby.",
      amenitySlugs: ["wifi", "study-table", "ro-water", "power-backup"],
      images: [
        "https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=1200&q=80",
      ],
    },
    {
      title: "Girls PG with Balcony near Central Park Namchi",
      slug: "girls-pg-balcony-central-park-namchi",
      citySlug: "namchi",
      localitySlug: "central-park",
      addressLine1: "Upper Ghurpisey Road, Near Central Park",
      landmark: "3 mins from Namchi Central Park",
      accommodationType: "pg",
      furnishingStatus: "furnished",
      genderPreference: "female",
      occupancy: 2,
      rentPaise: 800000, // ₹8,000
      depositPaise: 800000,
      otherChargesPaise: 0,
      houseRules: "Female residents only. Warden on premises 24/7.",
      status: "approved",
      isFeatured: false,
      description:
        "Safe, well-ventilated girls PG with CCTV, home-cooked meals, hot water geyser, and high-speed Wi-Fi in central Namchi.",
      amenitySlugs: ["wifi", "meals", "cctv", "laundry", "ro-water", "attached-bath"],
      images: [
        "https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1200&q=80",
      ],
    },
    {
      title: "Kanchenjunga View Private Studio in Pelling",
      slug: "kanchenjunga-view-private-studio-pelling",
      citySlug: "gyalshing",
      localitySlug: "pelling",
      addressLine1: "Upper Pelling Road",
      landmark: "Near Pelling Helipad",
      accommodationType: "private_room",
      furnishingStatus: "furnished",
      genderPreference: "any",
      occupancy: 1,
      rentPaise: 1250000, // ₹12,500
      depositPaise: 1500000,
      otherChargesPaise: 0,
      houseRules: "No smoking inside rooms. Minimum 1 month stay.",
      status: "pending_review",
      isFeatured: false,
      description:
        "Newly renovated private studio room with panoramic mountain views, ergonomic workspace, attached bath, and high-speed Wi-Fi. Submitted for moderation review.",
      amenitySlugs: ["wifi", "attached-bath", "study-table", "power-backup", "cctv"],
      images: [
        "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1200&q=80",
      ],
    },
  ];

  for (const item of sampleListings) {
    const city = cityBySlug.get(item.citySlug);
    const locality = locBySlug.get(item.localitySlug);
    if (!city || !india) continue;

    const [locRow] = await db
      .insert(locations)
      .values({
        countryId: india.id,
        stateId: city.stateId,
        cityId: city.id,
        localityId: locality?.id ?? null,
        addressLine1: item.addressLine1,
        landmark: item.landmark,
        postalCode: locality?.postalCode ?? null,
        showApproximateOnly: true,
      })
      .returning();

    const [prop] = await db
      .insert(properties)
      .values({
        ownerId: owner.id,
        locationId: locRow.id,
        title: item.title,
        slug: item.slug,
        description: item.description,
        accommodationType: item.accommodationType,
        furnishingStatus: item.furnishingStatus,
        genderPreference: item.genderPreference,
        occupancy: item.occupancy,
        rentPaise: item.rentPaise,
        depositPaise: item.depositPaise,
        otherChargesPaise: item.otherChargesPaise,
        houseRules: item.houseRules,
        status: item.status,
        isFeatured: item.isFeatured,
      })
      .returning();

    for (let i = 0; i < item.images.length; i++) {
      await db.insert(propertyImages).values({
        propertyId: prop.id,
        url: item.images[i],
        isPrimary: i === 0,
        displayOrder: i,
      });
    }

    for (const aSlug of item.amenitySlugs) {
      const am = amenityBySlug.get(aSlug);
      if (am) {
        await db
          .insert(propertyAmenities)
          .values({ propertyId: prop.id, amenityId: am.id })
          .onConflictDoNothing();
      }
    }
  }
}
