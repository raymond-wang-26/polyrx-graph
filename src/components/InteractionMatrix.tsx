"use client";

import { useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { AnalysisNode, InteractionPair } from "@/lib/schemas";
import { SEVERITY_META, SEVERITY_ORDER } from "@/lib/severity";
import { cn } from "@/lib/utils";

interface InteractionMatrixProps {
  nodes: AnalysisNode[];
  edges: InteractionPair[];
  onSelectEdge: (edge: InteractionPair) => void;
}

export function InteractionMatrix({
  nodes,
  edges,
  onSelectEdge,
}: InteractionMatrixProps) {
  const edgeMap = useMemo(() => {
    const map = new Map<string, InteractionPair>();
    for (const edge of edges) {
      map.set(`${edge.source}::${edge.target}`, edge);
      map.set(`${edge.target}::${edge.source}`, edge);
    }
    return map;
  }, [edges]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Pairwise Interaction Heatmap</CardTitle>
        <CardDescription>
          Click any colored cell to inspect the interaction mechanism, evidence
          basis, and OpenFDA label excerpt.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-separate border-spacing-1.5 text-sm">
            <thead>
              <tr>
                <th className="w-36 p-2 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Item
                </th>
                {nodes.map((col) => (
                  <th
                    key={col.id}
                    className="p-2 text-center text-xs font-semibold text-foreground"
                  >
                    <div className="mx-auto max-w-[110px] truncate" title={col.label}>
                      {col.label}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {nodes.map((row) => (
                <tr key={row.id}>
                  <td className="rounded-lg bg-muted/60 px-3 py-2.5 text-xs font-semibold text-foreground">
                    <div className="max-w-[130px] truncate" title={row.label}>
                      {row.label}
                    </div>
                  </td>
                  {nodes.map((col) => {
                    if (row.id === col.id) {
                      return (
                        <td
                          key={col.id}
                          className="rounded-lg border border-dashed border-border bg-muted/30 p-2 text-center text-[11px] text-muted-foreground"
                        >
                          —
                        </td>
                      );
                    }

                    const pair = edgeMap.get(`${row.id}::${col.id}`);
                    if (!pair) {
                      return (
                        <td
                          key={col.id}
                          className="rounded-lg border border-border/60 bg-card p-2 text-center text-[11px] text-muted-foreground"
                        >
                          None listed
                        </td>
                      );
                    }

                    const meta = SEVERITY_META[pair.severity];
                    return (
                      <td key={col.id} className="p-0">
                        <button
                          type="button"
                          onClick={() => onSelectEdge(pair)}
                          title={`${row.label} + ${col.label}: ${meta.label}`}
                          className={cn(
                            "flex h-12 w-full flex-col items-center justify-center rounded-lg border px-2 text-xs font-semibold transition-colors cursor-pointer",
                            meta.cellClass
                          )}
                        >
                          <span>{meta.shortLabel}</span>
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-border pt-3 text-xs text-muted-foreground">
          {SEVERITY_ORDER.map((sev) => (
            <span key={sev} className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-sm"
                style={{ backgroundColor: SEVERITY_META[sev].hex }}
              />
              {SEVERITY_META[sev].label}
            </span>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
