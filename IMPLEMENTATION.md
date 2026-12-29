# PolyRx Graph — Implementation Guide

This guide covers building, locally verifying, and remotely deploying **PolyRx Graph**, a modern text-first drug & supplement interaction explorer built with **Next.js (App Router)**, **RxNorm**, **OpenFDA**, and **Google Gemini (free tier)**.

---

## 1. Architecture Overview

```mermaid
flowchart LR
    U["User (Medication List + Context)"] --> UI["Next.js Client UI (React Flow + Matrix)"]
    UI --> API["POST /api/analyze"]
    API --> C["In-Memory / KV Cache"]
    API --> RX["RxNorm REST API (Normalize Names)"]
    API --> FDA["OpenFDA Drug Label API (Interactions)"]
    RX --> FDA
    FDA --> G["Google Gemini Flash (@google/genai)"]
    G --> V["Zod Schema Validation"]
    V --> UI
```

All external calls to **Gemini** happen strictly inside Next.js server Route Handlers (`src/app/api/*`) so `GEMINI_API_KEY` is never exposed to the browser.

---

## 2. Project Directory Structure

When scaffolding inside this folder (or a standalone git repo):

```text
polyrx-graph/
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── globals.css
│   │   ├── page.tsx                    # Main workspace (input + graph + inspector)
│   │   └── api/
│   │       ├── normalize/route.ts      # GET drug autocomplete via RxNorm
│   │       └── analyze/route.ts        # POST full stack analysis (OpenFDA + Gemini)
│   ├── components/
│   │   ├── DrugInputBar.tsx            # Chip input, context tags, sample stack buttons
│   │   ├── InteractionGraph.tsx        # @xyflow/react interactive node-edge canvas
│   │   ├── InteractionMatrix.tsx       # Pairwise severity heatmap grid
│   │   ├── PairInspectorDrawer.tsx     # Grounded OpenFDA excerpt + Gemini reasoning
│   │   ├── SummaryBrief.tsx            # Severity KPI chart + doctor questions + export
│   │   └── DisclaimerBanner.tsx        # Subtle persistent educational disclaimer
│   ├── lib/
│   │   ├── rxnorm.ts                   # RxNorm normalization helper
│   │   ├── openfda.ts                  # OpenFDA label fetch & excerpt trimmer
│   │   ├── gemini.ts                   # @google/genai client + structured JSON prompt
│   │   ├── schemas.ts                  # Zod request/response schemas
│   │   ├── cache.ts                    # Simple TTL cache (Map + optional Upstash)
│   │   └── samples.ts                  # Built-in demo stacks & fallback fixture
├── .env.example
├── .env.local                          # Local only (gitignored)
├── next.config.ts
├── package.json
└── README.md
```

---

## 3. Dependencies & Scaffold Commands

```bash
# Scaffold inside the project folder (or a fresh repo directory)
npx create-next-app@latest app --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"
cd app

# Core UI, validation, graph, charts, and Gemini SDK
npm install @google/genai zod @xyflow/react recharts lucide-react clsx tailwind-merge

# Initialize shadcn/ui and add common components
npx shadcn@latest init -y
npx shadcn@latest add button card badge dialog sheet tabs input tooltip skeleton separator
```

*(Optionally move the scaffolded files directly into `polyrx-graph/` if turning this folder itself into a standalone GitHub repository.)*

---

## 4. Environment Variables

Create `.env.example` (committed) and `.env.local` (gitignored):

```bash
# Required for live AI analysis (get free key at Google AI Studio)
GEMINI_API_KEY=your_gemini_api_key_here

# Configurable so you can use any current free-tier Gemini Flash model
GEMINI_MODEL=gemini-2.5-flash

# Optional: higher OpenFDA rate limit
OPENFDA_API_KEY=

# Optional: set "true" to run entirely on curated sample responses without a Gemini key
DEMO_MODE=false
```

---

## 5. Free Public API Integration

### A. RxNorm Name Normalization (`src/lib/rxnorm.ts`)
- Exact lookup:
  `GET https://rxnav.nlm.nih.gov/REST/rxcui.json?name={drugName}&search=2`
- Fuzzy autocomplete suggestions:
  `GET https://rxnav.nlm.nih.gov/REST/approximateTerm.json?term={query}&maxEntries=5`
