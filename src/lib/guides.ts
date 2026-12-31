export interface GuideSection {
  id: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  callout?: {
    title: string;
    body: string;
  };
}

export interface SafetyGuide {
  slug: string;
  title: string;
  category: "Mechanisms" | "OTC Safety" | "Supplements" | "Data Literacy" | "Checklists";
  readingTime: string;
  summary: string;
  keyTakeaways: string[];
  sections: GuideSection[];
  relatedDrugSlugs: string[];
  explorerDemo?: {
    label: string;
    items: string[];
    context?: string[];
  };
}

export const SAFETY_GUIDES: SafetyGuide[] = [
  {
    slug: "cyp450-basics",
    title: "CYP450 Basics: Why Drugs Compete in the Liver",
    category: "Mechanisms",
    readingTime: "4 min read",
    summary:
      "A plain-English primer on cytochrome P450 enzymes—how inhibitors raise drug exposure, how inducers lower effectiveness, and why certain pairs trigger major warnings.",
    keyTakeaways: [
      "Roughly three-quarters of common prescription drugs are cleared at least partially by CYP450 enzymes (especially CYP3A4, CYP2D6, CYP2C9, and CYP2C19).",
      "CYP inhibitors act like traffic jams—slowing breakdown and raising side-effect risk.",
      "CYP inducers act like extra highway lanes—speeding breakdown and reducing medication effectiveness.",
    ],
    sections: [
      {
        id: "what-is-cyp",
        heading: "What are CYP450 enzymes?",
        paragraphs: [
          "Cytochrome P450 (CYP450) enzymes are a family of liver and intestinal proteins that chemically modify medications so your body can eliminate them safely.",
          "Think of each enzyme—like CYP3A4 or CYP2C9—as a dedicated processing lane. When two drugs (or a drug and an herbal supplement or food) compete for or alter the same lane, blood levels can swing dramatically without changing your pill dose.",
        ],
      },
      {
        id: "inhibitors-vs-inducers",
        heading: "Inhibitors vs. Inducers",
        paragraphs: [
          "Interactions generally push enzyme activity in one of two directions:",
        ],
        bullets: [
          "Inhibitors slow down the enzyme, so the victim drug builds up (for example, strong CYP3A4 inhibitors or grapefruit juice raising Atorvastatin levels).",
          "Inducers speed up enzyme production, clearing the victim drug too fast (for example, St. John's Wort inducing CYP2C9/CYP3A4 and lowering Warfarin INR).",
          "Prodrug exceptions: some medications like Clopidogrel need an enzyme (CYP2C19) to switch ON—so an inhibitor like Omeprazole makes the drug weaker instead of stronger.",
        ],
        callout: {
          title: "Why stopping an inducer suddenly matters",
          body: "Enzyme induction takes days to build and days to wear off. Stopping St. John's Wort abruptly while keeping the same Warfarin dose can cause Warfarin levels and bleeding risk to rebound upward.",
        },
      },
      {
        id: "key-families",
        heading: "The 4 enzymes you will see most often in PolyRx Graph",
        paragraphs: ["When inspecting an interaction drawer, these four show up repeatedly:"],
        bullets: [
          "CYP3A4 — processes statins (Atorvastatin), Trazodone, many blood-pressure meds; induced by St. John's Wort.",
          "CYP2C9 — clears Warfarin (active S-enantiomer) and NSAIDs like Ibuprofen and Naproxen.",
          "CYP2C19 — activates Clopidogrel and is inhibited by Omeprazole.",
          "CYP2D6 — processes many antidepressants and is inhibited by Sertraline and Diphenhydramine.",
        ],
      },
    ],
    relatedDrugSlugs: ["warfarin", "atorvastatin", "omeprazole", "st-johns-wort"],
    explorerDemo: {
      label: "Inspect CYP induction on Warfarin + St. John's Wort",
      items: ["Warfarin", "St. John's Wort", "Sertraline"],
      context: ["Bleeding risk"],
    },
  },
  {
    slug: "rx-and-herbal-supplements",
    title: "Common Rx + Herbal Supplement Risks",
    category: "Supplements",
    readingTime: "5 min read",
    summary:
      "Because herbal and mineral supplements aren't standardized inside most EHR drug-interaction checkers, high-impact risks often go unnoticed until someone checks them explicitly.",
    keyTakeaways: [
      "Always include herbal extracts, minerals, and high-dose vitamins when reviewing your medication list.",
      "St. John's Wort is one of the highest-risk OTC botanicals for prescription interactions.",
      "Minerals like Magnesium, Calcium, and Iron can bind medications in the gut and prevent absorption.",
    ],
    sections: [
      {
        id: "why-missed",
        heading: "Why supplements are often missed in clinical checks",
        paragraphs: [
          "Prescription labels go through FDA approval with standardized active ingredients and structured interaction sections. Dietary supplements are regulated differently, so brand potency varies and EHR databases frequently lack complete herbal interaction rules.",
          "That makes Rx + supplement screening one of the most practical reasons to ask your pharmacist specifically about everything you take over the counter.",
        ],
      },
      {
        id: "high-impact-examples",
        heading: "High-impact examples to watch for",
        paragraphs: ["A few well-known combinations deserve extra attention:"],
        bullets: [
          "St. John's Wort + SSRIs (e.g., Sertraline): synergistic serotonin syndrome risk.",
          "St. John's Wort + Warfarin / oral contraceptives / statins: potent CYP3A4 & P-gp induction lowers effectiveness.",
          "Ginkgo Biloba or Fish Oil + Warfarin / Aspirin / NSAIDs: additive antiplatelet bleeding risk.",
          "Magnesium / Calcium / Iron + Levothyroxine: gut chelation can sharply cut thyroid hormone absorption unless spaced ~4 hours apart.",
          "High-dose Biotin + Lab blood draws: doesn't alter organs, but falsely skews TSH/T4 thyroid and troponin lab assays.",
        ],
      },
      {
        id: "practical-habits",
        heading: "Simple safety habits",
        paragraphs: [
          "Bring actual bottles (or clear photos of Supplement Facts panels) to pharmacy reviews—proprietary blends sometimes hide multiple active botanicals under one label.",
        ],
      },
    ],
    relatedDrugSlugs: ["st-johns-wort", "ginkgo-biloba", "magnesium", "biotin"],
    explorerDemo: {
      label: "Open Rx + Supplement Stack",
      items: ["Sertraline", "St. John's Wort", "Warfarin", "Ginkgo Biloba"],
      context: ["Bleeding risk"],
    },
  },
  {
    slug: "otc-double-dosing-checklist",
    title: "OTC Double-Dosing Checklist",
    category: "OTC Safety",
    readingTime: "3 min read",
    summary:
      "Multi-symptom cold, flu, sinus, and 'PM' sleep products routinely hide the same active ingredients under different brand names. Here is how to spot duplicates quickly.",
    keyTakeaways: [
      "Always compare the 'Active Ingredient' line on Drug Facts panels—never rely on brand names alone.",
      "Tylenol = acetaminophen; Motrin & Advil = ibuprofen; Aleve = naproxen; Benadryl & ZzzQuil = diphenhydramine.",
      "Different drug classes (e.g., acetaminophen vs. ibuprofen) are generally distinct, whereas two brands in the same class stack side-effect risks.",
    ],
    sections: [
      {
        id: "common-duplicates",
        heading: "The 3 most common hidden OTC duplicates",
        paragraphs: ["Look carefully when combining single-ingredient pills with multi-symptom liquids:"],
        bullets: [
          "Acetaminophen (Tylenol) — often also inside NyQuil, DayQuil, TheraFlu, Excedrin, and prescription combos like hydrocodone/acetaminophen.",
          "NSAIDs (Motrin / Advil = ibuprofen, Aleve = naproxen, Bayer = aspirin) — stacking two different NSAIDs multiplies stomach bleeding and kidney strain without improving pain relief.",
          "Sedating antihistamines (Benadryl, ZzzQuil, 'PM' pain relievers) — commonly contain diphenhydramine or doxylamine, raising grogginess and fall risk.",
        ],
      },
      {
        id: "before-taking",
        heading: "30-second Drug Facts checklist",
        paragraphs: ["Before combining two OTC bottles, check three lines on each label:"],
        bullets: [
          "Active Ingredient(s): Does any ingredient name match a pill you already took today?",
          "Purpose / Class: Are both pain relievers from the same NSAID family or both 'antihistamines'?",
          "Warnings: Check kidney, liver, stomach-bleeding, and blood-pressure warnings against your existing prescriptions.",
        ],
        callout: {
          title: "PolyRx Graph automatically checks exact ingredient overlap",
          body: "When you enter two brands sharing the same RxNorm active ingredient (like Motrin + Advil), the Explorer highlights a red Duplicate Active Ingredient banner above your graph.",
        },
      },
    ],
    relatedDrugSlugs: ["acetaminophen", "ibuprofen", "naproxen", "diphenhydramine"],
    explorerDemo: {
      label: "Test brand vs. brand pain check",
      items: ["Tylenol", "Motrin"],
    },
  },
  {
    slug: "reading-fda-labels-and-faers",
    title: "How to Read FDA Drug Labels & FAERS Data",
    category: "Data Literacy",
    readingTime: "4 min read",
    summary:
      "Public FDA databases are powerful—if you know the difference between structured drug labels (prescribing warnings) and FAERS (voluntary adverse-event reports).",
    keyTakeaways: [
      "OpenFDA Drug Labels reflect regulatory prescribing information, warnings, and documented interactions.",
      "OpenFDA FAERS reports are voluntary submissions—high counts do not prove causation or true incidence rate.",
      "Always pair public data with clinical context (dose, duration, age, kidney/liver function).",
    ],
    sections: [
      {
        id: "label-vs-faers",
        heading: "FDA Drug Label vs. FAERS Reports",
        paragraphs: [
          "PolyRx Graph pulls from two distinct FDA sources that answer different questions:",
        ],
        bullets: [
          "FDA Drug Label (Structured Product Label): Vetted sections like Drug Interactions, Warnings and Cautions, and Clinical Pharmacology. Shown inside pair inspection excerpts.",
          "FDA FAERS (Adverse Event Reporting System): Post-market voluntary reports from patients, clinicians, and manufacturers. Shown as snapshots on Drug Library profile pages.",
        ],
      },
      {
        id: "faers-biases",
        heading: "3 reasons FAERS raw counts can mislead",
        paragraphs: ["Never compare two drugs purely by raw FAERS report count without context:"],
        bullets: [
          "Prescribing volume: A drug taken by 50 million people naturally collects more reports than a niche drug taken by 500,000.",
          "Stimulated reporting: Media coverage or recent warnings temporarily spike reports for publicized side effects.",
          "Confounding by indication: Symptoms caused by the underlying disease can be reported alongside the drug treating it.",
        ],
      },
    ],
    relatedDrugSlugs: ["metformin", "lisinopril", "warfarin"],
  },
  {
    slug: "pharmacist-review-questions",
    title: "Smart Questions to Bring to a Pharmacist",
    category: "Checklists",
    readingTime: "3 min read",
    summary:
      "Pharmacists are medication-interaction specialists—often accessible with no appointment. Use this printable checklist to get more value from a quick review.",
    keyTakeaways: [
      "Bring a single list covering prescriptions, OTC pain/allergy meds, vitamins, and herbal supplements.",
      "Ask specifically about timing, safer OTC swaps, and lab monitoring.",
      "Never stop a prescribed medication abruptly just because of an interaction alert—ask how to transition safely.",
    ],
    sections: [
      {
        id: "checklist",
        heading: "6 high-value questions for any medication review",
        paragraphs: ["Pick the ones most relevant to your Summary Brief export:"],
        bullets: [
          "Which interaction or warning on my list matters most given my health history and lab results?",
          "Should any of these medications or supplements be spaced apart (morning vs. night, with vs. without food)?",
          "Which OTC pain reliever, cold medicine, or allergy option is safest alongside my prescriptions?",
          "Do any of my medications duplicate the same active ingredient or side-effect burden?",
          "Are there lab tests (e.g., kidney function, potassium, INR, B12, thyroid) I should check periodically?",
          "What warning symptoms mean I should call my prescriber or seek urgent care?",
        ],
      },
    ],
    relatedDrugSlugs: ["lisinopril", "metformin", "levothyroxine", "warfarin"],
    explorerDemo: {
      label: "Generate a checklist for Cardio + Pain Stack",
      items: ["Metformin", "Ibuprofen", "Lisinopril", "Magnesium"],
      context: ["Renal caution"],
    },
  },
  {
    slug: "pharmacology-glossary",
    title: "Pharmacology & Interaction Glossary",
    category: "Mechanisms",
    readingTime: "3 min read",
    summary:
      "Quick definitions for the clinical terms used across PolyRx Graph's interaction edges, inspector drawers, and drug profiles.",
    keyTakeaways: [
      "Pharmacokinetics (PK) = what the body does to the drug (absorption, metabolism, excretion).",
      "Pharmacodynamics (PD) = what the drug does to the body (additive sedation, bleeding, blood pressure).",
    ],
    sections: [
      {
        id: "terms",
        heading: "Core terms explained simply",
        paragraphs: ["Use this glossary while reading pair inspector drawers:"],
        bullets: [
          "RxCUI: Unique numeric identifier assigned by the NIH RxNorm database to link brand and generic drug names.",
          "Additive Effect: Two drugs produce overlapping effects via the same or different pathways (e.g., two sedatives increasing drowsiness).",
          "Chelation: A mineral (like magnesium, calcium, or iron) physically binds a drug in the digestive tract, blocking absorption.",
          "NSAID: Nonsteroidal anti-inflammatory drug (e.g., ibuprofen, naproxen, aspirin).",
          "INR (International Normalized Ratio): Blood-clotting lab measurement tracked closely in people taking warfarin.",
          "eGFR: Estimated glomerular filtration rate—a standard measure of kidney filtering capacity.",
          "Serotonin Syndrome: Potentially serious excess serotonin activity (agitation, tremor, rapid heart rate, fever).",
          "MedDRA: Standardized medical dictionary terms used inside FDA FAERS adverse-event reports.",
        ],
      },
    ],
    relatedDrugSlugs: ["ibuprofen", "warfarin", "sertraline", "magnesium"],
  },
];

export function getGuideBySlug(slug: string): SafetyGuide | undefined {
  return SAFETY_GUIDES.find((g) => g.slug === slug.toLowerCase());
}
