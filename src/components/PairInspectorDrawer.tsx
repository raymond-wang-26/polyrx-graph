"use client";

import {
  Activity,
  BookOpen,
  FileText,
  FlaskConical,
  Stethoscope,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { AnalysisNode, InteractionPair } from "@/lib/schemas";
import { EVIDENCE_LABELS, NODE_TYPE_LABELS, SEVERITY_META } from "@/lib/severity";

interface PairInspectorDrawerProps {
  edge: InteractionPair | null;
  nodes: AnalysisNode[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PairInspectorDrawer({
  edge,
  nodes,
  open,
  onOpenChange,
}: PairInspectorDrawerProps) {
  const sourceNode = edge
    ? nodes.find((n) => n.id === edge.source)
    : undefined;
  const targetNode = edge
    ? nodes.find((n) => n.id === edge.target)
    : undefined;

  const meta = edge ? SEVERITY_META[edge.severity] : null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="sm:max-w-lg">
        {edge && meta && (
          <>
            <SheetHeader>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={meta.badgeVariant}>{meta.label}</Badge>
                <Badge variant="outline">
                  <BookOpen className="h-3 w-3" />
                  {EVIDENCE_LABELS[edge.evidenceBasis]}
                </Badge>
              </div>
              <SheetTitle className="pt-1 text-xl">
                {sourceNode?.label ?? edge.source} +{" "}
                {targetNode?.label ?? edge.target}
              </SheetTitle>
              <SheetDescription>
                Grounded pair inspection with mechanism, clinical effects, and
                pharmacist discussion guidance.
              </SheetDescription>
            </SheetHeader>

            <Separator />

            {/* Node quick cards */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[sourceNode, targetNode].map((node, i) =>
                node ? (
                  <div
                    key={`${node.id}-${i}`}
                    className="rounded-lg border border-border bg-muted/40 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-foreground">
                        {node.label}
                      </span>
                      <Badge variant="secondary" className="text-[10px]">
                        {NODE_TYPE_LABELS[node.type]}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {node.drugClass}
                    </p>
                    {node.rxcui && (
                      <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                        RxCUI: {node.rxcui}
                      </p>
                    )}
                    {node.keyPathways.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {node.keyPathways.slice(0, 3).map((pathway) => (
                          <span
                            key={pathway}
                            className="rounded bg-card px-1.5 py-0.5 text-[10px] text-muted-foreground border border-border/70"
                          >
                            {pathway}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ) : null
              )}
            </div>

            {/* Mechanism */}
            <div className="flex flex-col gap-1.5">
              <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <FlaskConical className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                Mechanism
              </h4>
              <p className="text-sm leading-relaxed text-foreground">
                {edge.mechanism}
              </p>
            </div>

            {/* Clinical Effect */}
            <div className="flex flex-col gap-1.5">
              <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Activity className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                Clinical Effect
              </h4>
              <p className="text-sm leading-relaxed text-foreground">
                {edge.clinicalEffect}
              </p>
            </div>

            {/* Practical Guidance */}
            <div className="rounded-xl border border-teal-200/80 bg-teal-50/70 p-4 dark:border-teal-500/30 dark:bg-teal-950/30">
              <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-teal-900 dark:text-teal-200">
                <Stethoscope className="h-3.5 w-3.5" />
                Practical Guidance (Ask Your Care Team)
              </h4>
              <p className="mt-1.5 text-sm leading-relaxed text-teal-950 dark:text-teal-100">
                {edge.practicalGuidance}
              </p>
            </div>

            {/* Source excerpt */}
            {edge.sourceExcerpt && (
              <div className="flex flex-col gap-1.5">
                <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <FileText className="h-3.5 w-3.5" />
                  Grounded Source Excerpt
                </h4>
                <blockquote className="rounded-lg border-l-4 border-slate-300 bg-muted/50 p-3 text-xs italic leading-relaxed text-muted-foreground dark:border-slate-600">
                  {edge.sourceExcerpt}
                </blockquote>
              </div>
            )}

            <p className="pt-2 text-[11px] leading-snug text-muted-foreground">
              Evidence basis:{" "}
              <strong className="text-foreground">
                {EVIDENCE_LABELS[edge.evidenceBasis]}
              </strong>
              . Educational summary only—confirm individual dosing and
              alternatives with a licensed pharmacist or physician.
            </p>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
