import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/modules/auth/auth";
import { ensureSchema } from "@/db/bootstrap";
import { seedBaseData } from "@/db/seed-data";

const handler = toNextJsHandler(auth);

let initialized = false;
async function initOnce() {
  if (initialized) return;
  await ensureSchema();
  await seedBaseData();
  initialized = true;
}

export async function GET(req: Request) {
  await initOnce();
  return handler.GET(req);
}

export async function POST(req: Request) {
  await initOnce();
  return handler.POST(req);
}
