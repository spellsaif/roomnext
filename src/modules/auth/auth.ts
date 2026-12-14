import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { ensureSchema } from "@/db/bootstrap";
import { assignRoleToUser, ROLE_SLUGS } from "./rbac";

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    usePlural: true,
    schema,
  }),
  secret: process.env.BETTER_AUTH_SECRET || "dev-roomnext-secret-key-please-change-in-production-32chars",
  baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24,
    cookieCache: {
      enabled: true,
      maxAge: 60 * 5,
    },
  },
  user: {
    additionalFields: {
      phone: {
        type: "string",
        required: false,
      },
      status: {
        type: "string",
        required: false,
        defaultValue: "active",
        input: false, // Never allow client to set status
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          await ensureSchema();
          try {
            await assignRoleToUser(user.id, ROLE_SLUGS.CUSTOMER);
          } catch {
            // Role table may not be seeded yet during unit test user creation
          }
        },
      },
    },
  },
  plugins: [nextCookies()],
});
