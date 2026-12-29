"use client";

import { useMemo } from "react";
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import { MousePointerClick } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { AnalysisNode, InteractionPair } from "@/lib/schemas";
import { NODE_TYPE_LABELS, SEVERITY_META, SEVERITY_ORDER } from "@/lib/severity";
import { cn } from "@/lib/utils";

type DrugFlowNodeData = {
  node: AnalysisNode;
  interactionCount: number;
  highestSeverityRank: number;
};

type DrugFlowNode = Node<DrugFlowNodeData, "drug">;

function DrugCardNode({ data }: NodeProps<DrugFlowNode>) {
  const { node, interactionCount, highestSeverityRank } = data;
  const ringClass =
    highestSeverityRank >= 4
      ? "border-red-400/90 dark:border-red-500/80"
      : highestSeverityRank === 3
        ? "border-amber-400/90 dark:border-amber-500/80"
        : highestSeverityRank === 2
          ? "border-blue-400/90 dark:border-blue-500/80"
          : "border-border";

  const typeBadgeClass =
    node.type === "rx"
      ? "bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300"
      : node.type === "otc"
        ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300"
        : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300";

  return (
    <div
      className={cn(
        "relative w-[184px] rounded-xl border-2 bg-card px-3.5 py-3 shadow-md transition-shadow hover:shadow-lg",
        ringClass
      )}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!h-2 !w-2 !border-0 !bg-teal-500/60"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        className="!h-2 !w-2 !border-0 !bg-teal-500/60"
      />
      <Handle
        type="target"
        id="left"
        position={Position.Left}
        className="!h-2 !w-2 !border-0 !bg-teal-500/60"
      />
      <Handle
        type="source"
        id="right"
        position={Position.Right}
        className="!h-2 !w-2 !border-0 !bg-teal-500/60"
      />

      <div className="mb-1.5 flex items-center justify-between gap-1.5">
        <span
          className={cn(
            "rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
            typeBadgeClass
          )}
        >
          {NODE_TYPE_LABELS[node.type]}
        </span>
        <span className="text-[11px] text-muted-foreground">
          {interactionCount} {interactionCount === 1 ? "link" : "links"}
        </span>
      </div>

      <p className="truncate text-sm font-bold text-foreground">{node.label}</p>
      <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
        {node.drugClass}
      </p>
    </div>
  );
}

const nodeTypes = {
  drug: DrugCardNode,
};

interface InteractionGraphProps {
  nodes: AnalysisNode[];
  edges: InteractionPair[];
  selectedEdge: InteractionPair | null;
  onSelectEdge: (edge: InteractionPair) => void;
}

