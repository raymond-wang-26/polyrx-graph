"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BellRing,
  Calendar,
  ExternalLink,
  RefreshCw,
  Search,
  ShieldAlert,
} from "lucide-react";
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { SafetyAlertItem, SafetyAlertsPayload } from "@/lib/alerts";

function classBadgeVariant(
  classification?: string
): "major" | "moderate" | "minor" | "secondary" {
  if (!classification) return "secondary";
  if (classification.includes("Class I") && !classification.includes("II")) {
    return "major";
  }
  if (classification.includes("Class II") && !classification.includes("III")) {
    return "moderate";
  }
  if (classification.includes("Class III")) return "minor";
  return "secondary";
}

export function SafetyAlertsView() {
  const [data, setData] = useState<SafetyAlertsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<"all" | "medwatch" | "recall">("all");
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/alerts", { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to fetch alerts");
        return (await res.json()) as SafetyAlertsPayload;
      })
      .then((payload) => {
        setData(payload);
        setError(null);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError("Could not load FDA safety feeds right now. Try refreshing.");
      })
      .finally(() => {
        setLoading(false);
      });
    return () => controller.abort();
  }, [reloadTick]);

  function refresh() {
    setLoading(true);
    setReloadTick((t) => t + 1);
  }

  const combined = useMemo(() => {
    if (!data) return [];
    const list: SafetyAlertItem[] =
      tab === "medwatch"
        ? data.alerts
        : tab === "recall"
          ? data.recalls
          : [...data.alerts, ...data.recalls].sort((a, b) =>
              b.date.localeCompare(a.date)
            );
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        (item.firm?.toLowerCase().includes(q) ?? false)
    );
  }, [data, query, tab]);

  return (
    <div className="flex flex-col gap-6">
      {/* Header row */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            FDA Safety Alerts &amp; Drug Recalls
          </h1>
          <p className="max-w-3xl text-sm text-muted-foreground sm:text-base">
            Live public-domain feeds from{" "}
            <strong className="text-foreground">FDA MedWatch RSS</strong> and{" "}
            <strong className="text-foreground">
              OpenFDA Drug Enforcement
            </strong>{" "}
            reports—refreshed and cached automatically.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={refresh}
          disabled={loading}
          className="shrink-0 self-start sm:self-auto"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
          />
          Refresh Feeds
        </Button>
      </section>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={tab}
          onValueChange={(v) => setTab(v as "all" | "medwatch" | "recall")}
        >
          <TabsList>
            <TabsTrigger value="all">
              All ({(data?.alerts.length ?? 0) + (data?.recalls.length ?? 0)})
            </TabsTrigger>
            <TabsTrigger value="medwatch">
              <BellRing className="h-3.5 w-3.5" />
              MedWatch ({data?.alerts.length ?? 0})
            </TabsTrigger>
            <TabsTrigger value="recall">
              <ShieldAlert className="h-3.5 w-3.5" />
              Recalls ({data?.recalls.length ?? 0})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by drug name, reason, or firm..."
            className="pl-9"
            aria-label="Filter FDA alerts and recalls"
          />
        </div>
      </div>

      {/* Feed health strip */}
      {data && (!data.sourcesOk.medwatch || !data.sourcesOk.openfdaRecalls) && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-300/80 bg-amber-50/70 px-4 py-2.5 text-xs text-amber-950 dark:border-amber-500/30 dark:bg-amber-950/35 dark:text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            {!data.sourcesOk.medwatch && "MedWatch RSS temporarily unreachable. "}
            {!data.sourcesOk.openfdaRecalls &&
              "OpenFDA Enforcement API temporarily unreachable."}
          </span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900 dark:border-red-500/40 dark:bg-red-950/50 dark:text-red-200">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {/* Loading skeletons */}
      {loading && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-40 w-full rounded-xl" />
          ))}
        </div>
      )}

      {/* Cards */}
      {!loading && !error && combined.length === 0 && (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No alerts or recalls matched{" "}
            <strong className="text-foreground">&ldquo;{query}&rdquo;</strong>.
          </CardContent>
        </Card>
      )}

      {!loading && combined.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {combined.map((item) => (
            <Card
              key={item.id}
              className="flex flex-col justify-between transition-shadow hover:shadow-md"
            >
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {item.source === "medwatch" ? (
                      <Badge variant="additive">MedWatch Safety Alert</Badge>
                    ) : (
                      <Badge variant={classBadgeVariant(item.classification)}>
                        {item.classification || "Drug Recall"}
                      </Badge>
                    )}
                    {item.status && (
                      <Badge variant="outline">{item.status}</Badge>
                    )}
                  </div>
                  {item.date && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                      <Calendar className="h-3 w-3" />
                      {item.date}
                    </span>
                  )}
                </div>
                <CardTitle className="pt-1.5 text-base leading-snug">
                  {item.title}
                </CardTitle>
                {item.firm && (
                  <CardDescription className="text-xs">
                    Firm: {item.firm}
                  </CardDescription>
                )}
              </CardHeader>
              <CardContent className="flex flex-1 flex-col justify-between gap-4 pt-0">
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {item.summary}
                </p>
                <div className="flex items-center justify-between border-t border-border/70 pt-3">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
                  >
                    Official FDA Notice
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Recall Class explainer */}
      <Card className="bg-muted/30">
        <CardContent className="grid grid-cols-1 gap-3 p-4 text-xs sm:grid-cols-3">
          <div>
            <Badge variant="major" className="mb-1">
              Class I Recall
            </Badge>
            <p className="text-muted-foreground">
              Highest risk — reasonable probability of serious adverse health
              consequences or death.
            </p>
          </div>
          <div>
            <Badge variant="moderate" className="mb-1">
              Class II Recall
            </Badge>
            <p className="text-muted-foreground">
              Moderate risk — may cause temporary or medically reversible
              adverse effects.
            </p>
          </div>
          <div>
            <Badge variant="minor" className="mb-1">
              Class III Recall
            </Badge>
            <p className="text-muted-foreground">
              Lowest risk — not likely to cause adverse health consequences
              (e.g., packaging/labeling).
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
