import { GoogleGenAI, Type } from "@google/genai";
import {
  ComparisonBriefSchema,
  type AlignedReactionRow,
  type ComparisonBrief,
  type DrugFaersSummary,
  type OrganSystem,
} from "@/lib/compare-schemas";

const ORGAN_SYSTEM_ENUM = [
  "GI / Digestive",
  "Neurological",
  "Psychiatric",
  "Cardiovascular",
  "Dermatologic",
  "Metabolic / Endocrine",
  "General / Systemic",
  "Other",
];

const GEMINI_COMPARE_SCHEMA = {
  type: Type.OBJECT,
  required: [
    "mappedTerms",
    "sharedClassEffects",
    "notableDifferences",
    "interpretationCaveats",
  ],
  properties: {
    mappedTerms: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ["meddraTerm", "plainEnglish", "organSystem"],
        properties: {
          meddraTerm: { type: Type.STRING },
          plainEnglish: { type: Type.STRING },
          organSystem: { type: Type.STRING, enum: ORGAN_SYSTEM_ENUM },
        },
      },
    },
    sharedClassEffects: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    notableDifferences: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ["drug", "observation", "relativeSignalNote"],
        properties: {
          drug: { type: Type.STRING },
          observation: { type: Type.STRING },
          relativeSignalNote: { type: Type.STRING },
        },
      },
    },
    interpretationCaveats: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
};

function guessOrganSystem(term: string): OrganSystem {
  const t = term.toLowerCase();
  if (/nausea|vomit|diarrh|constipat|abdominal|dyspeps|stomach|gastro|pancreat|reflux|flatulen|appetite/.test(t)) {
    return "GI / Digestive";
  }
  if (/headache|dizz|somnol|sedat|tremor|neuropath|paresth|seizure|migraine/.test(t)) {
    return "Neurological";
  }
  if (/anxiety|depress|insomnia|suicid|agitat|mood|confus|hallucin|panic|psychiatric/.test(t)) {
    return "Psychiatric";
  }
  if (/hypertens|hypotens|tachycard|bradycard|palpitat|cardiac|myocard|heart|arrhythm|chest/.test(t)) {
    return "Cardiovascular";
  }
  if (/rash|prurit|urticar|alopec|skin|erythema|dermat/.test(t)) {
    return "Dermatologic";
  }
  if (/weight|hypoglyc|hyperglyc|diabet|thyroid|metabolic|blood glucose|cholesterol/.test(t)) {
    return "Metabolic / Endocrine";
  }
  if (/fatigue|pyrex|fever|pain|asthen|malaise|oedema|edema|chills|injection site/.test(t)) {
    return "General / Systemic";
  }
  return "Other";
}

export function buildDeterministicBrief(
  drugs: DrugFaersSummary[],
  rows: AlignedReactionRow[]
): ComparisonBrief {
  const mappedTerms = rows.map((row) => ({
    meddraTerm: row.meddraTerm,
    plainEnglish: row.meddraTerm,
    organSystem: guessOrganSystem(row.meddraTerm),
  }));

  const shared = rows
    .filter((row) =>
      drugs.every((d) => (row.values[d.inputName]?.sharePct ?? 0) >= 1)
    )
    .slice(0, 4)
    .map((r) => `${r.meddraTerm} appears across all selected drugs.`);

  const differences = drugs
    .filter((d) => d.found && d.reactions[0])
    .map((d) => ({
      drug: d.inputName,
      observation: `Most frequently reported reaction: ${d.reactions[0].term}.`,
      relativeSignalNote: `${d.reactions[0].sharePct}% of ${d.totalReports.toLocaleString()} matching FAERS reports.`,
    }));

  return {
    mappedTerms,
    sharedClassEffects:
      shared.length > 0
        ? shared
        : ["No single reaction exceeded 1% of reports across every selected drug."],
    notableDifferences: differences,
    interpretationCaveats: [
      "OpenFDA FAERS counts reflect voluntary post-market reports—never verified incidence rates or causation.",
      "Differences in prescribing volume, market launch age, and media attention strongly affect reporting shares.",
      "Confounding by indication (symptoms of the underlying condition) can inflate reported terms.",
    ],
  };
}

export async function enrichComparisonWithGemini(
  drugs: DrugFaersSummary[],
  rows: AlignedReactionRow[]
): Promise<{ brief: ComparisonBrief; model: string }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || /^your_/i.test(apiKey)) {
    throw new Error("MISSING_GEMINI_API_KEY");
  }

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  const ai = new GoogleGenAI({ apiKey });

  const compactPayload = {
    drugs: drugs.map((d) => ({
      name: d.inputName,
      totalReports: d.totalReports,
    })),
    normalizedReactionSharesPct: rows.map((row) => ({
      meddraTerm: row.meddraTerm,
      sharesByDrug: Object.fromEntries(
        Object.entries(row.values).map(([drug, val]) => [
          drug,
          `${val.sharePct}% (${val.count})`,
        ])
      ),
    })),
  };

  const systemInstruction = `You are a pharmacovigilance data analyst helping PolyRx users interpret normalized OpenFDA FAERS reporting shares.

Rules:
1. Return strictly valid JSON matching the requested schema.
2. In "mappedTerms", include every provided "meddraTerm" with a clear, everyday "plainEnglish" label and accurate "organSystem".
3. NEVER claim one drug is "safer", "better", or "causes" a side effect based on FAERS data. Always phrase observations as relative reporting proportions (e.g., "reported proportionally more often in FAERS").
4. Highlight 2–4 concise sharedClassEffects and 2–4 notableDifferences grounded strictly in the provided percentages.
5. Always include 2–3 concrete interpretationCaveats (prescribing volume, reporting bias, confounding by indication).`;

  const response = await ai.models.generateContent({
    model,
    contents: JSON.stringify(compactPayload, null, 2),
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: GEMINI_COMPARE_SCHEMA,
      temperature: 0.2,
    },
  });

  const rawText = response.text?.trim();
  if (!rawText) {
    throw new Error("EMPTY_GEMINI_RESPONSE");
  }

  const validated = ComparisonBriefSchema.parse(JSON.parse(rawText));
  return { brief: validated, model };
}
