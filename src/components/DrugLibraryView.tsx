"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Network, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
import type { NodeType } from "@/lib/schemas";
import { NODE_TYPE_LABELS } from "@/lib/severity";

export function DrugLibraryView() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | NodeType>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DRUG_CATALOG.filter((drug) => {
      if (filter !== "all" && drug.type !== filter) return false;
      if (!q) return true;
      return (
        drug.name.toLowerCase().includes(q) ||
        drug.drugClass.toLowerCase().includes(q) ||
        drug.brandNames.some((b) => b.toLowerCase().includes(q)) ||
        drug.summary.toLowerCase().includes(q)
      );
    }).sort((a, b) => a.name.localeCompare(b.name));
  }, [query, filter]);

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Drug &amp; Supplement Reference Library
        </h1>
        <p className="max-w-3xl text-sm text-muted-foreground sm:text-base">
          Browse brand ↔ generic names, metabolic pathways, interaction
          watch-outs, and live{" "}
          <strong className="text-foreground">NIH MedlinePlus</strong>,{" "}
          <strong className="text-foreground">DailyMed</strong>, and{" "}
          <strong className="text-foreground">OpenFDA FAERS</strong> data.
        </p>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={filter}
          onValueChange={(v) => setFilter(v as "all" | NodeType)}
        >
          <TabsList>
            <TabsTrigger value="all">All ({DRUG_CATALOG.length})</TabsTrigger>
            <TabsTrigger value="rx">Rx</TabsTrigger>
            <TabsTrigger value="otc">OTC</TabsTrigger>
            <TabsTrigger value="supplement">Supplements</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search generic, brand (e.g., Motrin), or class..."
            className="pl-9"
            aria-label="Search drug library"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No drugs matched{" "}
            <strong className="text-foreground">&ldquo;{query}&rdquo;</strong>.
            You can still enter any medication directly in the{" "}
            <Link
              href="/"
              className="font-semibold text-teal-700 hover:underline dark:text-teal-400"
            >
              Interaction Explorer
            </Link>
            .
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((drug) => (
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
      )}
    </div>
  );
}
