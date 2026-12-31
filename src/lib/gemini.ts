import { GoogleGenAI, Type } from "@google/genai";
import { makeDrugId } from "@/lib/cache";
import type { FdaLabelExcerpt } from "@/lib/openfda";
import type { NormalizedItem } from "@/lib/rxnorm";
import { AnalysisResultSchema, type AnalysisResult } from "@/lib/schemas";

const GEMINI_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  required: [
    "nodes",
    "edges",
    "overallSummary",
    "questionsForPharmacist",
    "caveats",
  ],
  properties: {
    nodes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ["id", "label", "type", "drugClass", "keyPathways"],
        properties: {
          id: { type: Type.STRING },
          label: { type: Type.STRING },
          type: { type: Type.STRING, enum: ["rx", "otc", "supplement"] },
          drugClass: { type: Type.STRING },
          keyPathways: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
      },
    },
    edges: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: [
          "source",
          "target",
          "severity",
          "mechanism",
          "clinicalEffect",
          "practicalGuidance",
          "evidenceBasis",
        ],
        properties: {
          source: { type: Type.STRING },
          target: { type: Type.STRING },
          severity: {
            type: Type.STRING,
            enum: ["major", "moderate", "additive", "minor", "none_known"],
          },
          mechanism: { type: Type.STRING },
          clinicalEffect: { type: Type.STRING },
          practicalGuidance: { type: Type.STRING },
          evidenceBasis: {
            type: Type.STRING,
            enum: ["fda_label", "pharmacologic_inference", "supplement_note"],
          },
          sourceExcerpt: { type: Type.STRING },
        },
      },
    },
    overallSummary: { type: Type.STRING },
    questionsForPharmacist: { type: Type.ARRAY, items: { type: Type.STRING } },
    caveats: { type: Type.ARRAY, items: { type: Type.STRING } },
  },
};

export interface GeminiAnalyzeInput {
  items: NormalizedItem[];
  excerpts: FdaLabelExcerpt[];
  context: string[];
}

export async function analyzeWithGemini(
  input: GeminiAnalyzeInput
): Promise<{ result: AnalysisResult; model: string }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("MISSING_GEMINI_API_KEY");
  }

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  const ai = new GoogleGenAI({ apiKey });

  const normalizedPayload = input.items.map((item) => {
    const fda = input.excerpts.find(
      (e) => e.drugName.toLowerCase() === item.name.toLowerCase()
    );
    return {
      id: makeDrugId(item.normalizedName || item.name),
      inputName: item.name,
      normalizedName: item.normalizedName,
      activeIngredients: item.activeIngredients,
      rxcui: item.rxcui,
      source: item.source,
      fdaLabelFound: fda?.found ?? false,
      fdaDrugInteractions: fda?.drugInteractions || "None retrieved",
      fdaWarnings: fda?.warnings || "None retrieved",
      fdaClinicalPharmacology: fda?.clinicalPharmacology || "None retrieved",
    };
  });

  const systemInstruction = `You are a pharmacology research assistant powering PolyRx Graph, an educational drug and supplement interaction explorer.

Rules:
1. Return strictly valid JSON matching the requested schema.
2. Include every provided item in "nodes" using the exact "id" values provided.
3. For every meaningful pair of items (and optionally key none_known pairs if helpful for completeness on small lists), create an edge in "edges" referencing valid node IDs. Never invent unknown node IDs.
4. Ground every "fda_label" edge strictly in the provided OpenFDA label excerpts, quoting or closely summarizing the relevant excerpt in "sourceExcerpt".
5. When an interaction is inferred from pharmacology rather than quoted in the FDA excerpts, set "evidenceBasis" to "pharmacologic_inference". When involving a supplement/herbal item lacking an FDA drug label, set "evidenceBasis" to "supplement_note".
6. Incorporate any user context tags (e.g., Renal caution, Older adult, Bleeding risk) when assessing severity and practical guidance.
7. Never diagnose or instruct users to stop prescribed medications abruptly; frame practicalGuidance as educational discussion points with a pharmacist or prescriber.`;

  const userPrompt = JSON.stringify(
    {
      patientContextTags: input.context,
      medicationsAndSupplements: normalizedPayload,
    },
    null,
    2
  );

  const response = await ai.models.generateContent({
    model,
    contents: userPrompt,
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: GEMINI_RESPONSE_SCHEMA,
      temperature: 0.2,
    },
  });

  const rawText = response.text?.trim();
  if (!rawText) {
    throw new Error("EMPTY_GEMINI_RESPONSE");
  }

  const parsedJson: unknown = JSON.parse(rawText);
  const validated = AnalysisResultSchema.parse(parsedJson);

  // Merge authoritative RxNorm metadata back onto nodes and verify edge references
  const itemById = new Map(
    input.items.map((item) => [
      makeDrugId(item.normalizedName || item.name),
      item,
    ])
  );
  const validNodeIds = new Set(validated.nodes.map((n) => n.id));

  const enrichedNodes = validated.nodes.map((node) => {
    const matched = itemById.get(node.id);
    return {
      ...node,
      rxcui: matched?.rxcui ?? null,
      source: matched?.source ?? "unknown",
    };
  });

  const safeEdges = validated.edges.filter(
    (edge) =>
      edge.source !== edge.target &&
      validNodeIds.has(edge.source) &&
      validNodeIds.has(edge.target)
  );

  return {
    result: {
      ...validated,
      nodes: enrichedNodes,
      edges: safeEdges,
    },
    model,
  };
}
