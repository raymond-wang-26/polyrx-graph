import { normalizeCacheKey } from "@/lib/cache";
import type { AnalysisResult, ContextTag } from "@/lib/schemas";

export interface SampleStackPreset {
  id: string;
  label: string;
  shortDesc: string;
  items: string[];
  context: ContextTag[];
  fixture: AnalysisResult;
}

export const COMMON_SUPPLEMENTS = [
  "Magnesium",
  "St. John's Wort",
  "Fish Oil (Omega-3)",
  "Vitamin D3",
  "Ginkgo Biloba",
  "Turmeric (Curcumin)",
  "Melatonin",
  "Ashwagandha",
  "Biotin",
  "Zinc",
  "Calcium",
  "Iron",
  "CoQ10",
  "Potassium",
  "Valerian Root",
];

export const SAMPLE_PRESETS: SampleStackPreset[] = [
  {
    id: "cardio-pain",
    label: "Cardio + Pain Stack",
    shortDesc: "Metformin, Ibuprofen, Lisinopril, Magnesium",
    items: ["Metformin", "Ibuprofen", "Lisinopril", "Magnesium"],
    context: ["Renal caution"],
    fixture: {
      nodes: [
        {
          id: "metformin",
          label: "Metformin",
          type: "rx",
          drugClass: "Biguanide antihyperglycemic",
          keyPathways: ["Renal excretion (OCT2/MATE)", "Hepatic gluconeogenesis"],
          rxcui: "6809",
          source: "rxnorm",
        },
        {
          id: "ibuprofen",
          label: "Ibuprofen",
          type: "otc",
          drugClass: "NSAID (COX-1/COX-2 inhibitor)",
          keyPathways: ["Prostaglandin inhibition", "Renal afferent vasoconstriction", "CYP2C9"],
          rxcui: "5640",
          source: "rxnorm",
        },
        {
          id: "lisinopril",
          label: "Lisinopril",
          type: "rx",
          drugClass: "ACE inhibitor",
          keyPathways: ["RAAS blockade", "Renal efferent vasodilation", "Renal excretion"],
          rxcui: "29046",
          source: "rxnorm",
        },
        {
          id: "magnesium",
          label: "Magnesium",
          type: "supplement",
          drugClass: "Mineral supplement",
          keyPathways: ["GI absorption chelation", "Renal clearance"],
          rxcui: null,
          source: "unmapped_supplement",
        },
      ],
      edges: [
        {
          source: "ibuprofen",
          target: "lisinopril",
          severity: "major",
          mechanism:
            "NSAIDs block renal prostaglandins needed for afferent arteriole dilation while ACE inhibitors dilate the efferent arteriole, sharply lowering glomerular filtration pressure.",
          clinicalEffect:
            "Blunts blood-pressure lowering and elevates risk of acute kidney injury (AKI) and hyperkalemia — especially with renal caution, dehydration, or diuretic use.",
          practicalGuidance:
            "Avoid routine or prolonged NSAIDs with ACE inhibitors when possible. Ask a pharmacist or prescriber whether acetaminophen or topical options are safer for pain.",
          evidenceBasis: "fda_label",
          sourceExcerpt:
            "OpenFDA label warning: In patients who are elderly, volume-depleted, or with compromised renal function, co-administration of NSAIDs with ACE inhibitors may result in deterioration of renal function, including possible acute renal failure. NSAIDs may diminish the antihypertensive effect of ACE inhibitors.",
        },
        {
          source: "metformin",
          target: "ibuprofen",
          severity: "moderate",
          mechanism:
            "Metformin relies entirely on renal elimination. NSAID-induced drops in GFR can reduce metformin clearance and allow drug accumulation.",
          clinicalEffect:
            "Increased systemic metformin exposure, raising GI intolerance and — in severe renal impairment — rare lactic acidosis risk.",
          practicalGuidance:
            "Monitor kidney function (eGFR/creatinine) before using recurring NSAIDs and stay well hydrated. Discuss short-term alternatives with your care team.",
          evidenceBasis: "pharmacologic_inference",
          sourceExcerpt:
            "OpenFDA metformin labeling highlights increased lactic acidosis risk when acute renal impairment or nephrotoxic agents reduce renal clearance.",
        },
        {
          source: "lisinopril",
          target: "magnesium",
          severity: "minor",
          mechanism:
            "Both ACE inhibitors (via reduced aldosterone) and supplemental magnesium depend on kidney excretion, though clinical magnesium overload is uncommon with normal renal function.",
          clinicalEffect:
            "Generally well tolerated in healthy kidneys; mild additive accumulation risk only if kidney function is significantly reduced.",
          practicalGuidance:
            "Stick to standard daily supplement doses and check periodic labs if you have chronic kidney disease.",
          evidenceBasis: "supplement_note",
        },
        {
          source: "metformin",
          target: "lisinopril",
          severity: "additive",
          mechanism:
            "Lisinopril does not directly inhibit metformin metabolism, but mild improvements in insulin sensitivity alongside ACE inhibition have occasionally been associated with enhanced glucose lowering.",
          clinicalEffect:
            "Usually beneficial and commonly co-prescribed for diabetes kidney protection; rare additive risk of low blood sugar when combined with other glucose-lowering agents.",
          practicalGuidance:
            "Keep regular blood pressure, kidney, and potassium monitoring as recommended by your clinician.",
          evidenceBasis: "pharmacologic_inference",
        },
      ],
      overallSummary:
        "The highest-priority interaction in this stack is Ibuprofen + Lisinopril (Major), which can reduce blood-pressure control and strain kidney filtration—compounded by the Renal caution context and Metformin's reliance on renal clearance. Magnesium adds low-risk considerations when kidney function is monitored.",
      questionsForPharmacist: [
        "Given my blood-pressure medication (Lisinopril) and kidney context, what OTC pain reliever is safest instead of Ibuprofen?",
        "How often should kidney function (eGFR) and potassium be checked on this combination?",
        "Is my daily Magnesium dose and timing appropriate alongside Metformin?",
        "Are there warning signs of kidney strain or lactic acidosis I should watch for if I get dehydrated?",
      ],
      caveats: [
        "Built from public FDA label excerpts and pharmacologic context—does not account for your exact doses, lab values, or comorbidities.",
        "Supplement data (Magnesium) is less standardized in FDA drug labels than prescription drugs.",
      ],
    },
  },
  {
    id: "rx-supplement",
    label: "Rx + Supplement Stack",
    shortDesc: "Sertraline, St. John's Wort, Warfarin, Ginkgo Biloba",
    items: ["Sertraline", "St. John's Wort", "Warfarin", "Ginkgo Biloba"],
    context: ["Bleeding risk"],
    fixture: {
      nodes: [
        {
          id: "sertraline",
          label: "Sertraline",
          type: "rx",
          drugClass: "SSRI antidepressant",
          keyPathways: ["Serotonin reuptake inhibition", "CYP2D6 inhibitor", "Platelet serotonin"],
          rxcui: "36437",
          source: "rxnorm",
        },
        {
          id: "st-johns-wort",
          label: "St. John's Wort",
          type: "supplement",
          drugClass: "Herbal supplement",
          keyPathways: ["Serotonin activity", "CYP3A4/CYP2C9 induction", "P-gp induction"],
          rxcui: null,
          source: "unmapped_supplement",
        },
        {
          id: "warfarin",
          label: "Warfarin",
          type: "rx",
          drugClass: "Vitamin K antagonist anticoagulant",
          keyPathways: ["VKORC1 inhibition", "CYP2C9 / CYP3A4 metabolism"],
          rxcui: "11289",
          source: "rxnorm",
        },
        {
          id: "ginkgo-biloba",
          label: "Ginkgo Biloba",
          type: "supplement",
          drugClass: "Herbal supplement",
          keyPathways: ["PAF antagonism", "Antiplatelet activity", "CYP modulation"],
          rxcui: null,
          source: "unmapped_supplement",
        },
      ],
      edges: [
        {
          source: "sertraline",
          target: "st-johns-wort",
          severity: "major",
          mechanism:
            "Both agents increase central and peripheral serotonergic signaling, creating synergistic overstimulation of serotonin receptors.",
          clinicalEffect:
            "High risk of serotonin syndrome (agitation, tremor, rapid heart rate, fever, sweating, clonus) ranging from mild to life-threatening.",
          practicalGuidance:
            "Do not combine SSRIs with St. John's Wort. Discuss stopping or switching under prescriber guidance rather than abruptly altering prescription therapy.",
          evidenceBasis: "fda_label",
          sourceExcerpt:
            "OpenFDA SSRI labeling notes concomitant use with other serotonergic drugs, including St. John's Wort (Hypericum perforatum), may increase the risk of potentially life-threatening serotonin syndrome.",
        },
        {
          source: "st-johns-wort",
          target: "warfarin",
          severity: "major",
          mechanism:
            "St. John's Wort potently induces CYP2C9, CYP3A4, and P-glycoprotein, accelerating warfarin metabolism and reducing anticoagulant exposure.",
          clinicalEffect:
            "Clinically meaningful drop in INR and higher risk of blood clots; stopping St. John's Wort suddenly while on warfarin can conversely spike bleeding risk.",
          practicalGuidance:
            "Avoid initiating or discontinuing St. John's Wort without close prescriber supervision and frequent INR checks.",
          evidenceBasis: "fda_label",
          sourceExcerpt:
            "OpenFDA warfarin labeling cautions that herbal products such as St. John's Wort (Hypericum perforatum) may decrease warfarin exposure and require close INR monitoring.",
        },
        {
          source: "sertraline",
          target: "warfarin",
          severity: "moderate",
          mechanism:
            "SSRIs deplete platelet serotonin stores needed for normal clot aggregation, adding pharmacodynamic bleeding risk to anticoagulation.",
          clinicalEffect:
            "Elevated risk of GI and mucosal bleeding, especially with the Bleeding risk context tag.",
          practicalGuidance:
            "Watch for unusual bruising, dark stools, or nosebleeds and discuss gastroprotection or INR monitoring with your clinician.",
          evidenceBasis: "fda_label",
          sourceExcerpt:
            "OpenFDA SSRI labeling states concurrent use of SSRIs with anticoagulants such as warfarin may increase the risk of bleeding events.",
        },
        {
          source: "warfarin",
          target: "ginkgo-biloba",
          severity: "moderate",
          mechanism:
            "Ginkgo biloba inhibits platelet-activating factor (PAF) and may interfere with hemostasis alongside anticoagulants.",
          clinicalEffect:
            "Potential additive bleeding risk and unpredictable INR variability (case reports exist, though controlled trials vary).",
          practicalGuidance:
            "Share all herbal supplements with your anticoagulation clinic before starting or stopping them.",
          evidenceBasis: "supplement_note",
        },
        {
          source: "sertraline",
          target: "ginkgo-biloba",
          severity: "additive",
          mechanism:
            "Both agents mildly impair platelet aggregation through independent pathways (serotonin depletion vs. PAF antagonism).",
          clinicalEffect:
            "Additive bruising or minor bleeding tendency; severity is lower than warfarin combinations but relevant in a bleeding-risk context.",
          practicalGuidance:
            "Mention Ginkgo use when reviewing bleeding history or preparing for dental/surgical procedures.",
          evidenceBasis: "supplement_note",
        },
      ],
      overallSummary:
        "This Rx + supplement stack carries multiple high-priority warnings—particularly St. John's Wort with both Sertraline (serotonin syndrome) and Warfarin (enzyme induction reducing INR)—plus layered bleeding risk from Sertraline, Warfarin, and Ginkgo Biloba.",
      questionsForPharmacist: [
        "Is it safe to stop St. John's Wort, and do I need extra INR checks after stopping it while on Warfarin?",
        "Should I discontinue Ginkgo Biloba given the combined bleeding risk with Warfarin and Sertraline?",
        "What symptoms of serotonin syndrome or hidden GI bleeding require urgent evaluation?",
        "Could any safer non-interacting alternatives support mood or cognition goals?",
      ],
      caveats: [
        "Herbal supplements vary widely in active-compound potency by brand, which can amplify or change interaction severity.",
        "Educational visualization only—never stop Warfarin or Sertraline suddenly without medical guidance.",
      ],
    },
  },
  {
    id: "sleep-mood",
    label: "Sleep + Mood Stack",
    shortDesc: "Trazodone, Diphenhydramine, Melatonin",
    items: ["Trazodone", "Diphenhydramine", "Melatonin"],
    context: ["Older adult"],
    fixture: {
      nodes: [
        {
          id: "trazodone",
          label: "Trazodone",
          type: "rx",
          drugClass: "SARI antidepressant / sedative",
          keyPathways: ["5-HT2A/H1/alpha-1 blockade", "CYP3A4 metabolism"],
          rxcui: "10737",
          source: "rxnorm",
        },
        {
          id: "diphenhydramine",
          label: "Diphenhydramine",
          type: "otc",
          drugClass: "First-generation antihistamine",
          keyPathways: ["Central H1 antagonism", "Anticholinergic (M1) blockade", "CYP2D6 inhibitor"],
          rxcui: "3498",
          source: "rxnorm",
        },
        {
          id: "melatonin",
          label: "Melatonin",
          type: "supplement",
          drugClass: "Circadian hormone supplement",
          keyPathways: ["MT1/MT2 receptor agonism", "CYP1A2 metabolism"],
          rxcui: null,
          source: "unmapped_supplement",
        },
      ],
      edges: [
        {
          source: "trazodone",
          target: "diphenhydramine",
          severity: "moderate",
          mechanism:
            "Both block central histamine H1 receptors, producing additive CNS sedation; diphenhydramine also adds strong anticholinergic effects.",
          clinicalEffect:
            "Marked next-day grogginess, confusion, dry mouth, dizziness, and substantially higher fall risk—flagged as especially concerning in older adults.",
          practicalGuidance:
            "Avoid stacking OTC sedating antihistamines with prescription sleep aids. Consider non-anticholinergic sleep hygiene options reviewed with a clinician.",
          evidenceBasis: "pharmacologic_inference",
          sourceExcerpt:
            "OpenFDA labeling for CNS-active antihistamines warns that additive drowsiness occurs with other sedating medications and caution is advised in elderly patients.",
        },
        {
          source: "trazodone",
          target: "melatonin",
          severity: "additive",
          mechanism:
            "Melatonin supports circadian sleep onset while trazodone promotes sedation through distinct H1/5-HT2A receptor pathways.",
          clinicalEffect:
            "Mildly additive drowsiness or morning grogginess; generally lower risk than diphenhydramine stacking, though vivid dreams or dizziness can occur.",
          practicalGuidance:
            "Start with low-dose melatonin (0.5–3 mg) if approved by your prescriber and evaluate morning alertness before driving.",
          evidenceBasis: "supplement_note",
        },
        {
          source: "diphenhydramine",
          target: "melatonin",
          severity: "additive",
          mechanism:
            "Both encourage sleepiness via separate pathways (H1 antagonism vs. melatonin receptor activation).",
          clinicalEffect:
            "Increased residual sedation and psychomotor slowing compared with either agent alone.",
          practicalGuidance:
            "Review whether the OTC antihistamine is still needed, particularly given anticholinergic risks in older adults.",
          evidenceBasis: "supplement_note",
        },
      ],
      overallSummary:
        "Stacking Trazodone with Diphenhydramine creates additive sedation and anticholinergic burden that significantly elevates fall and confusion risk—especially for older adults. Melatonin carries a milder additive drowsiness profile.",
      questionsForPharmacist: [
        "Is Diphenhydramine appropriate for sleep in an older adult given anticholinergic and fall risks?",
        "Can I simplify this bedtime regimen to a single targeted option?",
        "What timing and dose of Melatonin minimizes next-morning grogginess?",
      ],
      caveats: [
        "OTC sleep products often contain hidden diphenhydramine or doxylamine under brand names—always check the active ingredients panel.",
        "This tool summarizes public labeling and pharmacologic principles rather than individual dosing guidance.",
      ],
    },
  },
];

