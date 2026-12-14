import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api-response";
import { requireAuth } from "@/modules/auth/session";
import {
  getUserNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/modules/notifications/service";

export async function GET() {
  try {
    const user = await requireAuth();
    const items = await getUserNotifications(user.id);
    return NextResponse.json({ notifications: items });
  } catch (err) {
    return handleApiError(err);
  }
}

const patchSchema = z.object({
  notificationId: z.string().uuid().optional(),
  markAll: z.boolean().optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const parsed = patchSchema.parse(body);
    if (parsed.markAll) {
      await markAllNotificationsRead(user.id);
    } else if (parsed.notificationId) {
      await markNotificationRead(user.id, parsed.notificationId);
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
