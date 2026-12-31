import { z } from "zod";

export const ContextTagSchema = z.enum([
  "Renal caution",
  "Older adult",
  "Bleeding risk",
  "Hepatic caution",
  "Pregnancy / lactation",
]);

export type ContextTag = z.infer<typeof ContextTagSchema>;

export const CONTEXT_TAGS: ContextTag[] = [
  "Renal caution",
  "Older adult",
  "Bleeding risk",
  "Hepatic caution",
  "Pregnancy / lactation",
];

export const SeveritySchema = z.enum([
  "major",
  "moderate",
  "additive",
  "minor",
  "none_known",
]);

export type Severity = z.infer<typeof SeveritySchema>;

export const EvidenceBasisSchema = z.enum([
  "fda_label",
  "pharmacologic_inference",
  "supplement_note",
]);

export type EvidenceBasis = z.infer<typeof EvidenceBasisSchema>;

export const NodeTypeSchema = z.enum(["rx", "otc", "supplement"]);
export type NodeType = z.infer<typeof NodeTypeSchema>;

export const AnalysisNodeSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  type: NodeTypeSchema,
  drugClass: z.string().min(1),
  keyPathways: z.array(z.string()),
  rxcui: z.string().nullable().optional(),
  source: z
    .enum(["rxnorm", "unmapped_supplement", "unknown"])
    .optional(),
});

export type AnalysisNode = z.infer<typeof AnalysisNodeSchema>;

export const InteractionPairSchema = z.object({
  source: z.string().min(1),
  target: z.string().min(1),
  severity: SeveritySchema,
  mechanism: z.string().min(1),
  clinicalEffect: z.string().min(1),
  practicalGuidance: z.string().min(1),
  evidenceBasis: EvidenceBasisSchema,
  sourceExcerpt: z.string().optional(),
});

export type InteractionPair = z.infer<typeof InteractionPairSchema>;

export const AnalysisResultSchema = z.object({
  nodes: z.array(AnalysisNodeSchema),
  edges: z.array(InteractionPairSchema),
  overallSummary: z.string().min(1),
  questionsForPharmacist: z.array(z.string()),
  caveats: z.array(z.string()),
});

export type AnalysisResult = z.infer<typeof AnalysisResultSchema>;

export const AnalyzeRequestSchema = z.object({
  items: z
    .array(z.string().trim().min(1, "Item cannot be empty").max(80))
    .min(2, "Add at least 2 medications or supplements to compare.")
    .max(10, "You can compare up to 10 items at a time."),
  context: z.array(z.string().trim().max(40)).max(6).default([]),
});

export type AnalyzeRequest = z.infer<typeof AnalyzeRequestSchema>;

export const AnalyzeApiResponseSchema = AnalysisResultSchema.extend({
  meta: z.object({
    mode: z.enum(["live", "demo", "fallback"]),
    cached: z.boolean(),
    model: z.string().nullable(),
    analyzedAt: z.string(),
    contextApplied: z.array(z.string()),
    notice: z.string().optional(),
    sources: z.array(
      z.object({
        name: z.string(),
        normalizedName: z.string(),
        rxcui: z.string().nullable(),
        source: z.enum(["rxnorm", "unmapped_supplement", "unknown"]),
        hasFdaLabel: z.boolean(),
        activeIngredients: z.array(z.string()).optional(),
      })
    ),
    duplicateIngredients: z
      .array(
        z.object({
          ingredient: z.string(),
          items: z.array(z.string()),
        })
      )
      .optional(),
  }),
});

export type AnalyzeApiResponse = z.infer<typeof AnalyzeApiResponseSchema>;

export const NormalizeSuggestionSchema = z.object({
  name: z.string(),
  rxcui: z.string().nullable(),
  source: z.enum(["rxnorm", "supplement_catalog", "fallback"]),
  score: z.number().optional(),
});

export type NormalizeSuggestion = z.infer<typeof NormalizeSuggestionSchema>;
