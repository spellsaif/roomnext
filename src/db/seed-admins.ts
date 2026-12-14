import { eq } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import { db } from "./index";
import { seedBaseData } from "./seed-data";
import { accounts, users } from "./schema";
import { assignRoleToUser, ROLE_SLUGS } from "@/modules/auth/rbac";

const ADMINS = [
  { id: "admin-saif", name: "Saif", email: "saif@roomnext.in" },
  { id: "admin-wasim", name: "Wasim", email: "wasim@roomnext.in" },
];

async function main() {
  await seedBaseData();

  const defaultPasswordHash = await hashPassword("Password123!");

  for (const admin of ADMINS) {
    let [existing] = await db.select().from(users).where(eq(users.email, admin.email)).limit(1);

    if (!existing) {
      [existing] = await db
        .insert(users)
        .values({
          id: admin.id,
          name: admin.name,
          email: admin.email,
          emailVerified: true,
          status: "active",
        })
        .returning();

      await db.insert(accounts).values({
        id: `acc-${admin.id}`,
        accountId: admin.id,
        providerId: "credential",
        userId: admin.id,
        password: defaultPasswordHash,
      });
      console.log(`Created admin account: ${admin.email} (password: Password123!)`);
    } else {
      console.log(`Found existing account: ${admin.email} — ensuring admin roles`);
    }

    await assignRoleToUser(existing.id, ROLE_SLUGS.SUPER_ADMIN);
    await assignRoleToUser(existing.id, ROLE_SLUGS.MODERATOR);
    await assignRoleToUser(existing.id, ROLE_SLUGS.ROOM_OWNER);
    await assignRoleToUser(existing.id, ROLE_SLUGS.CUSTOMER);
  }

  console.log("Admin accounts ready.");
  process.exit(0);
}

main().catch((err) => {
  console.error("Failed to seed admin accounts:", err);
  process.exit(1);
});
