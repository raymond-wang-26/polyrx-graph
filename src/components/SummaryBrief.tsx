"use client";

import { useMemo, useState } from "react";
import {
  Check,
  Copy,
  Database,
  Download,
  Info,
  Printer,
  Stethoscope,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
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
import type { AnalyzeApiResponse } from "@/lib/schemas";
import { SEVERITY_META, SEVERITY_ORDER } from "@/lib/severity";

interface SummaryBriefProps {
  analysis: AnalyzeApiResponse;
}

export function SummaryBrief({ analysis }: SummaryBriefProps) {
  const [copied, setCopied] = useState(false);

  const chartData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const sev of SEVERITY_ORDER) counts.set(sev, 0);
    for (const edge of analysis.edges) {
      counts.set(edge.severity, (counts.get(edge.severity) ?? 0) + 1);
    }
    return SEVERITY_ORDER.map((sev) => ({
      severity: sev,
      label: SEVERITY_META[sev].shortLabel,
      count: counts.get(sev) ?? 0,
      color: SEVERITY_META[sev].hex,
    }));
  }, [analysis.edges]);

  const markdownBrief = useMemo(() => {
    const lines: string[] = [
      "# PolyRx Graph — Interaction Summary Brief",
      "",
      `**Items:** ${analysis.nodes.map((n) => n.label).join(", ")}`,
    ];
    if (analysis.meta.contextApplied.length > 0) {
      lines.push(`**Context:** ${analysis.meta.contextApplied.join(", ")}`);
    }
    lines.push(
      `**Mode:** ${analysis.meta.mode}${analysis.meta.model ? ` (${analysis.meta.model})` : ""}`,
      "",
      "## Overall Summary",
      analysis.overallSummary,
      "",
      "## Flagged Pairs"
    );
    const labelById = new Map(analysis.nodes.map((n) => [n.id, n.label]));
    for (const edge of analysis.edges) {
      lines.push(
        `- **${labelById.get(edge.source) ?? edge.source} + ${labelById.get(edge.target) ?? edge.target}** (${SEVERITY_META[edge.severity].label}): ${edge.clinicalEffect}`
      );
    }
    lines.push("", "## Questions for Your Pharmacist / Doctor");
    for (const q of analysis.questionsForPharmacist) {
      lines.push(`- [ ] ${q}`);
    }
    if (analysis.caveats.length > 0) {
      lines.push("", "## Caveats");
      for (const c of analysis.caveats) {
        lines.push(`- ${c}`);
      }
    }
    lines.push(
      "",
      "_Educational POC only — not medical advice. Verify all changes with a licensed pharmacist or physician._"
    );
    return lines.join("\n");
  }, [analysis]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(markdownBrief);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  }

  function handleDownload() {
    const blob = new Blob([markdownBrief], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "polyrx-summary-brief.md";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Top Row: Chart + Summary */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Pair Severity Distribution</CardTitle>
            <CardDescription>
              {analysis.edges.length}{" "}
              {analysis.edges.length === 1 ? "pair" : "pairs"} evaluated across{" "}
              {analysis.nodes.length} items
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 8, right: 12, left: -20, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="var(--border)"
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: "var(--muted)", opacity: 0.5 }}
                    contentStyle={{
                      backgroundColor: "var(--card)",
                      borderColor: "var(--border)",
                      borderRadius: "0.75rem",
                      fontSize: "12px",
                      color: "var(--foreground)",
                    }}
                  />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={44}>
                    {chartData.map((entry) => (
                      <Cell key={entry.severity} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
            <div>
              <CardTitle>Executive Summary</CardTitle>
              <CardDescription>
                Key interaction themes and context-aware considerations
              </CardDescription>
            </div>
            <div className="flex items-center gap-2 no-print">
              <Button type="button" variant="outline" size="sm" onClick={handleCopy}>
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleDownload}
              >
                <Download className="h-3.5 w-3.5" />
                Export MD
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => window.print()}
              >
                <Printer className="h-3.5 w-3.5" />
                Print
              </Button>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <p className="text-sm leading-relaxed text-foreground">
              {analysis.overallSummary}
            </p>

            {analysis.caveats.length > 0 && (
              <div className="rounded-lg border border-border bg-muted/40 p-3.5">
                <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                  <Info className="h-3.5 w-3.5" />
                  Important Caveats
                </p>
                <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-muted-foreground">
                  {analysis.caveats.map((caveat, i) => (
                    <li key={i}>{caveat}</li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Pharmacist Checklist */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Stethoscope className="h-4 w-4 text-teal-600 dark:text-teal-400" />
            Questions to Ask Your Pharmacist or Doctor
          </CardTitle>
          <CardDescription>
            Bring this printable checklist to your next medication review or
            clinic visit.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {analysis.questionsForPharmacist.map((question, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 rounded-lg border border-border bg-muted/30 p-3 text-sm leading-snug text-foreground"
              >
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-100 text-[11px] font-bold text-teal-800 dark:bg-teal-950 dark:text-teal-300">
                  {idx + 1}
                </span>
                <span>{question}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* Source Grounding Strip */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Database className="h-4 w-4 text-muted-foreground" />
            Data Normalization & Source Coverage
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {analysis.meta.sources.map((src) => (
              <div
                key={src.name}
                className="flex items-center gap-2 rounded-lg border border-border bg-muted/30 px-3 py-1.5 text-xs"
              >
                <span className="font-semibold text-foreground">
                  {src.normalizedName || src.name}
                </span>
                {src.activeIngredients &&
                  src.activeIngredients.length > 0 &&
                  src.activeIngredients.join(", ").toLowerCase() !==
                    (src.normalizedName || src.name).toLowerCase() && (
                    <span className="text-muted-foreground">
                      ({src.activeIngredients.join(", ")})
                    </span>
                  )}
                {src.rxcui ? (
                  <Badge variant="none">RxCUI {src.rxcui}</Badge>
                ) : src.source === "unmapped_supplement" ? (
                  <Badge variant="secondary">Supplement</Badge>
                ) : (
                  <Badge variant="minor">Unmapped</Badge>
                )}
                {src.hasFdaLabel && (
                  <Badge variant="additive">OpenFDA Label</Badge>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
