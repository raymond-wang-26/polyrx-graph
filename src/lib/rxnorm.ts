import { getCached, setCached } from "@/lib/cache";
import { COMMON_SUPPLEMENTS } from "@/lib/samples";
import type { NormalizeSuggestion } from "@/lib/schemas";

export interface NormalizedItem {
  name: string;
  normalizedName: string;
  rxcui: string | null;
  source: "rxnorm" | "unmapped_supplement" | "unknown";
  activeIngredients: string[];
}

const KNOWN_SUPPLEMENT_SET = new Set(
  COMMON_SUPPLEMENTS.map((s) => s.toLowerCase())
);

const KNOWN_COMMON_DRUGS = [
  "Metformin",
  "Ibuprofen",
  "Lisinopril",
  "Sertraline",
  "Warfarin",
  "Trazodone",
  "Diphenhydramine",
  "Atorvastatin",
  "Aspirin",
  "Omeprazole",
  "Amlodipine",
  "Losartan",
  "Levothyroxine",
  "Fluoxetine",
  "Escitalopram",
  "Gabapentin",
  "Prednisone",
  "Acetaminophen",
  "Naproxen",
  "Clopidogrel",
  "Apixaban",
  "Metoprolol",
  "Furosemide",
];

function isLikelySupplement(name: string): boolean {
  const lower = name.trim().toLowerCase();
  if (KNOWN_SUPPLEMENT_SET.has(lower)) return true;
  return /vitamin|magnesium|zinc|calcium|iron|omega|fish oil|melatonin|ginkgo|ginseng|turmeric|curcumin|st\.?\s*john|ashwagandha|biotin|coq10|probiotic|valerian|elderberry|echinacea|herb|supplement/.test(
    lower
  );
}

function titleCase(str: string): string {
  return str
    .trim()
    .split(/\s+/)
    .map((word) =>
      word.length > 0 ? word[0].toUpperCase() + word.slice(1) : word
    )
    .join(" ");
}

async function resolveActiveIngredients(rxcui: string): Promise<string[]> {
  try {
    const url = `https://rxnav.nlm.nih.gov/REST/rxcui/${encodeURIComponent(
      rxcui
    )}/related.json?tty=IN`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(4000),
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      relatedGroup?: {
        conceptGroup?: Array<{
          conceptProperties?: Array<{ name?: string }>;
        }>;
      };
    };
    const seen = new Set<string>();
    const ingredients: string[] = [];
    for (const group of data.relatedGroup?.conceptGroup ?? []) {
      for (const prop of group.conceptProperties ?? []) {
        const raw = prop.name?.trim();
        if (!raw) continue;
        const formatted = titleCase(raw);
        const key = formatted.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        ingredients.push(formatted);
      }
    }
    return ingredients;
  } catch {
    return [];
  }
}

export async function normalizeDrugName(name: string): Promise<NormalizedItem> {
  const cleaned = name.trim();
  const cacheKey = `rxnorm::exact::${cleaned.toLowerCase()}`;
  const cached = getCached<NormalizedItem>(cacheKey);
  if (cached) return cached;

  // Common herbal supplements are typically absent or poorly mapped in RxNorm labels
  if (isLikelySupplement(cleaned)) {
    const result: NormalizedItem = {
      name: cleaned,
      normalizedName: titleCase(cleaned),
      rxcui: null,
      source: "unmapped_supplement",
      activeIngredients: [titleCase(cleaned)],
    };
    setCached(cacheKey, result, 1000 * 60 * 60 * 6);
    return result;
  }

  try {
    const url = `https://rxnav.nlm.nih.gov/REST/rxcui.json?name=${encodeURIComponent(
      cleaned
    )}&search=2`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(5000),
      headers: { Accept: "application/json" },
    });

    if (res.ok) {
      const data = (await res.json()) as {
        idGroup?: { rxnormId?: string[]; name?: string };
      };
      const rxcui = data.idGroup?.rxnormId?.[0] ?? null;
      if (rxcui) {
        const activeIngredients = await resolveActiveIngredients(rxcui);
        const result: NormalizedItem = {
          name: cleaned,
          normalizedName: titleCase(data.idGroup?.name || cleaned),
          rxcui,
          source: "rxnorm",
          activeIngredients:
            activeIngredients.length > 0
              ? activeIngredients
              : [titleCase(cleaned)],
        };
        setCached(cacheKey, result, 1000 * 60 * 60 * 24);
        return result;
      }
    }
  } catch {
    // Fall through to approximate check / unknown handling
  }

  const fallbackResult: NormalizedItem = {
    name: cleaned,
    normalizedName: titleCase(cleaned),
    rxcui: null,
    source: isLikelySupplement(cleaned) ? "unmapped_supplement" : "unknown",
    activeIngredients: [],
  };
  setCached(cacheKey, fallbackResult, 1000 * 60 * 10);
  return fallbackResult;
}

