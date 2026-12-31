"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  FileText,
  Grid3X3,
  Info,
  Network,
  Sparkles,
} from "lucide-react";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { DrugInputBar } from "@/components/DrugInputBar";
import { Header } from "@/components/Header";
import { InteractionGraph } from "@/components/InteractionGraph";
import { InteractionMatrix } from "@/components/InteractionMatrix";
import { PairInspectorDrawer } from "@/components/PairInspectorDrawer";
import { SummaryBrief } from "@/components/SummaryBrief";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { AnalyzeApiResponse, InteractionPair } from "@/lib/schemas";
import { SEVERITY_META } from "@/lib/severity";

function parseInitialParam(raw: string | null, max: number): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  const list: string[] = [];
  for (const part of raw.split(",")) {
    const cleaned = part.trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    list.push(cleaned);
    if (list.length >= max) break;
  }
  return list;
}

export function PolyRxWorkspace() {
  const searchParams = useSearchParams();
  const [items, setItems] = useState<string[]>(() =>
    parseInitialParam(searchParams.get("add"), 10)
  );
  const [context, setContext] = useState<string[]>(() =>
    parseInitialParam(searchParams.get("context"), 6)
  );
  const [analysis, setAnalysis] = useState<AnalyzeApiResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedEdge, setSelectedEdge] = useState<InteractionPair | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("graph");

  async function runAnalyze(nextItems?: string[], nextContext?: string[]) {
    const targetItems = nextItems ?? items;
    const targetContext = nextContext ?? context;

    if (targetItems.length < 2) {
      setError("Please add at least 2 medications or supplements to compare.");
      return;
    }

    setLoading(true);
    setError(null);
    setSelectedEdge(null);
    setDrawerOpen(false);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: targetItems, context: targetContext }),
      });

      const payload = (await res.json()) as AnalyzeApiResponse & {
        error?: string;
      };

      if (!res.ok) {
        setError(payload.error ?? "Failed to analyze medication stack.");
        return;
      }

      setAnalysis(payload);
    } catch {
      setError(
        "Unable to reach the analysis endpoint. Check your connection and try again."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSelectEdge(edge: InteractionPair) {
    setSelectedEdge(edge);
    setDrawerOpen(true);
  }

  const counts = analysis
    ? {
        major: analysis.edges.filter((e) => e.severity === "major").length,
        moderate: analysis.edges.filter((e) => e.severity === "moderate").length,
        additive: analysis.edges.filter((e) => e.severity === "additive").length,
        minor: analysis.edges.filter((e) => e.severity === "minor").length,
      }
    : null;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <DisclaimerBanner />

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
        {/* Intro */}
        <section className="flex flex-col gap-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Explore Hidden Drug &amp; Supplement Interactions
          </h1>
          <p className="max-w-3xl text-sm text-muted-foreground sm:text-base">
            Enter medications, OTC drugs, and supplements to map shared pathways,
            label-backed severity links, and pharmacist discussion questions.
          </p>
        </section>

        {/* Input Panel */}
        <DrugInputBar
          items={items}
          context={context}
          loading={loading}
          onItemsChange={setItems}
          onContextChange={setContext}
          onAnalyze={runAnalyze}
        />

        {/* Error banner */}
        {error && (
          <div
            role="alert"
            className="flex items-center gap-2.5 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900 dark:border-red-500/40 dark:bg-red-950/50 dark:text-red-200"
          >
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Loading skeleton */}
        {loading && (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-20 w-full rounded-xl" />
              ))}
            </div>
            <Skeleton className="h-[460px] w-full rounded-xl" />
          </div>
        )}

        {/* Empty state */}
        {!loading && !analysis && !error && (
          <Card className="border-dashed bg-card/60">
            <CardContent className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300">
                <Sparkles className="h-6 w-6" />
              </div>
              <h2 className="text-lg font-semibold text-foreground">
                Ready to map your medication stack
              </h2>
              <p className="max-w-md text-sm text-muted-foreground">
                Click{" "}
                <strong className="text-foreground">Analyze Stack</strong> above
                to evaluate your current list, or pick any{" "}
                <strong className="text-foreground">Sample Stack</strong> for an
                instant interactive graph.
              </p>
            </CardContent>
          </Card>
        )}

        {/* Results */}
        {!loading && analysis && (
          <div className="flex flex-col gap-5">
            {/* Mode / Notice Banner */}
            {analysis.meta.notice && (
              <div className="flex items-start gap-2.5 rounded-xl border border-blue-200/80 bg-blue-50/70 px-4 py-2.5 text-xs text-blue-950 dark:border-blue-500/30 dark:bg-blue-950/35 dark:text-blue-200">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                <div className="flex flex-1 flex-wrap items-center justify-between gap-2">
                  <span>{analysis.meta.notice}</span>
                  <div className="flex items-center gap-1.5">
                    <Badge variant="outline" className="text-[10px] uppercase">
                      {analysis.meta.mode}
                    </Badge>
                    {analysis.meta.cached && (
                      <Badge variant="secondary" className="text-[10px]">
                        Cached
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Duplicate Active Ingredient Alert */}
            {analysis.meta.duplicateIngredients &&
              analysis.meta.duplicateIngredients.length > 0 && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-950 dark:border-red-500/40 dark:bg-red-950/50 dark:text-red-100"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                  <div className="flex flex-col gap-1">
                    <span className="font-semibold">
                      Duplicate active ingredient detected
                    </span>
                    <ul className="space-y-0.5 text-xs leading-relaxed">
                      {analysis.meta.duplicateIngredients.map((dup) => (
                        <li key={dup.ingredient}>
                          <strong>{dup.items.join(" + ")}</strong> both contain{" "}
                          <strong>{dup.ingredient}</strong> — doubling up can
                          raise overdose risk.
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

            {/* KPI Strip */}
            {counts && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {(
                  [
                    { key: "major", label: "Major", value: counts.major },
                    {
                      key: "moderate",
                      label: "Moderate",
                      value: counts.moderate,
                    },
                    {
                      key: "additive",
                      label: "Additive",
                      value: counts.additive,
                    },
                    { key: "minor", label: "Minor", value: counts.minor },
                  ] as const
                ).map((stat) => (
                  <Card key={stat.key} className="overflow-hidden">
                    <div
                      className="h-1 w-full"
                      style={{ backgroundColor: SEVERITY_META[stat.key].hex }}
                    />
                    <CardContent className="flex items-center justify-between p-4">
                      <div>
                        <p className="text-xs font-medium text-muted-foreground">
                          {stat.label}
                        </p>
                        <p className="mt-0.5 text-2xl font-bold text-foreground">
                          {stat.value}
                        </p>
                      </div>
                      <Badge variant={SEVERITY_META[stat.key].badgeVariant}>
                        {stat.label}
                      </Badge>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* Workspace Tabs */}
            <Tabs
              value={activeTab}
              onValueChange={setActiveTab}
              className="w-full"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <TabsList>
                  <TabsTrigger value="graph">
                    <Network className="h-4 w-4" />
                    Graph
                  </TabsTrigger>
                  <TabsTrigger value="matrix">
                    <Grid3X3 className="h-4 w-4" />
                    Matrix Heatmap
                  </TabsTrigger>
                  <TabsTrigger value="summary">
                    <FileText className="h-4 w-4" />
                    Summary Brief
                  </TabsTrigger>
                </TabsList>

                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Badge variant="secondary">
                    {analysis.meta.mode === "live"
                      ? `Live · ${analysis.meta.model}`
                      : analysis.meta.mode === "demo"
                        ? "Demo Fixtures"
                        : "Fallback Mode"}
                  </Badge>
                  {analysis.meta.cached && (
                    <Badge variant="outline">Cache Hit</Badge>
                  )}
                </div>
              </div>

              <TabsContent value="graph">
                <InteractionGraph
                  nodes={analysis.nodes}
                  edges={analysis.edges}
                  selectedEdge={selectedEdge}
                  onSelectEdge={handleSelectEdge}
                />
              </TabsContent>

              <TabsContent value="matrix">
                <InteractionMatrix
                  nodes={analysis.nodes}
                  edges={analysis.edges}
                  onSelectEdge={handleSelectEdge}
                />
              </TabsContent>

              <TabsContent value="summary">
                <SummaryBrief analysis={analysis} />
              </TabsContent>
            </Tabs>
          </div>
        )}
      </main>

      <PairInspectorDrawer
        edge={selectedEdge}
        nodes={analysis?.nodes ?? []}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
      />
    </div>
  );
}
