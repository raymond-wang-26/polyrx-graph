"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Clock, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SAFETY_GUIDES, type SafetyGuide } from "@/lib/guides";

const CATEGORIES: Array<"All" | SafetyGuide["category"]> = [
  "All",
  "Mechanisms",
  "OTC Safety",
  "Supplements",
  "Data Literacy",
  "Checklists",
];

export function GuidesIndexView() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"All" | SafetyGuide["category"]>(
    "All"
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SAFETY_GUIDES.filter((g) => {
      if (category !== "All" && g.category !== category) return false;
      if (!q) return true;
      return (
        g.title.toLowerCase().includes(q) ||
        g.summary.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Medication Safety Guides &amp; Reference Wiki
        </h1>
        <p className="max-w-3xl text-sm text-muted-foreground sm:text-base">
          Concise, plain-English guides covering drug metabolism, supplement
          risks, OTC label reading, and FDA safety data literacy.
        </p>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                category === cat
                  ? "border-teal-600 bg-teal-600 text-white dark:border-teal-400 dark:bg-teal-500 dark:text-slate-950"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search guides..."
            className="pl-9"
            aria-label="Search safety guides"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No guides matched{" "}
            <strong className="text-foreground">&ldquo;{query}&rdquo;</strong>.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((guide) => (
            <Card
              key={guide.slug}
              className="flex flex-col justify-between transition-shadow hover:shadow-md"
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="secondary">{guide.category}</Badge>
                  <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    {guide.readingTime}
                  </span>
                </div>
                <CardTitle className="pt-1.5 text-lg leading-snug">
                  <Link
                    href={`/guides/${guide.slug}`}
                    className="hover:text-teal-700 dark:hover:text-teal-400"
                  >
                    {guide.title}
                  </Link>
                </CardTitle>
                <CardDescription className="text-xs leading-relaxed">
                  {guide.summary}
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="border-t border-border/70 pt-3">
                  <Link
                    href={`/guides/${guide.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
                  >
                    Read Guide
                    <ArrowRight className="h-3.5 w-3.5" />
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
