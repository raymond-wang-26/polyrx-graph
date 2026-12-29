import { getCached, setCached } from "@/lib/cache";

export interface FdaLabelExcerpt {
  drugName: string;
  found: boolean;
  drugInteractions: string;
  warnings: string;
  clinicalPharmacology: string;
}

const MAX_SECTION_CHARS = 1200;

function trimSection(values?: string[]): string {
  if (!values || values.length === 0) return "";
  const joined = values.join(" ").replace(/\s+/g, " ").trim();
  if (joined.length <= MAX_SECTION_CHARS) return joined;
  return `${joined.slice(0, MAX_SECTION_CHARS).trim()}...`;
}

function buildSearchUrl(field: "generic_name" | "brand_name", name: string): string {
  const safeName = name.replace(/["\\]/g, "").trim();
  const params = new URLSearchParams({
    search: `openfda.${field}:"${safeName}"`,
    limit: "1",
  });
  const apiKey = process.env.OPENFDA_API_KEY?.trim();
  if (apiKey) {
    params.set("api_key", apiKey);
  }
  return `https://api.fda.gov/drug/label.json?${params.toString()}`;
}

export async function fetchOpenFdaExcerpt(
  drugName: string
): Promise<FdaLabelExcerpt> {
  const cacheKey = `openfda::label::${drugName.trim().toLowerCase()}`;
  const cached = getCached<FdaLabelExcerpt>(cacheKey);
  if (cached) return cached;

  const fields: Array<"generic_name" | "brand_name"> = [
    "generic_name",
    "brand_name",
  ];

  for (const field of fields) {
    try {
      const res = await fetch(buildSearchUrl(field, drugName), {
        signal: AbortSignal.timeout(6000),
        headers: { Accept: "application/json" },
      });

      if (!res.ok) continue;

      const data = (await res.json()) as {
        results?: Array<{
          drug_interactions?: string[];
          warnings_and_cautions?: string[];
          warnings?: string[];
          clinical_pharmacology?: string[];
        }>;
      };

      const record = data.results?.[0];
      if (!record) continue;

      const excerpt: FdaLabelExcerpt = {
        drugName,
        found: true,
        drugInteractions: trimSection(record.drug_interactions),
        warnings: trimSection(
          record.warnings_and_cautions ?? record.warnings
        ),
        clinicalPharmacology: trimSection(record.clinical_pharmacology),
      };

      setCached(cacheKey, excerpt, 1000 * 60 * 60 * 24);
      return excerpt;
    } catch {
      // Try next lookup strategy or fail gracefully
    }
  }

  const empty: FdaLabelExcerpt = {
    drugName,
    found: false,
    drugInteractions: "",
    warnings: "",
    clinicalPharmacology: "",
  };
  setCached(cacheKey, empty, 1000 * 60 * 30);
  return empty;
}