export function InteractionGraph({
  nodes,
  edges,
  selectedEdge,
  onSelectEdge,
}: InteractionGraphProps) {
  const { flowNodes, flowEdges } = useMemo(() => {
    const count = Math.max(nodes.length, 1);
    const radiusX = count <= 3 ? 210 : count <= 5 ? 260 : 320;
    const radiusY = count <= 3 ? 135 : count <= 5 ? 175 : 220;
    const centerX = 360;
    const centerY = 230;

    const counts = new Map<string, number>();
    const maxRank = new Map<string, number>();
    for (const edge of edges) {
      if (edge.severity === "none_known") continue;
      counts.set(edge.source, (counts.get(edge.source) ?? 0) + 1);
      counts.set(edge.target, (counts.get(edge.target) ?? 0) + 1);
      const rank = SEVERITY_META[edge.severity].rank;
      maxRank.set(edge.source, Math.max(maxRank.get(edge.source) ?? 0, rank));
      maxRank.set(edge.target, Math.max(maxRank.get(edge.target) ?? 0, rank));
    }

    const builtNodes: DrugFlowNode[] = nodes.map((node, index) => {
      const angle = (2 * Math.PI * index) / count - Math.PI / 2;
      return {
        id: node.id,
        type: "drug",
        position: {
          x: centerX + Math.cos(angle) * radiusX - 92,
          y: centerY + Math.sin(angle) * radiusY - 40,
        },
        data: {
          node,
          interactionCount: counts.get(node.id) ?? 0,
          highestSeverityRank: maxRank.get(node.id) ?? 0,
        },
      };
    });

    const nodeLookup = new Map(nodes.map((n) => [n.id, n]));

    const builtEdges: Edge[] = edges
      .filter((e) => nodeLookup.has(e.source) && nodeLookup.has(e.target))
      .map((edge, idx) => {
        const meta = SEVERITY_META[edge.severity];
        const isSelected =
          selectedEdge &&
          ((selectedEdge.source === edge.source &&
            selectedEdge.target === edge.target) ||
            (selectedEdge.source === edge.target &&
              selectedEdge.target === edge.source));

        return {
          id: `e-${edge.source}-${edge.target}-${idx}`,
          source: edge.source,
          target: edge.target,
          type: "default",
          animated: edge.severity === "major",
          interactionWidth: 26,
          label: meta.shortLabel,
          labelStyle: {
            fill: meta.hex,
            fontWeight: 700,
            fontSize: 11,
          },
          labelBgStyle: {
            fill: "var(--card)",
            stroke: isSelected ? meta.hex : "var(--border)",
            strokeWidth: isSelected ? 1.75 : 1,
          },
          labelBgPadding: [6, 3] as [number, number],
          labelBgBorderRadius: 6,
          style: {
            stroke: meta.hex,
            strokeWidth: isSelected ? meta.strokeWidth + 2 : meta.strokeWidth,
            strokeDasharray: meta.dashed ? "6 4" : undefined,
            opacity: selectedEdge && !isSelected ? 0.35 : 0.95,
            cursor: "pointer",
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            width: 14,
            height: 14,
            color: meta.hex,
          },
          data: { pair: edge },
        };
      });

    return { flowNodes: builtNodes, flowEdges: builtEdges };
  }, [nodes, edges, selectedEdge]);

  const sortedPairs = useMemo(
    () =>
      [...edges].sort(
        (a, b) =>
          SEVERITY_META[b.severity].rank - SEVERITY_META[a.severity].rank
      ),
    [edges]
  );

  const labelById = useMemo(
    () => new Map(nodes.map((n) => [n.id, n.label])),
    [nodes]
  );

  return (
    <div className="flex flex-col gap-3">
      {/* Legend & Hint */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          {SEVERITY_ORDER.map((sev) => (
            <span key={sev} className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: SEVERITY_META[sev].hex }}
              />
              {SEVERITY_META[sev].shortLabel}
            </span>
          ))}
        </div>
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <MousePointerClick className="h-3.5 w-3.5" />
          Click any edge or pair pill to inspect mechanism
        </span>
      </div>

      {/* Canvas */}
      <div className="h-[460px] w-full overflow-hidden rounded-xl border border-border bg-card shadow-sm sm:h-[520px]">
        <ReactFlow
          nodes={flowNodes}
          edges={flowEdges}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.24 }}
          minZoom={0.4}
          maxZoom={1.8}
          proOptions={{ hideAttribution: true }}
          onEdgeClick={(_, edge) => {
            const pair = (edge.data as { pair?: InteractionPair } | undefined)
              ?.pair;
            if (pair) onSelectEdge(pair);
          }}
        >
          <Background
            variant={BackgroundVariant.Dots}
            gap={20}
            size={1.2}
            color="var(--border)"
          />
          <Controls showInteractive={false} />
          <MiniMap
            className="hidden md:block"
            nodeColor={(n) => {
              const rank =
                (n.data as DrugFlowNodeData | undefined)?.highestSeverityRank ??
                0;
              if (rank >= 4) return "#ef4444";
              if (rank === 3) return "#f59e0b";
              if (rank === 2) return "#3b82f6";
              return "#0f766e";
            }}
            maskColor="rgba(15, 23, 42, 0.12)"
          />
        </ReactFlow>
      </div>

      {/* Accessible quick-select pair pills */}
      {sortedPairs.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-1">
          {sortedPairs.map((pair, idx) => {
            const meta = SEVERITY_META[pair.severity];
            const isSelected =
              selectedEdge &&
              ((selectedEdge.source === pair.source &&
                selectedEdge.target === pair.target) ||
                (selectedEdge.source === pair.target &&
                  selectedEdge.target === pair.source));
            return (
              <button
                key={`${pair.source}-${pair.target}-${idx}`}
                type="button"
                onClick={() => onSelectEdge(pair)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all cursor-pointer",
                  isSelected
                    ? "border-teal-600 bg-teal-50 text-teal-950 shadow-xs dark:border-teal-400 dark:bg-teal-950/60 dark:text-teal-100"
                    : "border-border bg-card text-foreground hover:bg-muted"
                )}
              >
                <span>
                  {labelById.get(pair.source) ?? pair.source} +{" "}
                  {labelById.get(pair.target) ?? pair.target}
                </span>
                <Badge variant={meta.badgeVariant}>{meta.shortLabel}</Badge>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
