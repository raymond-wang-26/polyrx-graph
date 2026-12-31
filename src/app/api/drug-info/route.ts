import { NextRequest, NextResponse } from "next/server";
import { getCached, setCached } from "@/lib/cache";
import { normalizeDrugName } from "@/lib/rxnorm";

export interface DrugInfoPayload {
  name: string;
  rxcui: string | null;
  activeIngredients: string[];
  brandNames: string[];
  genericName: string | null;
  pharmacologicClass: string[];
  medlinePlusUrl: string | null;
  medlinePlusSummary: string | null;
  dailyMedUrl: string | null;
  dailyMedTitle: string | null;
  fdaLabel: {
    indications: string | null;
    warnings: string | null;
    interactions: string | null;
    adverseReactions: string | null;
  };
  topReactions: Array<{ term: string; count: number }>;
  totalReports: number | null;
}

function cleanExcerpt(values?: string[], max = 1400): string | null {
  if (!values || values.length === 0) return null;
  const text = values.join(" ").replace(/\s+/g, " ").trim();
  if (!text) return null;
  return text.length > max ? `${text.slice(0, max).trim()}...` : text;
}

async function fetchMedlinePlus(rxcui: string | null): Promise<{
  url: string | null;
  summary: string | null;
}> {
  if (!rxcui) return { url: null, summary: null };
  try {
    const url = `https://connect.medlineplus.gov/service?mainSearchCriteria.v.cs=2.16.840.1.113883.6.88&mainSearchCriteria.v.c=${encodeURIComponent(
      rxcui
    )}&knowledgeResponseType=application/json`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(5000),
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return { url: null, summary: null };
    const data = (await res.json()) as {
      feed?: {
        entry?: Array<{
          link?: Array<{ href?: string }>;
          summary?: { _value?: string };
        }>;
      };
    };
    const entry = data.feed?.entry?.[0];
    if (!entry) return { url: null, summary: null };
    const rawSummary = entry.summary?._value
      ?.replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    return {
      url: entry.link?.[0]?.href ?? null,
      summary: rawSummary ? rawSummary.slice(0, 360) : null,
    };
  } catch {
    return { url: null, summary: null };
  }
}

async function fetchDailyMed(name: string): Promise<{
  url: string | null;
  title: string | null;
}> {
  try {
    const url = `https://dailymed.nlm.nih.gov/dailymed/services/v2/spls.json?drug_name=${encodeURIComponent(
      name
    )}&pagesize=1`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(5000),
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return { url: null, title: null };
    const data = (await res.json()) as {
      data?: Array<{ setid?: string; title?: string }>;
    };
    const item = data.data?.[0];
    if (!item?.setid) return { url: null, title: null };
    return {
      url: `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${encodeURIComponent(
        item.setid
      )}`,
      title: item.title ?? null,
    };
  } catch {
    return { url: null, title: null };
  }
}

