"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  ExternalLink,
  FlaskConical,
  Network,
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
import { Skeleton } from "@/components/ui/skeleton";
import type { DrugInfoPayload } from "@/app/api/drug-info/route";
import type { DrugProfile } from "@/lib/drugs";
import { NODE_TYPE_LABELS } from "@/lib/severity";

interface DrugProfileViewProps {
  drug: DrugProfile;
}

export function DrugProfileView({ drug }: DrugProfileViewProps) {
  const [liveInfo, setLiveInfo] = useState<DrugInfoPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ name: drug.name });
    if (drug.rxcui) params.set("rxcui", drug.rxcui);

    fetch(`/api/drug-info?${params.toString()}`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as DrugInfoPayload;
      })
      .then((payload) => {
        setLiveInfo(payload);
      })
      .catch(() => {
        // Leave static profile intact if external NIH/FDA enrichment fails
      })
      .finally(() => {
        setLoading(false);
      });

    return () => controller.abort();
  }, [drug.name, drug.rxcui]);

  const maxCount = Math.max(
    ...(liveInfo?.topReactions.map((r) => r.count) ?? [1]),
    1
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/drugs"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Drug Library
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link
              href={`/compare?drugs=${encodeURIComponent(
                [drug.name, ...drug.compareWith.slice(0, 1)].join(",")
              )}`}
            >
              <Activity className="h-4 w-4" />
              Compare Side Effects
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link
              href={`/?add=${encodeURIComponent(
                [drug.name, ...drug.compareWith.slice(0, 2)].join(",")
              )}`}
            >
              <Network className="h-4 w-4" />
              Analyze in Explorer
            </Link>
          </Button>
        </div>
      </div>

      {/* Hero card */}
      <Card>
        <CardHeader className="gap-2">
          <div className="flex flex-wrap items-center gap-2">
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
            <Badge variant="outline">{drug.drugClass}</Badge>
            {drug.rxcui && (
              <Badge variant="secondary" className="font-mono text-[11px]">
                RxCUI {drug.rxcui}
              </Badge>
            )}
          </div>
          <CardTitle className="text-2xl sm:text-3xl">{drug.name}</CardTitle>
          {drug.brandNames.length > 0 && (
            <CardDescription className="text-sm">
              Common brand / alias names:{" "}
              <strong className="text-foreground">
                {drug.brandNames.join(", ")}
              </strong>
            </CardDescription>
          )}
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <p className="text-sm leading-relaxed text-foreground">
            {drug.summary}
          </p>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-lg border border-border bg-muted/30 p-4">
              <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <BookOpen className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                Common Uses
              </h3>
              <ul className="list-disc space-y-1 pl-4 text-sm text-foreground">
                {drug.commonUses.map((use) => (
                  <li key={use}>{use}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-border bg-muted/30 p-4">
              <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <FlaskConical className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                Key Pathways &amp; Mechanisms
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {drug.keyPathways.map((pathway) => (
                  <span
                    key={pathway}
                    className="rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground"
                  >
                    {pathway}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Interactions & Cautions */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              Key Interaction Watch-Outs
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <ul className="list-disc space-y-2 pl-4 text-sm leading-relaxed text-foreground">
              {drug.interactionHighlights.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
              <span className="text-xs font-medium text-muted-foreground">
                Quick compare:
              </span>
              {drug.compareWith.map((other) => (
                <Link
                  key={other}
                  href={`/?add=${encodeURIComponent(`${drug.name},${other}`)}`}
                  className="rounded-full border border-border bg-muted/60 px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-teal-500 hover:bg-teal-50/70 dark:hover:bg-teal-950/40"
                >
                  {drug.name} + {other}
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldAlert className="h-4 w-4 text-red-600 dark:text-red-400" />
              Safety Cautions &amp; Official References
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <ul className="list-disc space-y-2 pl-4 text-sm leading-relaxed text-foreground">
              {drug.cautions.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>

            <div className="flex flex-col gap-2 border-t border-border pt-3">
              {loading ? (
                <Skeleton className="h-10 w-full rounded-lg" />
              ) : (
                <div className="flex flex-wrap gap-2">
                  {liveInfo?.medlinePlusUrl && (
                    <a
                      href={liveInfo.medlinePlusUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted/50 px-3 py-1.5 text-xs font-semibold text-teal-700 hover:bg-muted dark:text-teal-400"
                    >
                      MedlinePlus Patient Guide
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                  {liveInfo?.dailyMedUrl && (
                    <a
                      href={liveInfo.dailyMedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted/50 px-3 py-1.5 text-xs font-semibold text-teal-700 hover:bg-muted dark:text-teal-400"
                    >
                      DailyMed FDA Label
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                  {!liveInfo?.medlinePlusUrl && !liveInfo?.dailyMedUrl && (
                    <p className="text-xs text-muted-foreground">
                      Official NIH drug-label links are unavailable for this
                      supplement or request right now.
                    </p>
                  )}
                </div>
              )}
              {liveInfo?.medlinePlusSummary && (
                <p className="text-xs italic leading-relaxed text-muted-foreground">
                  {liveInfo.medlinePlusSummary}
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Live OpenFDA FAERS Snapshot */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Activity className="h-4 w-4 text-teal-600 dark:text-teal-400" />
            Top Reported Adverse Events (OpenFDA FAERS Snapshot)
          </CardTitle>
          <CardDescription>
            Voluntary reports submitted to FDA FAERS—reflects reporting
            frequency, not verified incidence rates or causation.
            {liveInfo?.totalReports
              ? ` Total matching reports: ${liveInfo.totalReports.toLocaleString()}.`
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
          ) : liveInfo && liveInfo.topReactions.length > 0 ? (
            <div className="flex flex-col gap-2.5">
              {liveInfo.topReactions.map((row) => (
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
              No FAERS reaction counts returned for {drug.name} (common for
              supplements or botanical extracts).
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
