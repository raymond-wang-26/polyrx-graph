import type {
  AgeRangeFilter,
  AlignedReactionRow,
  DrugFaersSummary,
  SexFilter,
} from "@/lib/compare-schemas";
import { normalizeDrugName } from "@/lib/rxnorm";

const FAERS_BASE = "https://api.fda.gov/drug/event.json";

function titleCaseTerm(term: string): string {
  return term
    .toLowerCase()
    .replace(/\b([a-z])/g, (m) => m.toUpperCase());
}

function buildFilterQuery(
  name: string,
  sex: SexFilter,
  ageRange: AgeRangeFilter
): string {
  const safe = name.replace(/["\\]/g, "").trim();
  const clauses: string[] = [
    `(patient.drug.openfda.generic_name:"${safe}"+OR+patient.drug.openfda.brand_name:"${safe}")`,
  ];
  if (sex === "male") clauses.push("patient.patientsex:1");
  if (sex === "female") clauses.push("patient.patientsex:2");
  if (ageRange === "18-64") {
    clauses.push("patient.patientonsetage:[18+TO+64]");
  } else if (ageRange === "65+") {
    clauses.push("patient.patientonsetage:[65+TO+120]");
  }
  return clauses.join("+AND+");
}

export async function fetchDrugFaersSummary(
  inputName: string,
  sex: SexFilter,
  ageRange: AgeRangeFilter
): Promise<DrugFaersSummary> {
  const normalized = await normalizeDrugName(inputName);
  const queryName = normalized.activeIngredients[0] || inputName.trim();
  const filter = buildFilterQuery(queryName, sex, ageRange);

  const apiKey = process.env.OPENFDA_API_KEY?.trim();
  const keyParam = apiKey ? `&api_key=${encodeURIComponent(apiKey)}` : "";

  const totalUrl = `${FAERS_BASE}?search=${filter}&limit=1${keyParam}`;
  const countUrl = `${FAERS_BASE}?search=${filter}&count=patient.reaction.reactionmeddrapt.exact${keyParam}`;

  try {
    const [totalRes, countRes] = await Promise.all([
      fetch(totalUrl, {
        signal: AbortSignal.timeout(7000),
        headers: { Accept: "application/json" },
      }),
      fetch(countUrl, {
        signal: AbortSignal.timeout(7000),
        headers: { Accept: "application/json" },
      }),
    ]);

    let totalReports = 0;
    if (totalRes.ok) {
      const totalJson = (await totalRes.json()) as {
        meta?: { results?: { total?: number } };
      };
      totalReports = totalJson.meta?.results?.total ?? 0;
    }

    const reactions: Array<{ term: string; count: number; sharePct: number }> =
      [];
    if (countRes.ok) {
      const countJson = (await countRes.json()) as {
        results?: Array<{ term: string; count: number }>;
      };
      for (const item of (countJson.results ?? []).slice(0, 25)) {
        const cleanTerm = titleCaseTerm(item.term);
        // Filter out non-reaction administrative MedDRA entries that add noise
        if (/^off label use$|^drug ineffective$|^product dose omission issue$|^product use in unapproved indication$/i.test(cleanTerm)) {
          continue;
        }
        const sharePct =
          totalReports > 0
            ? Number(((item.count / totalReports) * 100).toFixed(2))
            : 0;
        reactions.push({
          term: cleanTerm,
          count: item.count,
          sharePct,
        });
        if (reactions.length >= 18) break;
      }
    }

    return {
      inputName: inputName.trim(),
      queryName,
      rxcui: normalized.rxcui,
      totalReports,
      found: totalReports > 0 && reactions.length > 0,
      topReaction: reactions[0]?.term ?? null,
      reactions,
    };
  } catch {
    return {
      inputName: inputName.trim(),
      queryName,
      rxcui: normalized.rxcui,
      totalReports: 0,
      found: false,
      topReaction: null,
      reactions: [],
    };
  }
}

export function alignReactionRows(
  drugs: DrugFaersSummary[],
  maxRows = 14
): AlignedReactionRow[] {
  const scores = new Map<string, number>();
  const termLookup = new Map<string, Map<string, { count: number; sharePct: number }>>();

  for (const drug of drugs) {
    for (const rx of drug.reactions) {
      const prevMax = scores.get(rx.term) ?? 0;
      scores.set(rx.term, Math.max(prevMax, rx.sharePct));

      let perDrug = termLookup.get(rx.term);
      if (!perDrug) {
        perDrug = new Map();
        termLookup.set(rx.term, perDrug);
      }
      perDrug.set(drug.inputName, { count: rx.count, sharePct: rx.sharePct });
    }
  }

  const rankedTerms = [...scores.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxRows)
    .map(([term]) => term);

  return rankedTerms.map((term) => {
    const values: Record<string, { count: number; sharePct: number }> = {};
    const perDrug = termLookup.get(term);
    let maxSharePct = 0;

    for (const drug of drugs) {
      const hit = perDrug?.get(drug.inputName) ?? { count: 0, sharePct: 0 };
      values[drug.inputName] = hit;
      if (hit.sharePct > maxSharePct) maxSharePct = hit.sharePct;
    }

    return {
      meddraTerm: term,
      plainEnglish: term,
      organSystem: "Other",
      values,
      maxSharePct,
    };
  });
}
