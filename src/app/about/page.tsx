import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BellRing,
  BookOpen,
  Database,
  Lock,
  Network,
  Pill,
  ShieldAlert,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { Header } from "@/components/Header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata = {
  title: "About PolyRx — Medication Safety & Interaction Explorer",
  description:
    "Learn what PolyRx does, how to use the Explorer, Drug Library, Safety Alerts, and Guides, and which public NIH/FDA data sources power it.",
};

const PILLARS = [
  {
    href: "/",
    icon: Network,
    title: "Interaction Explorer",
    description:
      "Enter 2–10 prescriptions, OTC drugs, or supplements to map severity links, detect duplicate active ingredients, inspect FDA label excerpts, and export a pharmacist checklist.",
    cta: "Open Explorer",
  },
  {
    href: "/compare",
    icon: Activity,
    title: "Side-Effect Comparator",
    description:
      "Compare normalized OpenFDA FAERS adverse-event reporting shares (%) across 2–4 similar medications with sex/age filters, grouped bar charts, heatmaps, and plain-English MedDRA labels.",
    cta: "Compare Side Effects",
  },
  {
    href: "/drugs",
    icon: Pill,
    title: "Drug & Supplement Library",
    description:
      "Browse 290+ curated Rx, OTC, and supplement profiles with A–Z filtering—or look up any U.S. FDA/NIH medication live with MedlinePlus, DailyMed, and FAERS reports.",
    cta: "Browse Library",
  },
  {
    href: "/alerts",
    icon: BellRing,
    title: "FDA Safety Alerts & Recalls",
    description:
      "Track live FDA MedWatch safety communications and OpenFDA Class I/II/III drug recalls in one searchable, filterable feed linking straight to official notices.",
    cta: "View Alerts",
  },
  {
    href: "/guides",
    icon: BookOpen,
    title: "Safety Guides & Wiki",
    description:
      "Read concise, plain-English guides covering CYP450 enzymes, Rx + herbal supplement risks, OTC double-dosing, FDA labels vs. FAERS, and review checklists.",
    cta: "Read Guides",
  },
];

const STEPS = [
  {
    step: "1",
    title: "Add medications or supplements",
    detail:
      "In Explorer (/), type brand or generic names (like Tylenol, Motrin, Metformin, or St. John's Wort) with live NIH RxTerms autocomplete—or load a one-click Sample Stack.",
  },
  {
    step: "2",
    title: "Optional: select context tags",
    detail:
      "Toggle tags like Renal caution, Older adult, or Bleeding risk only when relevant. Remember Clear all resets both medications and context pills.",
  },
  {
    step: "3",
    title: "Review duplicate warnings & severity map",
    detail:
      "PolyRx automatically resolves brand names to RxNorm active ingredients (e.g., Motrin + Advil → both Ibuprofen), flags duplicates immediately, and renders a color-coded interaction graph and heatmap.",
  },
  {
    step: "4",
    title: "Inspect mechanisms & export questions",
    detail:
      "Click any edge or bottom pair pill to inspect the mechanism, clinical effect, evidence basis, and FDA label excerpt—then switch to Summary Brief to copy, download Markdown, or print a pharmacist checklist.",
  },
];