export async function searchDrugSuggestions(
  query: string
): Promise<NormalizeSuggestion[]> {
  const cleaned = query.trim();
  if (cleaned.length < 2) return [];

  const cacheKey = `rxnorm::suggest::${cleaned.toLowerCase()}`;
  const cached = getCached<NormalizeSuggestion[]>(cacheKey);
  if (cached) return cached;

  const lower = cleaned.toLowerCase();
  const supplementHits: NormalizeSuggestion[] = COMMON_SUPPLEMENTS.filter((s) =>
    s.toLowerCase().includes(lower)
  )
    .slice(0, 3)
    .map((name) => ({
      name,
      rxcui: null,
      source: "supplement_catalog" as const,
    }));

  const rxSuggestions: NormalizeSuggestion[] = [];

  try {
    // Primary prefix autocomplete: NIH Clinical Tables RxTerms API (free, no key)
    const rxTermsUrl = `https://clinicaltables.nlm.nih.gov/api/rxterms/v3/search?terms=${encodeURIComponent(
      cleaned
    )}&ef=RXCUIS&maxList=8`;
    const rxTermsRes = await fetch(rxTermsUrl, {
      signal: AbortSignal.timeout(4000),
      headers: { Accept: "application/json" },
    });

    if (rxTermsRes.ok) {
      const data = (await rxTermsRes.json()) as [
        number,
        string[],
        { RXCUIS?: string[][] },
        ...unknown[],
      ];
      const names = Array.isArray(data[1]) ? data[1] : [];
      const rxcuis = Array.isArray(data[2]?.RXCUIS) ? data[2].RXCUIS : [];
      const seen = new Set<string>();
      for (let i = 0; i < names.length; i++) {
        const cleanLabel = names[i].replace(/\s*\([^)]*\)\s*/g, "").trim();
        if (!cleanLabel || cleanLabel.length > 48) continue;
        const formatted = cleanLabel
          .split(/\s+/)
          .map((w) =>
            w.includes("/")
              ? w
                  .split("/")
                  .map((p) =>
                    p.length <= 3 && p === p.toUpperCase()
                      ? p
                      : p[0].toUpperCase() + p.slice(1).toLowerCase()
                  )
                  .join("/")
              : w.length <= 3 && w === w.toUpperCase()
                ? w
                : w[0].toUpperCase() + w.slice(1).toLowerCase()
          )
          .join(" ");
        const key = formatted.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        rxSuggestions.push({
          name: formatted,
          rxcui: rxcuis[i]?.[0] ?? null,
          source: "rxnorm",
        });
      }
    }
  } catch {
    // Fall through to RxNorm approximateTerm
  }

  if (rxSuggestions.length === 0) {
    try {
      const url = `https://rxnav.nlm.nih.gov/REST/approximateTerm.json?term=${encodeURIComponent(
        cleaned
      )}&maxEntries=5`;
      const res = await fetch(url, {
        signal: AbortSignal.timeout(4000),
        headers: { Accept: "application/json" },
      });

      if (res.ok) {
        const data = (await res.json()) as {
          approximateGroup?: {
            candidate?: Array<{
              rxcui?: string;
              name?: string;
              score?: string;
            }>;
          };
        };
        const seen = new Set<string>();
        for (const candidate of data.approximateGroup?.candidate ?? []) {
          const rawName = candidate.name?.trim();
          if (!rawName || rawName.length > 48) continue;
          const key = rawName.toLowerCase();
          if (seen.has(key)) continue;
          seen.add(key);
          rxSuggestions.push({
            name: titleCase(rawName),
            rxcui: candidate.rxcui ?? null,
            source: "rxnorm",
            score: candidate.score ? Number(candidate.score) : undefined,
          });
        }
      }
    } catch {
      // Graceful local catalog fallback if RxNorm is unreachable or slow
    }
  }

  const localDrugHits: NormalizeSuggestion[] =
    rxSuggestions.length === 0
      ? KNOWN_COMMON_DRUGS.filter((d) => d.toLowerCase().includes(lower))
          .slice(0, 4)
          .map((name) => ({
            name,
            rxcui: null,
            source: "fallback" as const,
          }))
      : [];

  const merged: NormalizeSuggestion[] = [];
  const dedupe = new Set<string>();
  for (const item of [...rxSuggestions, ...supplementHits, ...localDrugHits]) {
    const key = item.name.toLowerCase();
    if (dedupe.has(key)) continue;
    dedupe.add(key);
    merged.push(item);
    if (merged.length >= 6) break;
  }

  setCached(cacheKey, merged, 1000 * 60 * 15);
  return merged;
}