- Notes: Supplements (e.g., *St. John's Wort*, *Magnesium*) may not return an RxCUI; keep them tagged as `source: "unmapped_supplement"` and still pass them to Gemini with clear labeling.

### B. OpenFDA Drug Label Excerpts (`src/lib/openfda.ts`)
- Query interaction & warning sections:
  `GET https://api.fda.gov/drug/label.json?search=openfda.generic_name:"{genericName}"&limit=1`
  Fallback to `openfda.brand_name:"{name}"`.
- Extract only relevant sections to keep token usage tight:
  - `drug_interactions`
  - `warnings_and_cautions` (or `warnings`)
  - `clinical_pharmacology` (CYP/metabolic notes, truncated to ~1,200 chars per drug)
- Normalize all fetched excerpts into a compact object keyed by drug name before sending to Gemini.

---

## 6. Gemini Integration & Structured JSON Schema

Use `@google/genai` with strict JSON schema output validated by `zod`:

```ts
// src/lib/schemas.ts
import { z } from "zod";

export const InteractionPairSchema = z.object({
  source: z.string(),
  target: z.string(),
  severity: z.enum(["major", "moderate", "minor", "additive", "none_known"]),
  mechanism: z.string(),
  clinicalEffect: z.string(),
  practicalGuidance: z.string(),
  evidenceBasis: z.enum(["fda_label", "pharmacologic_inference", "supplement_note"]),
  sourceExcerpt: z.string().optional(),
});

export const AnalysisResultSchema = z.object({
  nodes: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      type: z.enum(["rx", "otc", "supplement"]),
      drugClass: z.string(),
      keyPathways: z.array(z.string()),
    })
  ),
  edges: z.array(InteractionPairSchema),
  overallSummary: z.string(),
  questionsForPharmacist: z.array(z.string()),
  caveats: z.array(z.string()),
});
```

### Prompt Rules
- Ground every `fda_label` claim strictly in the passed OpenFDA excerpts.
- Instruct Gemini to label inferred risks clearly as `pharmacologic_inference` or `supplement_note`.
- Sort request keys alphabetically before cache lookup (`metformin|ibuprofen|lisinopril`) so repeated demos consume zero extra quota.
- Enforce a request limit of **2–10 items per analysis** to keep responses fast and stay within free-tier rate limits.
- If Gemini returns a `429` or `GEMINI_API_KEY` is missing in `DEMO_MODE`, serve a clean banner + cached sample JSON for preset stacks.

---

## 7. Modern UI Requirements

- **Header:** Brand logo + light/dark mode toggle + subtle `Educational POC` pill.
- **Input Panel:** Chip-based drug entry with RxNorm autocomplete, max 10 items, optional context pills (`Renal caution`, `Older adult`, `Bleeding risk`), and 3 one-click sample buttons.
- **Graph Canvas (`@xyflow/react`):**
  - Circular or force-relaxed layout computed client-side so nodes never overlap.
  - Color-coded edges: Major (`#ef4444`), Moderate (`#f59e0b`), Additive (`#3b82f6`), Minor (`#94a3b8`).
  - Clicking an edge opens `PairInspectorDrawer` (`shadcn/ui` `Sheet`).
  - Include `Controls`, `MiniMap` (desktop), and `Fit View` button.
- **Secondary Tabs:** `Matrix Heatmap` (pairwise grid) and `Summary Brief` (Recharts severity bar + copyable pharmacist checklist).
- **Responsive Design:** Stack graph above inspector on mobile widths (`< 768px`).

---

## 8. Local Launch & Verification

1. Start the dev server:
   ```bash
   npm run dev
   ```
2. Verify UI at `http://localhost:3000`:
   - Click a **Sample Stack** preset and confirm the graph renders colored edges.
   - Click an edge and confirm `PairInspectorDrawer` displays mechanism + evidence basis + excerpt.
   - Switch between **Graph**, **Matrix Heatmap**, and **Summary Brief** tabs.
   - Toggle dark/light mode and verify edge/text contrast.
   - Test error handling with an unknown string (e.g., `xyznotadrug`) and confirm graceful fallback.
3. Verify the API directly:
   ```bash
   curl -X POST http://localhost:3000/api/analyze \
     -H "Content-Type: application/json" \
     -d '{"items":["Metformin","Ibuprofen","Lisinopril"],"context":[]}'
   ```
4. Static checks & production build check:
   ```bash
   npm run lint
   npx tsc --noEmit
   npm run build
   npm run start
   ```

---

## 9. Remote Host Deployment (Vercel)

1. Push the Next.js app to a GitHub repository.
2. Import the repo in **Vercel** (`Add New → Project`).
3. Keep default Next.js build settings (`npm run build`, output `.next`).
4. Add environment variables in **Project Settings → Environment Variables**:
   - `GEMINI_API_KEY`
   - `GEMINI_MODEL` (`gemini-2.5-flash`)
   - `OPENFDA_API_KEY` *(optional)*
5. Click **Deploy**. Verify on the generated `https://polyrx-graph.vercel.app` (or custom URL):
   - Test `/api/normalize?q=metf` returns JSON.
   - Test preset stack analysis end-to-end (verify no `GEMINI_API_KEY` appears in browser DevTools Network/Sources).
   - Check Vercel Runtime Logs for timeouts (set `export const maxDuration = 30;` in `route.ts` if supported by your plan).
6. **Optional custom domain:** Consider `polyrx.<tld>` rather than `polyrxgraph.<tld>` for a cleaner URL.

---

## 10. Suggested Build Milestones
- **Days 1–2:** Next.js scaffold + `DrugInputBar` + RxNorm autocomplete route.
- **Days 3–4:** OpenFDA fetcher + Gemini JSON integration + caching + preset demo fixtures.
- **Days 5–7:** React Flow graph + `PairInspectorDrawer` + `InteractionMatrix` + `SummaryBrief`.
- **Days 8–9:** Mobile responsiveness, dark mode polish, local verification, Vercel deployment.