const FIXTURE_MAP = new Map<string, AnalysisResult>(
  SAMPLE_PRESETS.map((preset) => [
    normalizeCacheKey(preset.items, preset.context),
    preset.fixture,
  ])
);

const FIXTURE_BY_ITEMS_MAP = new Map<string, AnalysisResult>(
  SAMPLE_PRESETS.map((preset) => [
    normalizeCacheKey(preset.items, []),
    preset.fixture,
  ])
);

export function findPresetFixture(
  items: string[],
  context: string[]
): AnalysisResult | null {
  const exact = FIXTURE_MAP.get(normalizeCacheKey(items, context));
  if (exact) return exact;
  return FIXTURE_BY_ITEMS_MAP.get(normalizeCacheKey(items, [])) ?? null;
}

export function buildDemoFallbackResult(
  items: string[],
  context: string[],
  sources: Array<{
    name: string;
    normalizedName: string;
    rxcui: string | null;
    source: "rxnorm" | "unmapped_supplement" | "unknown";
    hasFdaLabel: boolean;
  }>
): AnalysisResult {
  const matched = findPresetFixture(items, context);
  if (matched) return matched;

  const nodes = sources.map((item) => {
    const isSupplement =
      item.source === "unmapped_supplement" ||
      COMMON_SUPPLEMENTS.some(
        (s) => s.toLowerCase() === item.name.trim().toLowerCase()
      );
    return {
      id: item.name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, ""),
      label: item.normalizedName || item.name,
      type: isSupplement ? ("supplement" as const) : ("rx" as const),
      drugClass: isSupplement
        ? "Supplement (demo placeholder)"
        : item.source === "unknown"
          ? "Unrecognized item"
          : "Medication (demo placeholder)",
      keyPathways: ["Live Gemini synthesis required for pathway mapping"],
      rxcui: item.rxcui,
      source: item.source,
    };
  });

  const edges = [];
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      edges.push({
        source: nodes[i].id,
        target: nodes[j].id,
        severity: "none_known" as const,
        mechanism:
          "Configure GEMINI_API_KEY (and disable DEMO_MODE) to generate a live interaction check grounded in OpenFDA labels.",
        clinicalEffect:
          "No pre-cached interaction fixture is stored for this custom combination.",
        practicalGuidance:
          "Try one of the built-in Sample Stack presets for a full interactive example, or add a Gemini API key in .env.local.",
        evidenceBasis:
          nodes[i].type === "supplement" || nodes[j].type === "supplement"
            ? ("supplement_note" as const)
            : ("pharmacologic_inference" as const),
      });
    }
  }

  return {
    nodes,
    edges,
    overallSummary: `Running in demo/fallback mode without live Gemini synthesis. Showing normalized records for ${items.join(", ")}. Select a Sample Stack preset for a fully populated interaction graph, or configure GEMINI_API_KEY in .env.local for live analysis.`,
    questionsForPharmacist: [
      `Are there any clinically significant interactions among ${items.join(", ")}?`,
      "Should any of these items be spaced apart during the day?",
      "Do any active ingredients overlap with OTC products I take?",
    ],
    caveats: [
      "No GEMINI_API_KEY is active, so custom stacks display placeholder edges rather than AI-synthesized mechanisms.",
      "Always confirm interactions with a licensed pharmacist or physician.",
    ],
  };
}