async function fetchOpenFdaLabelDetails(queryName: string): Promise<{
  brandNames: string[];
  genericName: string | null;
  pharmacologicClass: string[];
  fdaLabel: DrugInfoPayload["fdaLabel"];
}> {
  const empty = {
    brandNames: [],
    genericName: null,
    pharmacologicClass: [],
    fdaLabel: {
      indications: null,
      warnings: null,
      interactions: null,
      adverseReactions: null,
    },
  };
  const safeName = queryName.replace(/["\\]/g, "").trim();
  if (!safeName) return empty;
  const apiKey = process.env.OPENFDA_API_KEY?.trim();
  const keyParam = apiKey ? `&api_key=${encodeURIComponent(apiKey)}` : "";

  for (const field of ["generic_name", "brand_name"] as const) {
    try {
      const url = `https://api.fda.gov/drug/label.json?search=openfda.${field}:"${encodeURIComponent(
        safeName
      )}"&limit=1${keyParam}`;
      const res = await fetch(url, {
        signal: AbortSignal.timeout(6000),
        headers: { Accept: "application/json" },
      });
      if (!res.ok) continue;
      const data = (await res.json()) as {
        results?: Array<{
          openfda?: {
            brand_name?: string[];
            generic_name?: string[];
            pharm_class_epc?: string[];
            pharm_class_moa?: string[];
          };
          indications_and_usage?: string[];
          warnings_and_cautions?: string[];
          warnings?: string[];
          drug_interactions?: string[];
          adverse_reactions?: string[];
        }>;
      };
      const record = data.results?.[0];
      if (!record) continue;

      const brands = [
        ...new Set(
          (record.openfda?.brand_name ?? []).map((b) => b.trim()).filter(Boolean)
        ),
      ].slice(0, 6);
      const classes = [
        ...new Set([
          ...(record.openfda?.pharm_class_epc ?? []),
          ...(record.openfda?.pharm_class_moa ?? []),
        ]),
      ].slice(0, 4);

      return {
        brandNames: brands,
        genericName: record.openfda?.generic_name?.[0] ?? null,
        pharmacologicClass: classes,
        fdaLabel: {
          indications: cleanExcerpt(record.indications_and_usage),
          warnings: cleanExcerpt(
            record.warnings_and_cautions ?? record.warnings
          ),
          interactions: cleanExcerpt(record.drug_interactions),
          adverseReactions: cleanExcerpt(record.adverse_reactions, 1200),
        },
      };
    } catch {
      // Try next field
    }
  }

  return empty;
}

async function fetchFaersReactions(name: string): Promise<{
  topReactions: Array<{ term: string; count: number }>;
  totalReports: number | null;
}> {
  try {
    const safeName = name.replace(/["\\]/g, "").trim();
    const apiKey = process.env.OPENFDA_API_KEY?.trim();
    const keyParam = apiKey ? `&api_key=${encodeURIComponent(apiKey)}` : "";
    const countUrl = `https://api.fda.gov/drug/event.json?search=patient.drug.openfda.generic_name:"${encodeURIComponent(
      safeName
    )}"&count=patient.reaction.reactionmeddrapt.exact${keyParam}`;
    const totalUrl = `https://api.fda.gov/drug/event.json?search=patient.drug.openfda.generic_name:"${encodeURIComponent(
      safeName
    )}"&limit=1${keyParam}`;

    const [countRes, totalRes] = await Promise.all([
      fetch(countUrl, {
        signal: AbortSignal.timeout(5000),
        headers: { Accept: "application/json" },
      }),
      fetch(totalUrl, {
        signal: AbortSignal.timeout(5000),
        headers: { Accept: "application/json" },
      }),
    ]);

    const topReactions: Array<{ term: string; count: number }> = [];
    if (countRes.ok) {
      const countJson = (await countRes.json()) as {
        results?: Array<{ term: string; count: number }>;
      };
      for (const row of (countJson.results ?? []).slice(0, 8)) {
        topReactions.push({
          term: row.term
            .toLowerCase()
            .replace(/\b\w/g, (c) => c.toUpperCase()),
          count: row.count,
        });
      }
    }

    let totalReports: number | null = null;
    if (totalRes.ok) {
      const totalJson = (await totalRes.json()) as {
        meta?: { results?: { total?: number } };
      };
      totalReports = totalJson.meta?.results?.total ?? null;
    }

    return { topReactions, totalReports };
  } catch {
    return { topReactions: [], totalReports: null };
  }
}

export async function GET(req: NextRequest) {
  const name = req.nextUrl.searchParams.get("name")?.trim() ?? "";
  const requestedRxcui = req.nextUrl.searchParams.get("rxcui")?.trim() || null;

  if (!name) {
    return NextResponse.json({ error: "Missing drug name." }, { status: 400 });
  }

  const cacheKey = `drug-info::v2::${name.toLowerCase()}::${requestedRxcui ?? ""}`;
  const cached = getCached<DrugInfoPayload>(cacheKey);
  if (cached) return NextResponse.json(cached);

  // Auto-resolve RxCUI and generic active ingredients when missing
  const normalized = await normalizeDrugName(name);
  const resolvedRxcui = requestedRxcui || normalized.rxcui;
  const searchName = normalized.activeIngredients[0] || name;

  const [medlinePlus, dailyMed, labelDetails, faers] = await Promise.all([
    fetchMedlinePlus(resolvedRxcui),
    fetchDailyMed(searchName),
    fetchOpenFdaLabelDetails(searchName),
    fetchFaersReactions(searchName),
  ]);

  const payload: DrugInfoPayload = {
    name,
    rxcui: resolvedRxcui,
    activeIngredients: normalized.activeIngredients,
    brandNames: labelDetails.brandNames,
    genericName: labelDetails.genericName,
    pharmacologicClass: labelDetails.pharmacologicClass,
    medlinePlusUrl: medlinePlus.url,
    medlinePlusSummary: medlinePlus.summary,
    dailyMedUrl: dailyMed.url,
    dailyMedTitle: dailyMed.title,
    fdaLabel: labelDetails.fdaLabel,
    topReactions: faers.topReactions,
    totalReports: faers.totalReports,
  };

  setCached(cacheKey, payload, 1000 * 60 * 60 * 6);
  return NextResponse.json(payload);
}
