import { NextRequest, NextResponse } from "next/server";
import { getCached, normalizeCacheKey, setCached } from "@/lib/cache";
import {
  buildDeterministicBrief,
  enrichComparisonWithGemini,
} from "@/lib/compare-gemini";
import {
  CompareRequestSchema,
  type CompareApiResponse,
} from "@/lib/compare-schemas";
import { alignReactionRows, fetchDrugFaersSummary } from "@/lib/faers";

export const maxDuration = 30;

function isConfiguredApiKey(raw?: string): boolean {
  const trimmed = raw?.trim();
  if (!trimmed) return false;
  return !/^your_/i.test(trimmed);
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = CompareRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid comparison request.",
      },
      { status: 400 }
    );
  }

  // Deduplicate case-insensitively while preserving order
  const uniqueDrugs: string[] = [];
  const seen = new Set<string>();
  for (const d of parsed.data.drugs) {
    const key = d.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      uniqueDrugs.push(d);
    }
  }

  if (uniqueDrugs.length < 2) {
    return NextResponse.json(
      { error: "Enter at least 2 distinct drugs to compare." },
      { status: 400 }
    );
  }

  const { sex, ageRange } = parsed.data;
  const cacheKey = `compare::${normalizeCacheKey(uniqueDrugs, [sex, ageRange])}`;
  const cached = getCached<CompareApiResponse>(cacheKey);
  if (cached) {
    return NextResponse.json({
      ...cached,
      meta: { ...cached.meta, cached: true },
    });
  }

  // Step 1: Deterministic OpenFDA FAERS fetch & normalization
  const summaries = await Promise.all(
    uniqueDrugs.map((name) => fetchDrugFaersSummary(name, sex, ageRange))
  );
  const rows = alignReactionRows(summaries, 14);

  const deterministicBrief = buildDeterministicBrief(summaries, rows);
  let finalBrief = deterministicBrief;
  let aiMode: "live" | "deterministic" = "deterministic";
  let model: string | null = null;
  let notice: string | undefined;

  // Step 2: Optional Gemini jargon translation + signal summary
  const demoMode = process.env.DEMO_MODE?.toLowerCase() === "true";
  const hasKey = isConfiguredApiKey(process.env.GEMINI_API_KEY);
  const hasAnyReports = rows.length > 0;

  if (!demoMode && hasKey && hasAnyReports) {
    try {
      const enriched = await enrichComparisonWithGemini(summaries, rows);
      finalBrief = enriched.brief;
      aiMode = "live";
      model = enriched.model;
    } catch (err) {
      console.error("[compare] Gemini enrichment failed:", err);
      notice =
        "Showing deterministic OpenFDA FAERS analytics (AI jargon translation temporarily unavailable).";
    }
  } else if (!hasKey) {
    notice =
      "Showing deterministic OpenFDA FAERS analytics (no GEMINI_API_KEY active for jargon grouping).";
  }

  // Merge AI plain-English labels & organ systems onto aligned rows
  const mappedLookup = new Map(
    finalBrief.mappedTerms.map((m) => [m.meddraTerm.toLowerCase(), m])
  );
  const fallbackLookup = new Map(
    deterministicBrief.mappedTerms.map((m) => [m.meddraTerm.toLowerCase(), m])
  );

  const enrichedRows = rows.map((row) => {
    const key = row.meddraTerm.toLowerCase();
    const mapped = mappedLookup.get(key) ?? fallbackLookup.get(key);
    return {
      ...row,
      plainEnglish: mapped?.plainEnglish || row.meddraTerm,
      organSystem: mapped?.organSystem || row.organSystem,
    };
  });

  const payload: CompareApiResponse = {
    drugs: summaries,
    rows: enrichedRows,
    brief: finalBrief,
    meta: {
      sex,
      ageRange,
      aiMode,
      model,
      cached: false,
      comparedAt: new Date().toISOString(),
      notice,
    },
  };

  setCached(cacheKey, payload, 1000 * 60 * 30);
  return NextResponse.json(payload);
}
