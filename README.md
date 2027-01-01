# PolyRx — Medication Safety & Interaction Explorer

> An interactive, text-first healthcare + AI web app that turns a list of medications and supplements into a visual interaction graph grounded in **RxNorm** and **OpenFDA**, with **Google Gemini (free tier)** explaining mechanisms, severity, and questions to discuss with a pharmacist or doctor.

> [!NOTE]
> See [IMPLEMENTATION.md](./IMPLEMENTATION.md) for the full step-by-step build, local launch, and remote deployment guide. See [../ANALYSIS.md](../ANALYSIS.md) for the cross-project comparison.

---

## Problem Statement
Patients managing multiple prescriptions and supplements—along with caregivers and pharmacy students—rarely see *why* drugs interact or how overlapping side effects and metabolic pathways compound across a whole medication list. Traditional checkers output dense text walls without visual context.

## Target Users & Common Use Cases
- **Target users:** Patients on multiple medications (polypharmacy), family caregivers, pharmacy/medical students.
- **Common use cases:**
  - Checking a stack of prescriptions + OTC/herbal supplements (e.g., `Metformin, Ibuprofen, Lisinopril, Magnesium`).
  - Visually spotting high-risk clusters, shared CYP450 metabolic pathways, or additive side effects (e.g., bleeding or kidney strain).
  - Generating a concise list of questions to bring to a pharmacist or clinician.

## Key Features
- **Text-first smart input:** Type or paste comma-separated medications/supplements with autocomplete/normalization via RxNorm, plus optional context tags (e.g., age range or renal sensitivity).
- **One-click sample stacks:** Instant demo presets (e.g., *Cardio + Pain Stack*, *Sleep + Mood Stack*, *Rx + Supplement Stack*).
- **Interactive interaction graph:** Node-link network (React Flow) where nodes represent drugs/supplements and weighted, color-coded edges indicate interaction severity (`Major`, `Moderate`, `Minor`, `Additive Risk`).
- **Pairwise matrix heatmap:** Alternate grid view for quick scanning when checking 4–10 items.
- **Side-panel clinical inspector:** Clicking any edge reveals the grounded OpenFDA label excerpt, Gemini mechanism summary (e.g., metabolic/pharmacodynamic link), practical timing notes, and source citations.
- **Exportable summary brief:** Clean copy/print view of key flags and doctor questions.
- **Duplicate active ingredient detector:** Resolves brand names to generic active ingredients via RxNorm (`tty=IN`) and flags overlapping products (e.g., `Motrin + Advil` → both contain **Ibuprofen**).
- **Side-Effect Signal Comparator (`/compare`):** Compare normalized **OpenFDA FAERS** adverse-event reporting shares (%) across 2–4 similar medications with sex/age filters, grouped bar charts, heatmaps, searchable MedDRA ↔ Plain English table, and optional Gemini grouping.
- **Drug & Supplement Reference Library (`/drugs`):** Searchable A–Z directory of 290+ curated prescription, OTC, and supplement profiles—plus **live NIH/FDA lookup (`/drugs/lookup`)** for any U.S. medication—enriched with **NIH MedlinePlus Connect**, **DailyMed FDA labels**, OpenFDA label sections, and **OpenFDA FAERS** top reported adverse events.
- **About PolyRx (`/about`):** Site overview, step-by-step usage guide, data-source grounding table, privacy posture, and safety limitations.
- **FDA Safety Alerts & Recalls (`/alerts`):** Live cached feed aggregating **FDA MedWatch RSS** safety alerts and **OpenFDA Drug Enforcement** recall notices with Class I/II/III filtering.
- **Medication Safety Guides & Wiki (`/guides`):** 6 plain-English reference guides covering CYP450 enzymes, Rx + herbal supplement risks, OTC double-dosing, FDA labels vs. FAERS, pharmacist review questions, and a pharmacology glossary.

## Modern UI Design
- **Aesthetic:** Clean clinical SaaS dashboard (light + dark mode), high-contrast severity pills (`red` / `amber` / `blue` / `slate`).
- **Layout:** Top input bar with token chips + sample presets → split workspace (interactive graph canvas on the left, collapsible inspector drawer on the right) → tabbed Matrix Heatmap and Summary Brief below.
- **UX polish:** Smooth graph zoom/pan/fit-view controls, skeleton loading states, grounded-source badges, and responsive stacked layout on mobile.

## Tech Stack & Data Sources
| Layer | Choice |
| :--- | :--- |
| Framework | Next.js (App Router, TypeScript) |
| Styling & UI | Tailwind CSS, `shadcn/ui`, `lucide-react` |
| Visualization | `@xyflow/react` (React Flow) + Recharts (severity summary chart) |
| Validation | `zod` |
| AI Integration | Google Gemini Flash via `@google/genai` (server-side API route, structured JSON output) |
| Public APIs (free, no key) | **NIH RxTerms / RxNorm REST APIs** (autocomplete, normalization & active ingredients), **OpenFDA** (Drug Labels, Enforcement Recalls & FAERS), **FDA MedWatch RSS**, **NIH MedlinePlus Connect**, & **DailyMed REST v2** |
| Caching (optional) | In-memory LRU map / Upstash Redis for free-tier rate-limit protection |
| Hosting | Vercel (zero-config Next.js) |

## Engineering Effort & MVP Scope
- **Estimated effort:** **Medium (~1–2 weeks solo)**
- **Main technical challenges:** Normalizing messy drug names/brand names into RxCUIs, bounding OpenFDA label text sent to Gemini, and keeping graph node layouts clean as the number of items grows.

## Commercial Potential & Web Naming
- **Monetization path:** Hard as a standalone consumer app because EHRs and pharmacies already run DDI checks, and liability for missed severe interactions is **Medium–High**. Best commercial wedge: **Rx + herbal/supplement interactions** (where EHR coverage is weak) or white-label API / caregiver tools.
- **Web name verdict:** `PolyRx` (drop `Graph` in URLs, e.g. `polyrx.vercel.app`) is short and punchy, though pharmacy-insider leaning. Check `Rx` trademark conflicts before any commercial launch.

## Quickstart (Local & Remote)
1. Copy the environment template:
   ```bash
   cp .env.example .env.local
   ```
   - Set `GEMINI_API_KEY` (and `GEMINI_MODEL=gemini-3.5-flash-lite`) for live **OpenFDA + Gemini Flash** analysis.
   - Or leave `GEMINI_API_KEY` blank / set `DEMO_MODE=true` to explore the built-in curated Sample Stack presets immediately.
2. Install dependencies & run locally:
   ```bash
   npm install
   npm run dev
   ```
   Open `http://localhost:3000` and click any **Sample Stack** preset (or enter 2–10 medications/supplements).
3. Verify locally:
   ```bash
   npm run typecheck
   npm run lint
   npm run build
   ```
4. Deploy remotely to Vercel via GitHub or `vercel --prod` after setting `GEMINI_API_KEY` (and optional `OPENFDA_API_KEY`) in project environment variables.

## Disclaimer
> **Educational POC Only:** PolyRx is an informational visualization project built on public drug labels and AI summarization. It does **not** provide medical advice, diagnosis, or guaranteed interaction completeness. Always consult a licensed pharmacist or physician before changing medications.
