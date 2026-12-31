import { NextResponse } from "next/server";
import { getSafetyAlerts } from "@/lib/alerts";

export const maxDuration = 20;

export async function GET() {
  const payload = await getSafetyAlerts();
  return NextResponse.json(payload);
}
