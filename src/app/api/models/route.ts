import { NextResponse } from "next/server";
import { getModels } from "@/lib/store";

// Screen 1's data source. The leaderboard table is built from this, not a
// hard-coded list in the page.
export async function GET() {
  return NextResponse.json({ models: getModels() });
}
