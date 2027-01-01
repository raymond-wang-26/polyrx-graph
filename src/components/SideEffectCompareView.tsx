"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Grid3X3,
  Info,
  Loader2,
  Pill,
  Plus,
  Search,
  Sparkles,
  Table2,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  COMPARE_PRESETS,
  type AgeRangeFilter,
  type CompareApiResponse,
  type ComparePreset,
  type SexFilter,
} from "@/lib/compare-schemas";
import type { NormalizeSuggestion } from "@/lib/schemas";
import { cn } from "@/lib/utils";

const MAX_DRUGS = 4;
const DRUG_COLORS = ["#0f766e", "#3b82f6", "#f59e0b", "#e11d48"];

function parseDrugsParam(raw: string | null): string[] {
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
    if (list.length >= MAX_DRUGS) break;
  }
  return list;
}

function heatBg(sharePct: number, maxRowPct: number): string {
  if (sharePct <= 0 || maxRowPct <= 0) return "transparent";
  const ratio = Math.min(sharePct / maxRowPct, 1);
  const alpha = (0.1 + ratio * 0.58).toFixed(2);
  return `rgba(15, 118, 110, ${alpha})`;
}

export function SideEffectCompareView() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [drugs, setDrugs] = useState<string[]>(() =>
    parseDrugsParam(searchParams.get("drugs"))
  );
  const [sex, setSex] = useState<SexFilter>(() => {
    const s = searchParams.get("sex");
    return s === "female" || s === "male" ? s : "all";
  });
  const [ageRange, setAgeRange] = useState<AgeRangeFilter>(() => {
    const a = searchParams.get("age");
    return a === "18-64" || a === "65+" ? a : "all";
  });

  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<NormalizeSuggestion[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [fetchingSuggest, setFetchingSuggest] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [data, setData] = useState<CompareApiResponse | null>(null);
  const [loading, setLoading] = useState(() =>
    parseDrugsParam(searchParams.get("drugs")).length >= 2
  );
  const [error, setError] = useState<string | null>(null);
  const [plainEnglish, setPlainEnglish] = useState(true);
  const [termFilter, setTermFilter] = useState("");
  const autoRanRef = useRef(false);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setFetchingSuggest(true);
      try {
        const res = await fetch(
          `/api/normalize?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        if (res.ok) {
          const json = (await res.json()) as {
            suggestions: NormalizeSuggestion[];
          };
          setSuggestions(json.suggestions ?? []);
          setShowDropdown(true);
        }
      } catch {
        // Ignore aborted lookups
      } finally {
        setFetchingSuggest(false);
      }
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  async function runCompare(
    targetDrugs?: string[],
    targetSex?: SexFilter,
    targetAge?: AgeRangeFilter
  ) {
    const nextDrugs = targetDrugs ?? drugs;
    const nextSex = targetSex ?? sex;
    const nextAge = targetAge ?? ageRange;

    if (nextDrugs.length < 2) {
      setError("Add at least 2 drugs to compare adverse-event profiles.");
      return;
    }

    setLoading(true);
    setError(null);

    const urlParams = new URLSearchParams({
      drugs: nextDrugs.join(","),
      sex: nextSex,
      age: nextAge,
    });
    router.replace(`/compare?${urlParams.toString()}`, { scroll: false });

    try {
      const res = await fetch("/api/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          drugs: nextDrugs,
          sex: nextSex,
          ageRange: nextAge,
        }),
      });
      const json = (await res.json()) as CompareApiResponse & {
        error?: string;
      };
      if (!res.ok) {
        setError(json.error ?? "Failed to compare FAERS reports.");
        return;
      }
      setData(json);
    } catch {
      setError("Could not reach /api/compare. Check your connection.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (autoRanRef.current) return;
    if (drugs.length < 2) return;
    autoRanRef.current = true;

    const controller = new AbortController();
    fetch("/api/compare", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ drugs, sex, ageRange }),
      signal: controller.signal,
    })
      .then(async (res) => {
        const json = (await res.json()) as CompareApiResponse & {
          error?: string;
        };
        if (!res.ok) {
          setError(json.error ?? "Failed to compare FAERS reports.");
          return;
        }
        setData(json);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError("Could not reach /api/compare. Check your connection.");
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
    // Run once on initial mount when URL contains ?drugs=A,B
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function addDrug(raw: string) {
    const parts = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const next = [...drugs];
    for (const part of parts) {
      if (next.length >= MAX_DRUGS) break;
      if (!next.some((d) => d.toLowerCase() === part.toLowerCase())) {
        next.push(part);
      }
    }
    setDrugs(next);
    setQuery("");
    setSuggestions([]);
    setShowDropdown(false);
  }

  function applyPreset(preset: ComparePreset) {
    setDrugs(preset.drugs);
    setSex(preset.sex);
    setAgeRange(preset.ageRange);
    setQuery("");
    setShowDropdown(false);
    void runCompare(preset.drugs, preset.sex, preset.ageRange);
  }

  const chartData = useMemo(() => {
    if (!data) return [];
    return data.rows.map((row) => {
      const entry: Record<string, string | number> = {
        label: plainEnglish ? row.plainEnglish : row.meddraTerm,
      };
      for (const drug of data.drugs) {
        entry[drug.inputName] = row.values[drug.inputName]?.sharePct ?? 0;
      }
      return entry;
    });
  }, [data, plainEnglish]);

  const filteredTableRows = useMemo(() => {
    if (!data) return [];
    const q = termFilter.trim().toLowerCase();
    if (!q) return data.rows;
    return data.rows.filter(
      (r) =>
        r.meddraTerm.toLowerCase().includes(q) ||
        r.plainEnglish.toLowerCase().includes(q) ||
        r.organSystem.toLowerCase().includes(q)
    );
  }, [data, termFilter]);

  return (
    <div className="flex flex-col gap-6">
      {/* Intro */}
      <section className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Side-Effect Signal Comparator
        </h1>
        <p className="max-w-3xl text-sm text-muted-foreground sm:text-base">
          Compare real-world <strong className="text-foreground">OpenFDA FAERS</strong>{" "}
          adverse-event reporting shares (%) side by side across 2–4 drugs, with
          optional demographic filters and plain-English MedDRA grouping.
        </p>
      </section>

      {/* Compare Bar */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-5 sm:p-6">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
            <div className="relative flex-1" ref={dropdownRef}>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => {
                  const val = e.target.value;
                  setQuery(val);
                  if (val.trim().length < 2) {
                    setSuggestions([]);
                    setFetchingSuggest(false);
                    setShowDropdown(false);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (query.trim()) addDrug(query);
                    else if (drugs.length >= 2) void runCompare();
                  } else if (e.key === "Escape") {
                    setShowDropdown(false);
                  }
                }}
                placeholder={
                  drugs.length >= MAX_DRUGS
                    ? "Maximum 4 drugs reached"
                    : "Add drug to compare (e.g., Semaglutide, Tirzepatide, Ozempic)..."
                }
                disabled={drugs.length >= MAX_DRUGS}
                className="h-11 pl-10 pr-24"
                aria-label="Add drug to compare side effects"
              />
              <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
                {fetchingSuggest && (
                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={!query.trim() || drugs.length >= MAX_DRUGS}
                  onClick={() => addDrug(query)}
                  className="h-7 px-2.5 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </Button>
              </div>

              {showDropdown && suggestions.length > 0 && (
                <div className="absolute z-40 mt-1.5 w-full overflow-hidden rounded-xl border border-border bg-card shadow-xl">
                  {suggestions.map((s, idx) => (
                    <button
                      key={`${s.name}-${idx}`}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        addDrug(s.name);
                      }}
                      className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-sm hover:bg-muted/70 cursor-pointer"
                    >
                      <span className="flex items-center gap-2 font-medium">
                        <Pill className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                        {s.name}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {s.rxcui ? `RxCUI ${s.rxcui}` : "Suggested"}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <Button
              type="button"
              size="lg"
              disabled={drugs.length < 2 || loading}
              onClick={() => void runCompare()}
              className="h-11 shrink-0 px-6 font-semibold"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Comparing...
                </>
              ) : (
                <>
                  <Activity className="h-4 w-4" />
                  Compare ({drugs.length}/{MAX_DRUGS})
                </>
              )}
            </Button>
          </div>

          {/* Active drug chips */}
          <div className="flex min-h-[30px] flex-wrap items-center gap-2">
            {drugs.length === 0 ? (
              <span className="text-xs text-muted-foreground">
                Add 2–4 drugs to compare FAERS reporting shares, or select a
                preset below.
              </span>
            ) : (
              drugs.map((drug, idx) => (
                <span
                  key={drug}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/60 py-1 pl-2.5 pr-2 text-xs font-medium text-foreground"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: DRUG_COLORS[idx % DRUG_COLORS.length] }}
                  />
                  {drug}
                  <button
                    type="button"
                    onClick={() => setDrugs(drugs.filter((d) => d !== drug))}
                    aria-label={`Remove ${drug}`}
                    className="rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))
            )}
            {drugs.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setDrugs([]);
                  setSex("all");
                  setAgeRange("all");
                  setData(null);
                }}
                className="ml-1 text-xs text-muted-foreground hover:text-foreground hover:underline cursor-pointer"
              >
                Clear all
              </button>
            )}
          </div>

          {/* Demographic filters + Presets */}
          <div className="flex flex-col gap-3 border-t border-border pt-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="font-medium text-muted-foreground">Sex:</span>
                {(["all", "female", "male"] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSex(opt)}
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 capitalize transition-colors cursor-pointer",
                      sex === opt
                        ? "border-teal-600 bg-teal-600 text-white dark:border-teal-400 dark:bg-teal-500 dark:text-slate-950"
                        : "border-border bg-card text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <span className="font-medium text-muted-foreground">Age:</span>
                {(["all", "18-64", "65+"] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setAgeRange(opt)}
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 transition-colors cursor-pointer",
                      ageRange === opt
                        ? "border-teal-600 bg-teal-600 text-white dark:border-teal-400 dark:bg-teal-500 dark:text-slate-950"
                        : "border-border bg-card text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {opt === "all" ? "All ages" : opt}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                Presets:
              </span>
              {COMPARE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  disabled={loading}
                  onClick={() => applyPreset(preset)}
                  className="rounded-full border border-border bg-muted/60 px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-teal-500 hover:bg-teal-50/70 dark:hover:bg-teal-950/40 disabled:opacity-50 cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900 dark:border-red-500/40 dark:bg-red-950/50 dark:text-red-200"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {loading && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full rounded-xl" />
            ))}
          </div>
          <Skeleton className="h-[380px] w-full rounded-xl" />
        </div>
      )}

      {!loading && !data && !error && (
        <Card className="border-dashed bg-card/60">
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300">
              <Sparkles className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-semibold text-foreground">
              Compare real-world FDA adverse-event profiles
            </h2>
            <p className="max-w-md text-sm text-muted-foreground">
              Enter 2–4 similar medications above (or click a preset) to see
              normalized reporting shares (%), organ-system groupings, and key
              differences.
            </p>
          </CardContent>
        </Card>
      )}

      {!loading && data && (
        <div className="flex flex-col gap-5">
          {/* Missing drug warning */}
          {data.drugs.some((d) => !d.found) && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-300/80 bg-amber-50/70 px-4 py-2.5 text-xs text-amber-950 dark:border-amber-500/30 dark:bg-amber-950/35 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                No FAERS reports found for:{" "}
                <strong>
                  {data.drugs
                    .filter((d) => !d.found)
                    .map((d) => d.inputName)
                    .join(", ")}
                </strong>
                . Check spelling or try the generic name.
              </span>
            </div>
          )}

          {/* KPI Strip */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {data.drugs.map((drug, idx) => (
              <Card key={drug.inputName} className="overflow-hidden">
                <div
                  className="h-1 w-full"
                  style={{
                    backgroundColor: DRUG_COLORS[idx % DRUG_COLORS.length],
                  }}
                />
                <CardContent className="flex flex-col gap-1 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-bold text-foreground">
                      {drug.inputName}
                    </span>
                    {drug.rxcui && (
                      <Badge variant="outline" className="font-mono text-[10px]">
                        {drug.rxcui}
                      </Badge>
                    )}
                  </div>
                  <p className="text-2xl font-bold text-foreground">
                    {drug.totalReports.toLocaleString()}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    FAERS reports
                    {drug.topReaction ? ` · Top: ${drug.topReaction}` : ""}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Controls row */}
          <Tabs defaultValue="chart" className="w-full">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <TabsList>
                <TabsTrigger value="chart">
                  <BarChart3 className="h-4 w-4" />
                  Bar Chart
                </TabsTrigger>
                <TabsTrigger value="heatmap">
                  <Grid3X3 className="h-4 w-4" />
                  Heatmap
                </TabsTrigger>
                <TabsTrigger value="table">
                  <Table2 className="h-4 w-4" />
                  Terms Table
                </TabsTrigger>
              </TabsList>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPlainEnglish((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-foreground transition-colors hover:bg-muted cursor-pointer"
                >
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full",
                      plainEnglish ? "bg-teal-500" : "bg-slate-400"
                    )}
                  />
                  {plainEnglish ? "Plain English labels" : "MedDRA clinical terms"}
                </button>
                <Badge variant="secondary">
                  {data.meta.aiMode === "live"
                    ? `AI Grouped · ${data.meta.model}`
                    : "Deterministic FAERS"}
                </Badge>
                {data.meta.cached && <Badge variant="outline">Cached</Badge>}
              </div>
            </div>

            {/* Grouped Bar Chart */}
            <TabsContent value="chart">
              <Card>
                <CardHeader>
                  <CardTitle>Relative Reporting Share (% of Reports)</CardTitle>
                  <CardDescription>
                    Normalized by each drug&apos;s total matching FAERS report
                    count so higher prescribing volume does not distort the
                    comparison.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-[420px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={chartData}
                        layout="vertical"
                        margin={{ top: 4, right: 20, left: 20, bottom: 4 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          horizontal={false}
                          stroke="var(--border)"
                        />
                        <XAxis
                          type="number"
                          unit="%"
                          tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                        />
                        <YAxis
                          type="category"
                          dataKey="label"
                          width={150}
                          tick={{ fontSize: 11, fill: "var(--foreground)" }}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "var(--card)",
                            borderColor: "var(--border)",
                            borderRadius: "0.75rem",
                            fontSize: "12px",
                            color: "var(--foreground)",
                          }}
                          formatter={(value) => [`${String(value ?? 0)}%`, "Share"]}
                        />
                        <Legend wrapperStyle={{ fontSize: "12px" }} />
                        {data.drugs.map((drug, idx) => (
                          <Bar
                            key={drug.inputName}
                            dataKey={drug.inputName}
                            fill={DRUG_COLORS[idx % DRUG_COLORS.length]}
                            radius={[0, 4, 4, 0]}
                          />
                        ))}
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Heatmap Matrix */}
            <TabsContent value="heatmap">
              <Card>
                <CardHeader>
                  <CardTitle>Comparative Reaction Heatmap</CardTitle>
                  <CardDescription>
                    Darker cells indicate a higher relative reporting share (%)
                    within that reaction row.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[540px] border-separate border-spacing-1 text-xs">
                      <thead>
                        <tr>
                          <th className="p-2 text-left font-semibold text-muted-foreground">
                            Reaction
                          </th>
                          <th className="p-2 text-left font-semibold text-muted-foreground">
                            System
                          </th>
                          {data.drugs.map((d) => (
                            <th
                              key={d.inputName}
                              className="p-2 text-center font-semibold text-foreground"
                            >
                              {d.inputName}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {data.rows.map((row) => (
                          <tr key={row.meddraTerm}>
                            <td className="rounded bg-muted/40 px-2.5 py-2 font-medium text-foreground">
                              {plainEnglish ? row.plainEnglish : row.meddraTerm}
                            </td>
                            <td className="px-2 py-2 text-[11px] text-muted-foreground whitespace-nowrap">
                              {row.organSystem}
                            </td>
                            {data.drugs.map((d) => {
                              const val = row.values[d.inputName] ?? {
                                count: 0,
                                sharePct: 0,
                              };
                              return (
                                <td
                                  key={d.inputName}
                                  title={`${val.count.toLocaleString()} / ${d.totalReports.toLocaleString()} reports (${val.sharePct}%)`}
                                  className="rounded border border-border/50 px-2.5 py-2 text-center font-mono text-foreground"
                                  style={{
                                    backgroundColor: heatBg(
                                      val.sharePct,
                                      row.maxSharePct
                                    ),
                                  }}
                                >
                                  {val.sharePct > 0 ? `${val.sharePct}%` : "—"}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Searchable Terms Table */}
            <TabsContent value="table">
              <Card>
                <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle>MedDRA ↔ Plain English Terms</CardTitle>
                    <CardDescription>
                      Search reaction terms or organ systems with raw report
                      counts and normalized share.
                    </CardDescription>
                  </div>
                  <Input
                    value={termFilter}
                    onChange={(e) => setTermFilter(e.target.value)}
                    placeholder="Filter terms or system..."
                    className="w-full sm:w-64"
                  />
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[600px] text-left text-xs">
                      <thead className="border-b border-border text-muted-foreground">
                        <tr>
                          <th className="py-2 pr-3 font-semibold">MedDRA</th>
                          <th className="py-2 pr-3 font-semibold">Plain English</th>
                          <th className="py-2 pr-3 font-semibold">Organ System</th>
                          {data.drugs.map((d) => (
                            <th
                              key={d.inputName}
                              className="py-2 px-2 text-right font-semibold text-foreground"
                            >
                              {d.inputName}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/70">
                        {filteredTableRows.map((row) => (
                          <tr key={row.meddraTerm}>
                            <td className="py-2.5 pr-3 font-medium text-foreground">
                              {row.meddraTerm}
                            </td>
                            <td className="py-2.5 pr-3 text-muted-foreground">
                              {row.plainEnglish}
                            </td>
                            <td className="py-2.5 pr-3">
                              <Badge variant="outline" className="text-[10px]">
                                {row.organSystem}
                              </Badge>
                            </td>
                            {data.drugs.map((d) => {
                              const val = row.values[d.inputName];
                              return (
                                <td
                                  key={d.inputName}
                                  className="py-2.5 px-2 text-right font-mono text-foreground"
                                >
                                  {val && val.count > 0
                                    ? `${val.sharePct}% (${val.count.toLocaleString()})`
                                    : "—"}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Key Differences Brief */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Shared Class Effects</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-foreground sm:text-sm">
                  {data.brief.sharedClassEffects.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">
                  Notable Reporting Differences
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {data.brief.notableDifferences.map((diff, i) => (
                  <div
                    key={i}
                    className="rounded-lg border border-border bg-muted/30 p-3 text-xs"
                  >
                    <p className="font-semibold text-foreground">
                      {diff.drug}: {diff.observation}
                    </p>
                    <p className="mt-0.5 text-muted-foreground">
                      {diff.relativeSignalNote}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Caveats */}
          <Card className="border-amber-200/80 bg-amber-50/40 dark:border-amber-500/25 dark:bg-amber-950/20">
            <CardContent className="flex items-start gap-2.5 p-4 text-xs text-amber-950 dark:text-amber-100">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <div className="space-y-1">
                <p className="font-semibold">
                  Important FAERS Caveats (Correlation ≠ Causation)
                </p>
                <ul className="list-disc space-y-0.5 pl-4">
                  {data.brief.interpretationCaveats.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
