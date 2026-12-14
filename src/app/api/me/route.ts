import { NextResponse } from "next/server";
import { getServerSession } from "@/modules/auth/session";

export async function GET() {
  const user = await getServerSession();
  return NextResponse.json({ user });
}
