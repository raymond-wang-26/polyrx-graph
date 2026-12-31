import { EXTENDED_DRUG_CATALOG } from "@/lib/drugs-extended";
import { EXTRA_DRUG_CATALOG } from "@/lib/drugs-extra";
import type { NodeType } from "@/lib/schemas";

export interface DrugProfile {
  slug: string;
  name: string;
  brandNames: string[];
  type: NodeType;
  drugClass: string;
  rxcui: string | null;
  summary: string;
  commonUses: string[];
  keyPathways: string[];
  interactionHighlights: string[];
  cautions: string[];
  compareWith: string[];
}

const CORE_DRUG_CATALOG: DrugProfile[] = [
  {
    slug: "acetaminophen",
    name: "Acetaminophen",
    brandNames: ["Tylenol", "Panadol", "Excedrin (combo)", "NyQuil (combo)"],
    type: "otc",
    drugClass: "Analgesic / Antipyretic",
    rxcui: "161",
    summary:
      "First-line OTC pain reliever and fever reducer that acts mainly in the central nervous system with minimal anti-inflammatory or GI-mucosal effects at standard doses.",
    commonUses: ["Headache & tension pain", "Fever reduction", "Osteoarthritis / mild aches"],
    keyPathways: ["Hepatic glucuronidation/sulfation", "CYP2E1 (minor, NAPQI metabolite)"],
    interactionHighlights: [
      "Hidden duplicate ingredient across dozens of cold, flu, sinus, and sleep combo products.",
      "High-dose chronic use can raise INR alongside Warfarin.",
      "Heavy alcohol intake amplifies liver toxicity risk.",
    ],
    cautions: [
      "Track total daily mg across all prescription and OTC combo products.",
      "Use extra caution with liver disease or regular alcohol consumption.",
    ],
    compareWith: ["Ibuprofen", "Warfarin", "Naproxen"],
  },
  {
    slug: "ibuprofen",
    name: "Ibuprofen",
    brandNames: ["Motrin", "Advil", "Nuprin"],
    type: "otc",
    drugClass: "NSAID (COX-1 / COX-2 inhibitor)",
    rxcui: "5640",
    summary:
      "Common over-the-counter anti-inflammatory pain reliever. Effective for inflammatory pain, but blocks protective prostaglandins in the stomach lining and kidneys.",
    commonUses: ["Muscle/joint inflammation", "Menstrual cramps", "Fever & dental pain"],
    keyPathways: ["COX-1/COX-2 inhibition", "Renal afferent vasoconstriction", "CYP2C9"],
    interactionHighlights: [
      "Major risk with ACE inhibitors (Lisinopril) and ARBs—especially alongside diuretics or renal caution.",
      "Increases bleeding risk with Warfarin, Aspirin, and SSRIs (Sertraline).",
      "Can reduce Metformin clearance if kidney filtration dips.",
    ],
    cautions: [
      "Never double up with Motrin, Advil, or Naproxen (same NSAID class).",
      "Avoid prolonged use with kidney disease, ulcers, or heart failure unless advised.",
    ],
    compareWith: ["Lisinopril", "Metformin", "Warfarin"],
  },
  {
    slug: "naproxen",
    name: "Naproxen",
    brandNames: ["Aleve", "Naprosyn", "Anaprox"],
    type: "otc",
    drugClass: "Long-acting NSAID",
    rxcui: "7258",
    summary:
      "Longer-acting NSAID taken every 8–12 hours. Shares the same kidney, stomach, and cardiovascular precautions as ibuprofen.",
    commonUses: ["Arthritis & back pain", "Tendonitis", "Long-duration fever/ache relief"],
    keyPathways: ["COX-1/COX-2 inhibition", "CYP2C9 / CYP1A2", "Renal excretion"],
    interactionHighlights: [
      "Duplicates Ibuprofen/Motrin/Advil—do not stack multiple NSAIDs.",
      "Amplifies bleeding risk with anticoagulants and SSRIs.",
      "Raises acute kidney injury risk with Lisinopril or diuretics.",
    ],
    cautions: [
      "Take with food or water if stomach upset occurs.",
      "Check with a clinician before chronic use in older adults.",
    ],
    compareWith: ["Ibuprofen", "Lisinopril", "Aspirin"],
  },
  {
    slug: "aspirin",
    name: "Aspirin",
    brandNames: ["Bayer", "Ecotrin", "Bufferin"],
    type: "otc",
    drugClass: "Salicylate / Antiplatelet NSAID",
    rxcui: "1191",
    summary:
      "Irreversibly inhibits platelet COX-1 for cardiovascular protection at low doses and relieves pain/fever at higher doses.",
    commonUses: ["Secondary heart/stroke prevention", "Acute pain & fever"],
    keyPathways: ["Irreversible COX-1 platelet acetylation", "Hepatic & renal clearance"],
    interactionHighlights: [
      "Ibuprofen taken right before low-dose aspirin can block aspirin's cardioprotective platelet binding.",
      "Additive bleeding risk with Warfarin, SSRIs, Fish Oil, and Ginkgo Biloba.",
    ],
    cautions: [
      "Do not start or stop daily preventive aspirin without clinician guidance.",
    ],
    compareWith: ["Ibuprofen", "Warfarin", "Sertraline"],
  },
  {
    slug: "metformin",
    name: "Metformin",
    brandNames: ["Glucophage", "Glumetza", "Fortamet"],
    type: "rx",
    drugClass: "Biguanide antihyperglycemic",
    rxcui: "6809",
    summary:
      "Cornerstone oral medication for type 2 diabetes that lowers hepatic glucose output and improves insulin sensitivity without causing weight gain.",
    commonUses: ["Type 2 diabetes", "Insulin resistance", "PCOS (off-label)"],
    keyPathways: ["Renal tubular excretion (OCT2/MATE)", "AMPK activation"],
    interactionHighlights: [
      "Cleared strictly by the kidneys—dehydration or nephrotoxic NSAIDs can raise drug levels.",
      "Long-term use is associated with gradual vitamin B12 depletion.",
    ],
    cautions: [
      "Periodic kidney function (eGFR) and vitamin B12 monitoring are commonly recommended.",
    ],
    compareWith: ["Ibuprofen", "Lisinopril", "Magnesium"],
  },
  {
    slug: "lisinopril",
    name: "Lisinopril",
    brandNames: ["Prinivil", "Zestril"],
    type: "rx",
    drugClass: "ACE inhibitor",
    rxcui: "29046",
    summary:
      "Widely prescribed blood-pressure and kidney-protective medication that relaxes blood vessels by blocking angiotensin-converting enzyme.",
    commonUses: ["Hypertension", "Heart failure", "Diabetic kidney protection"],
    keyPathways: ["RAAS blockade", "Renal efferent dilation", "Renal clearance"],
    interactionHighlights: [
      "Classic 'triple whammy' kidney risk when paired with NSAIDs (Ibuprofen/Naproxen) and diuretics.",
      "Can raise potassium levels—be mindful of potassium supplements and salt substitutes.",
    ],
    cautions: [
      "Monitor blood pressure, creatinine/eGFR, and potassium periodically.",
    ],
    compareWith: ["Ibuprofen", "Metformin", "Magnesium"],
  },
  {
    slug: "warfarin",
    name: "Warfarin",
    brandNames: ["Coumadin", "Jantoven"],
    type: "rx",
    drugClass: "Vitamin K antagonist anticoagulant",
    rxcui: "11289",
    summary:
      "Oral blood thinner with a narrow therapeutic window tracked via INR. Highly sensitive to CYP2C9/3A4 inducers, inhibitors, vitamin K intake, and herbal supplements.",
    commonUses: ["Atrial fibrillation stroke prevention", "DVT / pulmonary embolism", "Mechanical valves"],
    keyPathways: ["VKORC1 inhibition", "CYP2C9 (S-enantiomer) & CYP3A4"],
    interactionHighlights: [
      "St. John's Wort induces CYP enzymes and can sharply lower INR (clot risk).",
      "NSAIDs, SSRIs, Ginkgo Biloba, and Fish Oil increase bleeding risk.",
      "High-dose Acetaminophen can nudge INR upward over several days.",
    ],
    cautions: [
      "Never start or stop OTC meds or herbals without checking with your anticoagulation team.",
    ],
    compareWith: ["St. John's Wort", "Ibuprofen", "Sertraline"],
  },
  {
    slug: "sertraline",
    name: "Sertraline",
    brandNames: ["Zoloft"],
    type: "rx",
    drugClass: "SSRI antidepressant",
    rxcui: "36437",
    summary:
      "First-line selective serotonin reuptake inhibitor used for depression and anxiety disorders. Moderately inhibits CYP2D6 and alters platelet serotonin.",
    commonUses: ["Major depressive disorder", "Anxiety / panic / OCD", "PTSD"],
    keyPathways: ["Serotonin transporter (SERT)", "CYP2D6 inhibitor", "Platelet serotonin"],
    interactionHighlights: [
      "Major serotonin-syndrome risk when combined with St. John's Wort or other serotonergic agents.",
      "Additive GI/mucosal bleeding risk with NSAIDs (Ibuprofen) and anticoagulants (Warfarin).",
    ],
    cautions: [
      "Do not discontinue abruptly—prescribers typically taper SSRIs gradually.",
    ],
    compareWith: ["St. John's Wort", "Warfarin", "Ibuprofen"],
  },
  {
    slug: "atorvastatin",
    name: "Atorvastatin",
    brandNames: ["Lipitor"],
    type: "rx",
    drugClass: "HMG-CoA reductase inhibitor (Statin)",
    rxcui: "83367",
    summary:
      "High-intensity statin that lowers LDL cholesterol and cardiovascular risk. Metabolized largely via CYP3A4.",
    commonUses: ["Hyperlipidemia", "Cardiovascular risk reduction"],
    keyPathways: ["HMG-CoA reductase inhibition", "CYP3A4", "OATP1B1 transporter"],
    interactionHighlights: [
      "Strong CYP3A4 inhibitors (and large amounts of grapefruit juice) increase statin levels and muscle-ache risk.",
      "St. John's Wort induces CYP3A4 and may reduce atorvastatin effectiveness.",
    ],
    cautions: [
      "Report unexplained muscle pain, weakness, or dark urine promptly.",
    ],
    compareWith: ["St. John's Wort", "Omeprazole", "CoQ10"],
  },
  {
    slug: "omeprazole",
    name: "Omeprazole",
    brandNames: ["Prilosec", "Zegerid"],
    type: "otc",
    drugClass: "Proton pump inhibitor (PPI)",
    rxcui: "7646",
    summary:
      "Reduces stomach acid production by blocking gastric proton pumps. Strong inhibitor of CYP2C19 and alters pH-dependent drug absorption.",
    commonUses: ["GERD / acid reflux", "Peptic ulcer protection", "Frequent heartburn"],
    keyPathways: ["Gastric H+/K+-ATPase", "CYP2C19 inhibitor", "Gastric pH"],
    interactionHighlights: [
      "Reduces activation of Clopidogrel via CYP2C19 (pharmacists often prefer pantoprazole).",
      "Long-term acid suppression can lower absorption of magnesium, B12, and iron.",
    ],
    cautions: [
      "Review long-term PPI therapy periodically with your prescriber.",
    ],
    compareWith: ["Magnesium", "Iron", "Atorvastatin"],
  },
  {
    slug: "levothyroxine",
    name: "Levothyroxine",
    brandNames: ["Synthroid", "Levoxyl", "Unithroid"],
    type: "rx",
    drugClass: "Synthetic thyroid hormone (T4)",
    rxcui: "10582",
    summary:
      "Standard hormone replacement for hypothyroidism. Extremely sensitive to mineral/food chelation and lab-assay interference.",
    commonUses: ["Hypothyroidism", "Thyroid hormone replacement"],
    keyPathways: ["GI absorption (chelation-sensitive)", "Peripheral T4→T3 deiodination"],
    interactionHighlights: [
      "Calcium, Iron, and Magnesium bind levothyroxine in the gut—commonly spaced ~4 hours apart.",
      "OTC Biotin supplements do not change hormone levels, but can falsely skew TSH/T4 blood tests.",
    ],
    cautions: [
      "Take consistently on an empty stomach and disclose biotin before thyroid labs.",
    ],
    compareWith: ["Biotin", "Magnesium", "Calcium"],
  },
  {
    slug: "trazodone",
    name: "Trazodone",
    brandNames: ["Desyrel", "Oleptro"],
    type: "rx",
    drugClass: "SARI antidepressant / sedative",
    rxcui: "10737",
    summary:
      "Atypical antidepressant frequently prescribed at lower doses for sleep onset and maintenance. Metabolized heavily by CYP3A4.",
    commonUses: ["Insomnia (low-dose off-label)", "Major depressive disorder"],
    keyPathways: ["5-HT2A/H1/alpha-1 blockade", "CYP3A4 metabolism"],
    interactionHighlights: [
      "Additive drowsiness, dizziness, and fall risk with Diphenhydramine or Melatonin—especially in older adults.",
      "Serotonergic stacking risk with SSRIs or St. John's Wort.",
    ],
    cautions: [
      "Stand up slowly due to orthostatic blood-pressure drops.",
    ],
    compareWith: ["Diphenhydramine", "Melatonin", "Sertraline"],
  },
  {
    slug: "diphenhydramine",
    name: "Diphenhydramine",
    brandNames: ["Benadryl", "ZzzQuil", "Tylenol PM (combo)"],
    type: "otc",
    drugClass: "First-generation antihistamine",
    rxcui: "3498",
    summary:
      "Sedating antihistamine found in allergy remedies and many OTC nighttime sleep aids. Carries strong anticholinergic effects.",
    commonUses: ["Short-term allergy relief", "Occasional insomnia"],
    keyPathways: ["Central H1 antagonism", "Anticholinergic (M1)", "CYP2D6 inhibitor"],
    interactionHighlights: [
      "Hidden ingredient in 'PM' pain/cold products (risk of duplicate dosing).",
      "Stacks sedation and confusion risk with Trazodone and Melatonin.",
    ],
    cautions: [
      "Flagged on Beers Criteria as potentially inappropriate for older adults due to fall/delirium risk.",
    ],
    compareWith: ["Trazodone", "Melatonin", "Acetaminophen"],
  },
  {
    slug: "st-johns-wort",
    name: "St. John's Wort",
    brandNames: ["Hypericum perforatum"],
    type: "supplement",
    drugClass: "Herbal supplement",
    rxcui: null,
    summary:
      "Popular botanical used for mild low mood—and one of the strongest herbal drug-interaction drivers due to enzyme induction and serotonergic activity.",
    commonUses: ["Mood support (OTC herbal)"],
    keyPathways: ["Potent CYP3A4 / CYP2C9 / P-gp inducer", "Serotonin activity"],
    interactionHighlights: [
      "Major serotonin syndrome risk with SSRIs (Sertraline) and SNRIs.",
      "Drastically lowers blood levels of Warfarin, oral contraceptives, statins, and transplant drugs.",
    ],
    cautions: [
      "Always disclose St. John's Wort before starting any prescription drug.",
    ],
    compareWith: ["Sertraline", "Warfarin", "Atorvastatin"],
  },
  {
    slug: "magnesium",
    name: "Magnesium",
    brandNames: ["Magnesium Glycinate", "Magnesium Citrate", "Milk of Magnesia"],
    type: "supplement",
    drugClass: "Mineral supplement",
    rxcui: null,
    summary:
      "Essential mineral commonly supplemented for muscle cramps, constipation, or sleep support. Cleared by the kidneys and can chelate certain oral drugs.",
    commonUses: ["Dietary supplementation", "Mild constipation", "Sleep / relaxation"],
    keyPathways: ["GI divalent-cation chelation", "Renal clearance"],
    interactionHighlights: [
      "Binds thyroid meds (Levothyroxine) and some antibiotics in the GI tract if taken together.",
      "Accumulation risk increases in significant kidney impairment.",
    ],
    cautions: [
      "Space 2–4 hours away from thyroid hormone or fluoroquinolone/tetracycline antibiotics.",
    ],
    compareWith: ["Levothyroxine", "Metformin", "Lisinopril"],
  },
  {
    slug: "ginkgo-biloba",
    name: "Ginkgo Biloba",
    brandNames: ["EGb 761", "Ginkgo leaf extract"],
    type: "supplement",
    drugClass: "Herbal supplement",
    rxcui: null,
    summary:
      "Botanical extract frequently marketed for memory or circulation. Exhibits mild antiplatelet activity via PAF antagonism.",
    commonUses: ["Cognitive/memory marketing", "Peripheral circulation"],
    keyPathways: ["PAF antagonism", "Antiplatelet effect", "Mild CYP modulation"],
    interactionHighlights: [
      "Potential additive bleeding risk with Warfarin, Aspirin, NSAIDs, and SSRIs.",
    ],
    cautions: [
      "Pause disclosure prior to surgical or dental procedures if taking blood thinners.",
    ],
    compareWith: ["Warfarin", "Sertraline", "Aspirin"],
  },
  {
    slug: "melatonin",
    name: "Melatonin",
    brandNames: ["Melatonin IR/ER"],
    type: "supplement",
    drugClass: "Circadian hormone supplement",
    rxcui: null,
    summary:
      "Over-the-counter sleep-timing hormone widely used for jet lag and sleep onset. Metabolized chiefly by CYP1A2.",
    commonUses: ["Jet lag", "Sleep-onset timing"],
    keyPathways: ["MT1/MT2 receptor agonism", "CYP1A2 metabolism"],
    interactionHighlights: [
      "Mildly additive grogginess when combined with Trazodone or Diphenhydramine.",
      "Potency varies widely between supplement brands.",
    ],
    cautions: [
      "Assess morning alertness before driving when starting or combining sleep aids.",
    ],
    compareWith: ["Trazodone", "Diphenhydramine"],
  },
  {
    slug: "biotin",
    name: "Biotin",
    brandNames: ["Vitamin B7", "Hair/Skin/Nails gummies"],
    type: "supplement",
    drugClass: "Water-soluble vitamin supplement",
    rxcui: null,
    summary:
      "B-vitamin common in hair, skin, and nails supplements. Safe at normal dietary levels, yet high-dose supplements famously interfere with lab immunoassays.",
    commonUses: ["Hair/nail supplement marketing", "Biotin deficiency"],
    keyPathways: ["Streptavidin-biotin lab assay interference"],
    interactionHighlights: [
      "Can falsely skew thyroid labs (TSH, Free T4) and even troponin heart-attack tests.",
    ],
    cautions: [
      "Tell your clinician or lab before blood draws—many advise pausing high-dose biotin briefly beforehand.",
    ],
    compareWith: ["Levothyroxine"],
  },
];

export const DRUG_CATALOG: DrugProfile[] = [
  ...CORE_DRUG_CATALOG,
  ...EXTRA_DRUG_CATALOG,
  ...EXTENDED_DRUG_CATALOG,
];

export function getDrugBySlug(slug: string): DrugProfile | undefined {
  return DRUG_CATALOG.find((d) => d.slug === slug.toLowerCase());
}
