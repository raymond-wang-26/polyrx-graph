"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Database, Loader2, Network, Search } from "lucide-react";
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DRUG_CATALOG } from "@/lib/drugs";
import type { NodeType, NormalizeSuggestion } from "@/lib/schemas";
import { NODE_TYPE_LABELS } from "@/lib/severity";
import { cn } from "@/lib/utils";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const PAGE_SIZE = 36;

export function DrugLibraryView() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | NodeType>("all");
  const [letter, setLetter] = useState<string>("ALL");
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);
  const [liveHits, setLiveHits] = useState<NormalizeSuggestion[]>([]);
  const [liveLoading, setLiveLoading] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLiveLoading(true);
      try {
        const res = await fetch(
          `/api/normalize?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        if (res.ok) {
          const data = (await res.json()) as {
            suggestions: NormalizeSuggestion[];
          };
          setLiveHits(data.suggestions ?? []);
        }
      } catch {
        // Ignore aborted or transient fetch errors
      } finally {
        setLiveLoading(false);
      }
    }, 260);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const counts = useMemo(
    () => ({
      all: DRUG_CATALOG.length,
      rx: DRUG_CATALOG.filter((d) => d.type === "rx").length,
      otc: DRUG_CATALOG.filter((d) => d.type === "otc").length,
      supplement: DRUG_CATALOG.filter((d) => d.type === "supplement").length,
    }),
    []
  );

  const availableLetters = useMemo(() => {
    const set = new Set<string>();
    for (const drug of DRUG_CATALOG) {
      if (filter !== "all" && drug.type !== filter) continue;
      set.add(drug.name[0]?.toUpperCase() ?? "");
    }
    return set;
  }, [filter]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DRUG_CATALOG.filter((drug) => {
      if (filter !== "all" && drug.type !== filter) return false;
      if (!q && letter !== "ALL" && drug.name[0]?.toUpperCase() !== letter) {
        return false;
      }
      if (!q) return true;
      return (
        drug.name.toLowerCase().includes(q) ||
        drug.drugClass.toLowerCase().includes(q) ||
        drug.brandNames.some((b) => b.toLowerCase().includes(q)) ||
        drug.summary.toLowerCase().includes(q)
      );
    }).sort((a, b) => a.name.localeCompare(b.name));
  }, [query, filter, letter]);

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Drug &amp; Supplement Reference Library
        </h1>
        <p className="max-w-3xl text-sm text-muted-foreground sm:text-base">
          Browse <strong className="text-foreground">{counts.all}</strong>{" "}
          curated Rx, OTC, and supplement profiles—or search{" "}
          <strong className="text-foreground">any U.S. medication</strong>{" "}
          live via NIH RxTerms &amp; OpenFDA.
        </p>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={filter}
          onValueChange={(v) => {
            setFilter(v as "all" | NodeType);
            setLetter("ALL");
            setVisibleCount(PAGE_SIZE);
          }}
        >
          <TabsList>
            <TabsTrigger value="all">All ({counts.all})</TabsTrigger>
            <TabsTrigger value="rx">Rx ({counts.rx})</TabsTrigger>
            <TabsTrigger value="otc">OTC ({counts.otc})</TabsTrigger>
            <TabsTrigger value="supplement">
              Supplements ({counts.supplement})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => {
              const next = e.target.value;
              setQuery(next);
              setVisibleCount(PAGE_SIZE);
              if (next.trim().length < 2) {
                setLiveHits([]);
                setLiveLoading(false);
              }
            }}
            placeholder="Search any drug (e.g., Tacrolimus, Ozempic, Eliquis)..."
            className="pl-9"
            aria-label="Search drug library"
          />
        </div>
      </div>

      {/* A–Z Filter Bar */}
      {!query.trim() && (
        <div
          aria-label="Filter by first letter"
          className="flex flex-wrap items-center gap-1 rounded-xl border border-border bg-card/70 p-2"
        >
          <button
            type="button"
            onClick={() => {
              setLetter("ALL");
              setVisibleCount(PAGE_SIZE);
            }}
            className={cn(
              "rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer",
              letter === "ALL"
                ? "bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            All
          </button>
          {ALPHABET.map((ch) => {
            const enabled = availableLetters.has(ch);
            return (
              <button
                key={ch}
                type="button"
                disabled={!enabled}
                onClick={() => {
                  setLetter(ch);
                  setVisibleCount(PAGE_SIZE);
                }}
                className={cn(
                  "h-7 w-7 rounded-md text-xs font-medium transition-colors",
                  !enabled && "opacity-30 cursor-not-allowed",
                  enabled && letter === ch &&
                    "bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950 cursor-pointer",
                  enabled && letter !== ch &&
                    "text-foreground hover:bg-muted cursor-pointer"
                )}
              >
                {ch}
              </button>
            );
          })}
        </div>
      )}

      <div className="text-xs text-muted-foreground">
        Showing{" "}
        <strong className="text-foreground">
          {Math.min(visibleCount, filtered.length)}
        </strong>{" "}
        of <strong className="text-foreground">{filtered.length}</strong>{" "}
        {filtered.length === 1 ? "profile" : "profiles"}
        {letter !== "ALL" && !query.trim() && ` starting with "${letter}"`}
      </div>

      {filtered.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            No curated entries matched{" "}
            <strong className="text-foreground">&ldquo;{query}&rdquo;</strong>
            —check the live NIH / FDA lookup results below.
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filtered.slice(0, visibleCount).map((drug) => (
            <Card
              key={drug.slug}
              className="flex flex-col justify-between transition-shadow hover:shadow-md"
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <Badge
                    variant={
                      drug.type === "rx"
                        ? "default"
                        : drug.type === "otc"
                          ? "additive"
                          : "none"
                    }
                  >
                    {NODE_TYPE_LABELS[drug.type]}
                  </Badge>
                  {drug.rxcui && (
                    <span className="font-mono text-[10px] text-muted-foreground">
                      RxCUI {drug.rxcui}
                    </span>
                  )}
                </div>
                <CardTitle className="pt-1 text-lg">
                  <Link
                    href={`/drugs/${drug.slug}`}
                    className="hover:text-teal-700 dark:hover:text-teal-400"
                  >
                    {drug.name}
                  </Link>
                </CardTitle>
                <CardDescription className="text-xs">
                  {drug.drugClass}
                  {drug.brandNames.length > 0 &&
                    ` · ${drug.brandNames.slice(0, 3).join(", ")}`}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col justify-between gap-4 pt-0">
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {drug.summary}
                </p>
                <div className="flex items-center justify-between border-t border-border/70 pt-3">
                  <Link
                    href={`/drugs/${drug.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
                  >
                    View Profile
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    href={`/?add=${encodeURIComponent(
                      [drug.name, drug.compareWith[0]].filter(Boolean).join(",")
                    )}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                  >
                    <Network className="h-3.5 w-3.5" />
                    Compare
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
          </div>

          {filtered.length > visibleCount && (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
              >
                Show more ({filtered.length - visibleCount} remaining)
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setVisibleCount(filtered.length)}
              >
                Show all ({filtered.length})
              </Button>
            </div>
          )}
        </>
      )}

      {/* Live NIH / FDA Database Lookup for ANY medication */}
      {query.trim().length >= 2 && (
        <Card className="border-teal-200/70 bg-teal-50/30 dark:border-teal-500/25 dark:bg-teal-950/15">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Database className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                Live NIH / FDA Database Matches for &ldquo;{query.trim()}&rdquo;
              </CardTitle>
              {liveLoading && (
                <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
              )}
            </div>
            <CardDescription className="text-xs">
              Can&apos;t find a drug in the curated list? Open a live monograph
              pulled directly from RxNorm, OpenFDA labels, DailyMed,
              MedlinePlus, and FAERS.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {liveHits.length === 0 && !liveLoading ? (
              <Link
                href={`/drugs/lookup?name=${encodeURIComponent(query.trim())}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
              >
                Try direct OpenFDA lookup for &ldquo;{query.trim()}&rdquo;
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {liveHits.map((hit, idx) => (
                  <Link
                    key={`${hit.name}-${idx}`}
                    href={`/drugs/lookup?name=${encodeURIComponent(hit.name)}${
                      hit.rxcui ? `&rxcui=${encodeURIComponent(hit.rxcui)}` : ""
                    }`}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2.5 text-xs font-medium text-foreground transition-colors hover:border-teal-500 hover:bg-muted/60"
                  >
                    <span className="truncate">{hit.name}</span>
                    <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                      {hit.rxcui ? `RxCUI ${hit.rxcui}` : "Lookup →"}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