const DATA_SOURCES = [
  {
    name: "NIH RxTerms & RxNorm REST APIs",
    role: "Autocomplete, drug-name normalization, RxCUI IDs, and active-ingredient mapping for duplicate detection.",
    type: "Public NIH API (Deterministic)",
  },
  {
    name: "OpenFDA Drug Label API",
    role: "Official drug interactions, warnings & cautions, indications, and clinical pharmacology excerpts.",
    type: "Public FDA API (Grounded)",
  },
  {
    name: "FDA MedWatch RSS & OpenFDA Enforcement",
    role: "Live drug safety alerts and Class I/II/III recall notices on the Safety Alerts page.",
    type: "Public FDA Feeds",
  },
  {
    name: "NIH MedlinePlus Connect & DailyMed v2",
    role: "Patient-friendly education summaries and full structured product labels linked from Drug Library profiles.",
    type: "Public NIH APIs",
  },
  {
    name: "OpenFDA FAERS (Adverse Events)",
    role: "Top voluntary post-market reported reactions displayed on Drug Library & live lookup pages.",
    type: "Public FDA API",
  },
  {
    name: "Google Gemini Flash",
    role: "Server-side synthesis translating label excerpts and pharmacology into structured severity ratings, mechanisms, and discussion questions.",
    type: "Server-Side AI (Zod-Validated)",
  },
];

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <DisclaimerBanner />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-6 sm:px-6 sm:py-10">
        {/* Hero */}
        <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="default">About PolyRx</Badge>
            <Badge variant="secondary">Public NIH &amp; FDA Data</Badge>
            <Badge variant="outline">Text-First · No Login Required</Badge>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Clearer Medication Safety &amp; Interaction Intelligence
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            <strong className="text-foreground">PolyRx</strong> helps patients,
            caregivers, and health-science students move past dense walls of
            medical text. It pairs official, public-domain{" "}
            <strong className="text-foreground">NIH</strong> and{" "}
            <strong className="text-foreground">FDA</strong> datasets with
            structured AI synthesis to visualize how prescriptions, OTC
            medicines, and supplements interact—and what questions to bring to a
            pharmacist or physician.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Button asChild>
              <Link href="/">
                <Sparkles className="h-4 w-4" />
                Try Interaction Explorer
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/drugs">
                <Pill className="h-4 w-4" />
                Browse Drug Library
              </Link>
            </Button>
          </div>
        </section>

        {/* 4 Core Pillars */}
        <section className="flex flex-col gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-foreground">
              What You Can Do on PolyRx
            </h2>
            <p className="text-sm text-muted-foreground">
              Five connected tools designed to work seamlessly together.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {PILLARS.map(({ href, icon: Icon, title, description, cta }) => (
              <Card key={href} className="flex flex-col justify-between">
                <CardHeader className="pb-3">
                  <div className="mb-1 flex h-9 w-9 items-center justify-center rounded-lg bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300">
                    <Icon className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-lg">{title}</CardTitle>
                  <CardDescription className="text-sm leading-relaxed">
                    {description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <Link
                    href={href}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
                  >
                    {cta}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* How to Use */}
        <section className="flex flex-col gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-foreground">
              How to Use the Interaction Explorer
            </h2>
            <p className="text-sm text-muted-foreground">
              Four quick steps from medication list to pharmacist-ready brief.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {STEPS.map((item) => (
              <Card key={item.step}>
                <CardContent className="flex items-start gap-3.5 p-5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-600 text-xs font-bold text-white dark:bg-teal-500 dark:text-slate-950">
                    {item.step}
                  </span>
                  <div className="flex flex-col gap-1">
                    <h3 className="text-sm font-semibold text-foreground">
                      {item.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {item.detail}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Data Sources Table */}
        <section className="flex flex-col gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight text-foreground">
              <Database className="h-5 w-5 text-teal-600 dark:text-teal-400" />
              Data Sources &amp; AI Grounding
            </h2>
            <p className="text-sm text-muted-foreground">
              Every claim distinguishes between official FDA label excerpts,
              pharmacologic inference, and supplement notes.
            </p>
          </div>
          <Card>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className="border-b border-border bg-muted/50 text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Source</th>
                    <th className="px-4 py-3 font-semibold">How PolyRx Uses It</th>
                    <th className="px-4 py-3 font-semibold">Type</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {DATA_SOURCES.map((src) => (
                    <tr key={src.name} className="align-top">
                      <td className="px-4 py-3 font-medium text-foreground">
                        {src.name}
                      </td>
                      <td className="px-4 py-3 text-xs leading-relaxed text-muted-foreground">
                        {src.role}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="outline" className="text-[11px]">
                          {src.type}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </section>

        {/* Privacy & Limitations */}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Lock className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                Privacy &amp; Data Handling
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs leading-relaxed text-muted-foreground">
              <p>
                PolyRx requires <strong className="text-foreground">no account</strong>{" "}
                and stores no personal medical records or protected health
                information (PHI).
              </p>
              <p>
                All AI calls run strictly server-side with temporary in-memory
                caching so repeated lookups stay fast. Do not enter identifying
                patient details into any public web tool.
              </p>
            </CardContent>
          </Card>

          <Card className="border-amber-200/80 bg-amber-50/40 dark:border-amber-500/25 dark:bg-amber-950/20">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base text-amber-950 dark:text-amber-200">
                <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                Limitations &amp; Safety Notice
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs leading-relaxed text-amber-950/90 dark:text-amber-100/90">
              <p>
                PolyRx is an informational and educational resource—it does{" "}
                <strong>not</strong> provide medical advice, diagnosis, dosing
                instructions, or guaranteed interaction completeness.
              </p>
              <p className="flex items-start gap-1.5">
                <Stethoscope className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  Never start, stop, or change prescription medications based on
                  this site alone. Always verify with a licensed pharmacist or
                  physician.
                </span>
              </p>
            </CardContent>
          </Card>
        </section>
      </main>
    </div>
  );
}
