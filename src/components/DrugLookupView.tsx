"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  ExternalLink,
  FileText,
  Network,
  ShieldAlert,
} from "lucide-react";
import type { DrugInfoPayload } from "@/app/api/drug-info/route";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function DrugLookupView() {
  const searchParams = useSearchParams();
  const name = searchParams.get("name")?.trim() ?? "";
  const rxcui = searchParams.get("rxcui")?.trim() ?? "";

  const [info, setInfo] = useState<DrugInfoPayload | null>(null);
  const [loading, setLoading] = useState(Boolean(name));

  useEffect(() => {
    if (!name) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ name });
    if (rxcui) params.set("rxcui", rxcui);

    fetch(`/api/drug-info?${params.toString()}`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as DrugInfoPayload;
      })
      .then((payload) => setInfo(payload))
      .catch(() => {
        // Handled cleanly below
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [name, rxcui]);

  if (!name) {
    return (
      <Card className="border-dashed">
        <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
          <p className="text-sm text-muted-foreground">
            No drug name provided. Search any medication from the Drug Library.
          </p>
          <Button asChild size="sm">
            <Link href="/drugs">Go to Drug Library</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const maxCount = Math.max(
    ...(info?.topReactions.map((r) => r.count) ?? [1]),
    1
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/drugs"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Drug Library
        </Link>
        <Button asChild size="sm">
          <Link href={`/?add=${encodeURIComponent(name)}`}>
            <Network className="h-4 w-4" />
            Add to Interaction Explorer
          </Link>
        </Button>
      </div>

      {/* Header Card */}
      <Card>
        <CardHeader className="gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="additive">Live NIH / FDA Lookup</Badge>
            {(info?.rxcui || rxcui) && (
              <Badge variant="secondary" className="font-mono text-[11px]">
                RxCUI {info?.rxcui || rxcui}
              </Badge>
            )}
            {info?.pharmacologicClass.slice(0, 2).map((cls) => (
              <Badge key={cls} variant="outline">
                {cls}
              </Badge>
            ))}
          </div>
          <CardTitle className="text-2xl sm:text-3xl">{name}</CardTitle>
          {info && (info.genericName || info.brandNames.length > 0) && (
            <CardDescription className="text-sm">
              {info.genericName && (
                <>
                  Generic:{" "}
                  <strong className="text-foreground">
                    {info.genericName}
                  </strong>
                </>
              )}
              {info.genericName && info.brandNames.length > 0 && " · "}
              {info.brandNames.length > 0 && (
                <>
                  Brands:{" "}
                  <strong className="text-foreground">
                    {info.brandNames.join(", ")}
                  </strong>
                </>
              )}
            </CardDescription>
          )}
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {loading ? (
            <Skeleton className="h-14 w-full rounded-lg" />
          ) : (
            <>
              {info?.medlinePlusSummary && (
                <p className="text-sm leading-relaxed text-foreground">
                  {info.medlinePlusSummary}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                {info?.medlinePlusUrl && (
                  <a
                    href={info.medlinePlusUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted/50 px-3 py-1.5 text-xs font-semibold text-teal-700 hover:bg-muted dark:text-teal-400"
                  >
                    MedlinePlus Patient Guide
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                {info?.dailyMedUrl && (
                  <a
                    href={info.dailyMedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted/50 px-3 py-1.5 text-xs font-semibold text-teal-700 hover:bg-muted dark:text-teal-400"
                  >
                    DailyMed FDA Label
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* OpenFDA Label Sections */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-40 w-full rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[
            {
              title: "Indications & Usage",
              icon: BookOpen,
              text: info?.fdaLabel.indications,
            },
            {
              title: "Warnings & Cautions",
              icon: ShieldAlert,
              text: info?.fdaLabel.warnings,
            },
            {
              title: "Drug Interactions (FDA Label)",
              icon: AlertTriangle,
              text: info?.fdaLabel.interactions,
            },
            {
              title: "Adverse Reactions (FDA Label)",
              icon: FileText,
              text: info?.fdaLabel.adverseReactions,
            },
          ].map(({ title, icon: Icon, text }) => (
            <Card key={title}>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Icon className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                  {title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {text ||
                    "No matching OpenFDA drug-label excerpt found for this entry (common for supplements or combination brand strings)."}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* FAERS Snapshot */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Activity className="h-4 w-4 text-teal-600 dark:text-teal-400" />
            Top Reported Adverse Events (OpenFDA FAERS Snapshot)
          </CardTitle>
          <CardDescription>
            Voluntary reports submitted to FDA FAERS—not incidence rates or
            causation.
            {info?.totalReports
              ? ` Total matching reports: ${info.totalReports.toLocaleString()}.`
              : ""}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-6 w-full rounded" />
              ))}
            </div>
          ) : info && info.topReactions.length > 0 ? (
            <div className="flex flex-col gap-2.5">
              {info.topReactions.map((row) => (
                <div key={row.term} className="flex items-center gap-3 text-xs">
                  <span className="w-44 shrink-0 truncate font-medium text-foreground">
                    {row.term}
                  </span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-teal-600 dark:bg-teal-500"
                      style={{
                        width: `${Math.max((row.count / maxCount) * 100, 3)}%`,
                      }}
                    />
                  </div>
                  <span className="w-16 shrink-0 text-right font-mono text-muted-foreground">
                    {row.count.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              No FAERS reaction counts returned for {name}.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
