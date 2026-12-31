import { NextRequest, NextResponse } from "next/server";
import { getCached, normalizeCacheKey, setCached } from "@/lib/cache";
import { analyzeWithGemini } from "@/lib/gemini";
import { fetchOpenFdaExcerpt } from "@/lib/openfda";
import { normalizeDrugName } from "@/lib/rxnorm";
import {
  buildDemoFallbackResult,
  findPresetFixture,
} from "@/lib/samples";
import {
  AnalyzeRequestSchema,
  type AnalyzeApiResponse,
} from "@/lib/schemas";

export const maxDuration = 30;

function extractErrorNotice(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err);
  if (message.includes("429") || /quota|rate.?limit/i.test(message)) {
    return "Gemini free-tier rate limit reached (429). Showing cached demo fixture where available.";
  }
  if (message.includes("404") || /no longer available|not found/i.test(message)) {
    return "Configured GEMINI_MODEL is unavailable or deprecated (404). Update GEMINI_MODEL (e.g., gemini-3.5-flash-lite) and restart.";
  }
  if (/API_KEY_INVALID|invalid api key|PERMISSION_DENIED|401|403/i.test(message)) {
    return "GEMINI_API_KEY was rejected by Google AI Studio. Double-check the key in .env.local or deployment secrets.";
  }
  if (message === "MISSING_GEMINI_API_KEY") {
    return "GEMINI_API_KEY is not configured. Running in demo mode with curated fixtures.";
  }
  return "Live AI synthesis was temporarily unavailable. Showing fallback results.";
}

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

  const parsed = AnalyzeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid analysis request.",
        issues: parsed.error.issues,
      },
      { status: 400 }
    );
  }

  // Deduplicate items case-insensitively while preserving display order
  const uniqueItems: string[] = [];
  const seen = new Set<string>();
  for (const item of parsed.data.items) {
    const key = item.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      uniqueItems.push(item);
    }
  }

  if (uniqueItems.length < 2) {
    return NextResponse.json(
      { error: "Add at least 2 distinct medications or supplements to compare." },
      { status: 400 }
    );
  }

  const context = [...new Set(parsed.data.context)];
  const cacheKey = `analyze::${normalizeCacheKey(uniqueItems, context)}`;

  const cachedResponse = getCached<AnalyzeApiResponse>(cacheKey);
  if (cachedResponse) {
    return NextResponse.json({
      ...cachedResponse,
      meta: {
        ...cachedResponse.meta,
        cached: true,
      },
    });
  }

  // Step 1: Normalize drug names and resolve active ingredients via RxNorm
  const normalizedItems = await Promise.all(
    uniqueItems.map((item) => normalizeDrugName(item))
  );

  // Detect duplicate active ingredients across different brand/combination products
  const ingredientToItems = new Map<string, { label: string; items: string[] }>();
  for (const item of normalizedItems) {
    for (const ingredient of item.activeIngredients) {
      const key = ingredient.toLowerCase();
      const existing = ingredientToItems.get(key);
      if (existing) {
        if (!existing.items.includes(item.name)) {
          existing.items.push(item.name);
        }
      } else {
        ingredientToItems.set(key, { label: ingredient, items: [item.name] });
      }
    }
  }
  const duplicateIngredients = [...ingredientToItems.values()]
    .filter((entry) => entry.items.length >= 2)
    .map((entry) => ({ ingredient: entry.label, items: entry.items }));

  const demoMode = process.env.DEMO_MODE?.toLowerCase() === "true";
  const hasGeminiKey = isConfiguredApiKey(process.env.GEMINI_API_KEY);

  // Fast path: DEMO_MODE or missing key
  if (demoMode || !hasGeminiKey) {
    const sources = normalizedItems.map((item) => ({
      name: item.name,
      normalizedName: item.normalizedName,
      rxcui: item.rxcui,
      source: item.source,
      hasFdaLabel: false,
      activeIngredients: item.activeIngredients,
    }));

    const fixture = buildDemoFallbackResult(uniqueItems, context, sources);
    const response: AnalyzeApiResponse = {
      ...fixture,
      meta: {
        mode: "demo",
        cached: false,
        model: null,
        analyzedAt: new Date().toISOString(),
        contextApplied: context,
        notice: demoMode
          ? "DEMO_MODE is enabled — displaying curated interaction fixtures without calling Gemini."
          : "No GEMINI_API_KEY detected in server environment — displaying curated demo fixtures. Add a key in .env.local for live OpenFDA + Gemini analysis.",
        sources,
        duplicateIngredients,
      },
    };
    setCached(cacheKey, response, 1000 * 60 * 10);
    return NextResponse.json(response);
  }

  // Step 2: Fetch OpenFDA excerpts in parallel (prefer resolved generic ingredient for brand names)
  const excerpts = await Promise.all(
    normalizedItems.map(async (item) => {
      if (item.source === "unmapped_supplement") {
        return {
          drugName: item.name,
          found: false,
          drugInteractions: "",
          warnings: "",
          clinicalPharmacology: "",
        };
      }
      const primaryQuery = item.activeIngredients[0] || item.normalizedName || item.name;
      const primaryExcerpt = await fetchOpenFdaExcerpt(primaryQuery);
      if (primaryExcerpt.found || primaryQuery.toLowerCase() === item.name.toLowerCase()) {
        return { ...primaryExcerpt, drugName: item.name };
      }
      const fallbackExcerpt = await fetchOpenFdaExcerpt(item.normalizedName || item.name);
      return { ...fallbackExcerpt, drugName: item.name };
    })
  );

  const sources = normalizedItems.map((item, idx) => ({
    name: item.name,
    normalizedName: item.normalizedName,
    rxcui: item.rxcui,
    source: item.source,
    hasFdaLabel: excerpts[idx]?.found ?? false,
    activeIngredients: item.activeIngredients,
  }));

  // Step 3: Run grounded Gemini Flash structured analysis
  try {
    const { result, model } = await analyzeWithGemini({
      items: normalizedItems,
      excerpts,
      context,
    });

    const response: AnalyzeApiResponse = {
      ...result,
      meta: {
        mode: "live",
        cached: false,
        model,
        analyzedAt: new Date().toISOString(),
        contextApplied: context,
        sources,
        duplicateIngredients,
      },
    };

    setCached(cacheKey, response, 1000 * 60 * 60);
    return NextResponse.json(response);
  } catch (err) {
    console.error("[analyze] Gemini synthesis failed:", err);
    const presetFixture = findPresetFixture(uniqueItems, context);
    const fallbackResult =
      presetFixture ?? buildDemoFallbackResult(uniqueItems, context, sources);

    const response: AnalyzeApiResponse = {
      ...fallbackResult,
      meta: {
        mode: "fallback",
        cached: false,
        model: null,
        analyzedAt: new Date().toISOString(),
        contextApplied: context,
        notice: extractErrorNotice(err),
        sources,
        duplicateIngredients,
      },
    };

    return NextResponse.json(response);
  }
}
