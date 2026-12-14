import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { handleApiError } from "@/lib/api-response";
import { requireAuth } from "@/modules/auth/session";

const schema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  phone: z.string().trim().max(25).optional().nullable(),
});

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireAuth();
    const parsed = schema.parse(await req.json());
    const [updated] = await db
      .update(users)
      .set({
        name: parsed.name,
        phone: parsed.phone || null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id))
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        phone: users.phone,
      });
    return NextResponse.json({ user: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
