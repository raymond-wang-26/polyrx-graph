import { NextRequest, NextResponse } from "next/server";
import { searchDrugSuggestions } from "@/lib/rxnorm";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";

  if (q.length < 2) {
    return NextResponse.json({ query: q, suggestions: [] });
  }

  const suggestions = await searchDrugSuggestions(q);
  return NextResponse.json({ query: q, suggestions });
}
