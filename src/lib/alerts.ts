import { getCached, setCached } from "@/lib/cache";

export interface SafetyAlertItem {
  id: string;
  title: string;
  summary: string;
  date: string;
  url: string;
  source: "medwatch" | "recall";
  classification?: string;
  firm?: string;
  status?: string;
}

export interface SafetyAlertsPayload {
  alerts: SafetyAlertItem[];
  recalls: SafetyAlertItem[];
  fetchedAt: string;
  sourcesOk: {
    medwatch: boolean;
    openfdaRecalls: boolean;
  };
}

const MEDWATCH_RSS_URL =
  "https://www.fda.gov/about-fda/contact-fda/stay-informed/rss-feeds/medwatch/rss.xml";

function decodeEntities(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, num: string) =>
      String.fromCharCode(Number(num))
    )
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractTag(block: string, tag: string): string {
  const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i");
  const match = block.match(regex);
  return match ? decodeEntities(match[1]) : "";
}

function formatFdaDate(yyyymmdd?: string): string {
  if (!yyyymmdd || yyyymmdd.length !== 8) return yyyymmdd ?? "";
  return `${yyyymmdd.slice(0, 4)}-${yyyymmdd.slice(4, 6)}-${yyyymmdd.slice(6, 8)}`;
}

async function fetchMedWatchRss(): Promise<{
  items: SafetyAlertItem[];
  ok: boolean;
}> {
  try {
    const res = await fetch(MEDWATCH_RSS_URL, {
      signal: AbortSignal.timeout(7000),
      headers: {
        Accept: "application/rss+xml, application/xml, text/xml;q=0.9",
        "User-Agent": "PolyRxGraph/1.0 (https://github.com/raymond-wang-26/polyrx-graph)",
      },
    });
    if (!res.ok) return { items: [], ok: false };

    const xml = await res.text();
    const matches = xml.match(/<item\b[\s\S]*?<\/item>/gi) ?? [];
    const items: SafetyAlertItem[] = [];

    for (let i = 0; i < Math.min(matches.length, 20); i++) {
      const block = matches[i];
      const title = extractTag(block, "title");
      const link = extractTag(block, "link");
      const description = extractTag(block, "description");
      const pubDateRaw = extractTag(block, "pubDate");
      if (!title || !link) continue;

      let isoDate = pubDateRaw;
      const parsed = Date.parse(pubDateRaw);
      if (!Number.isNaN(parsed)) {
        isoDate = new Date(parsed).toISOString().slice(0, 10);
      }

      items.push({
        id: `medwatch-${i}-${link.slice(-24)}`,
        title,
        summary: description.slice(0, 320),
        date: isoDate,
        url: link,
        source: "medwatch",
      });
    }

    return { items, ok: items.length > 0 };
  } catch {
    return { items: [], ok: false };
  }
}

async function fetchOpenFdaRecalls(): Promise<{
  items: SafetyAlertItem[];
  ok: boolean;
}> {
  try {
    const params = new URLSearchParams({
      sort: "report_date:desc",
      limit: "18",
    });
    const apiKey = process.env.OPENFDA_API_KEY?.trim();
    if (apiKey) params.set("api_key", apiKey);

    const res = await fetch(
      `https://api.fda.gov/drug/enforcement.json?${params.toString()}`,
      {
        signal: AbortSignal.timeout(7000),
        headers: { Accept: "application/json" },
      }
    );
    if (!res.ok) return { items: [], ok: false };

    const data = (await res.json()) as {
      results?: Array<{
        recall_number?: string;
        product_description?: string;
        reason_for_recall?: string;
        classification?: string;
        recalling_firm?: string;
        report_date?: string;
        status?: string;
      }>;
    };

    const items: SafetyAlertItem[] = (data.results ?? []).map((rec, idx) => {
      const desc = (rec.product_description ?? "Drug product recall")
        .replace(/\s+/g, " ")
        .trim();
      const shortTitle = desc.length > 110 ? `${desc.slice(0, 107)}...` : desc;
      const recallNo = rec.recall_number ?? `recall-${idx}`;

      return {
        id: `recall-${recallNo}`,
        title: shortTitle,
        summary: (rec.reason_for_recall ?? "See official FDA recall notice.")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 320),
        date: formatFdaDate(rec.report_date),
        url: `https://www.accessdata.fda.gov/scripts/ires/index.cfm?Product=${encodeURIComponent(recallNo)}`,
        source: "recall",
        classification: rec.classification,
        firm: rec.recalling_firm,
        status: rec.status,
      };
    });

    return { items, ok: items.length > 0 };
  } catch {
    return { items: [], ok: false };
  }
}

export async function getSafetyAlerts(): Promise<SafetyAlertsPayload> {
  const cacheKey = "fda::safety-alerts::v1";
  const cached = getCached<SafetyAlertsPayload>(cacheKey);
  if (cached) return cached;

  const [medwatch, recalls] = await Promise.all([
    fetchMedWatchRss(),
    fetchOpenFdaRecalls(),
  ]);

  const payload: SafetyAlertsPayload = {
    alerts: medwatch.items,
    recalls: recalls.items,
    fetchedAt: new Date().toISOString(),
    sourcesOk: {
      medwatch: medwatch.ok,
      openfdaRecalls: recalls.ok,
    },
  };

  setCached(cacheKey, payload, 1000 * 60 * 20);
  return payload;
}
