import { z } from "zod";

export const SexFilterSchema = z.enum(["all", "female", "male"]);
export type SexFilter = z.infer<typeof SexFilterSchema>;

export const AgeRangeFilterSchema = z.enum(["all", "18-64", "65+"]);
export type AgeRangeFilter = z.infer<typeof AgeRangeFilterSchema>;

export const CompareRequestSchema = z.object({
  drugs: z
    .array(z.string().trim().min(1).max(80))
    .min(2, "Enter at least 2 drugs to compare.")
    .max(4, "Compare up to 4 drugs at a time."),
  sex: SexFilterSchema.default("all"),
  ageRange: AgeRangeFilterSchema.default("all"),
});

export type CompareRequest = z.infer<typeof CompareRequestSchema>;

export const OrganSystemSchema = z.enum([
  "GI / Digestive",
  "Neurological",
  "Psychiatric",
  "Cardiovascular",
  "Dermatologic",
  "Metabolic / Endocrine",
  "General / Systemic",
  "Other",
]);

export type OrganSystem = z.infer<typeof OrganSystemSchema>;

export const MappedTermSchema = z.object({
  meddraTerm: z.string(),
  plainEnglish: z.string(),
  organSystem: OrganSystemSchema,
});

export const ComparisonBriefSchema = z.object({
  mappedTerms: z.array(MappedTermSchema),
  sharedClassEffects: z.array(z.string()),
  notableDifferences: z.array(
    z.object({
      drug: z.string(),
      observation: z.string(),
      relativeSignalNote: z.string(),
    })
  ),
  interpretationCaveats: z.array(z.string()),
});

export type ComparisonBrief = z.infer<typeof ComparisonBriefSchema>;

export interface DrugFaersSummary {
  inputName: string;
  queryName: string;
  rxcui: string | null;
  totalReports: number;
  found: boolean;
  topReaction: string | null;
  reactions: Array<{
    term: string;
    count: number;
    sharePct: number;
  }>;
}

export interface AlignedReactionRow {
  meddraTerm: string;
  plainEnglish: string;
  organSystem: OrganSystem;
  values: Record<
    string,
    {
      count: number;
      sharePct: number;
    }
  >;
  maxSharePct: number;
}

export interface CompareApiResponse {
  drugs: DrugFaersSummary[];
  rows: AlignedReactionRow[];
  brief: ComparisonBrief;
  meta: {
    sex: SexFilter;
    ageRange: AgeRangeFilter;
    aiMode: "live" | "deterministic";
    model: string | null;
    cached: boolean;
    comparedAt: string;
    notice?: string;
  };
}

export interface ComparePreset {
  id: string;
  label: string;
  drugs: string[];
  sex: SexFilter;
  ageRange: AgeRangeFilter;
}

export const COMPARE_PRESETS: ComparePreset[] = [
  {
    id: "glp1",
    label: "GLP-1: Semaglutide vs. Tirzepatide",
    drugs: ["Semaglutide", "Tirzepatide"],
    sex: "all",
    ageRange: "all",
  },
  {
    id: "ssri",
    label: "SSRIs: Sertraline vs. Escitalopram vs. Fluoxetine",
    drugs: ["Sertraline", "Escitalopram", "Fluoxetine"],
    sex: "all",
    ageRange: "all",
  },
  {
    id: "pain",
    label: "Pain: Ibuprofen vs. Naproxen vs. Acetaminophen",
    drugs: ["Ibuprofen", "Naproxen", "Acetaminophen"],
    sex: "all",
    ageRange: "all",
  },
];
