import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { ensureSchema } from "@/db/bootstrap";
import { pageViews } from "@/db/schema";
import { checkRateLimit } from "@/lib/rate-limit";

export async function recordPageView(
  targetType: "property" | "business",
  targetId: string,
  viewerKey: string
) {
  await ensureSchema();

  // Deduplicate rapid refreshes from the same viewer within 5 minutes
  const rate = checkRateLimit(`view:${targetType}:${targetId}:${viewerKey}`, 1, 5 * 60 * 1000);
  if (!rate.allowed) {
    return { recorded: false };
  }

  await db.insert(pageViews).values({
    targetType,
    targetId,
    viewerKey,
  });

  return { recorded: true };
}

export async function getViewCountsForTargets(
  targetType: "property" | "business",
  targetIds: string[]
): Promise<Map<string, number>> {
  await ensureSchema();
  const counts = new Map<string, number>();
  if (targetIds.length === 0) return counts;

  const rows = await db
    .select({ targetId: pageViews.targetId })
    .from(pageViews)
    .where(and(eq(pageViews.targetType, targetType), inArray(pageViews.targetId, targetIds)));

  for (const r of rows) {
    counts.set(r.targetId, (counts.get(r.targetId) ?? 0) + 1);
  }
  return counts;
}

export async function getTotalPlatformViews(): Promise<number> {
  await ensureSchema();
  const rows = await db.select({ id: pageViews.id }).from(pageViews);
  return rows.length;
}
