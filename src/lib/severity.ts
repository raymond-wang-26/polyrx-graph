import type { EvidenceBasis, NodeType, Severity } from "@/lib/schemas";

export interface SeverityMeta {
  label: string;
  shortLabel: string;
  hex: string;
  rank: number;
  badgeVariant: "major" | "moderate" | "additive" | "minor" | "none";
  cellClass: string;
  strokeWidth: number;
  dashed?: boolean;
}

export const SEVERITY_META: Record<Severity, SeverityMeta> = {
  major: {
    label: "Major Interaction",
    shortLabel: "Major",
    hex: "#ef4444",
    rank: 4,
    badgeVariant: "major",
    cellClass:
      "bg-red-100 text-red-900 border-red-300 hover:bg-red-200/80 dark:bg-red-950/70 dark:text-red-200 dark:border-red-500/40 dark:hover:bg-red-900/60",
    strokeWidth: 3.5,
  },
  moderate: {
    label: "Moderate Interaction",
    shortLabel: "Moderate",
    hex: "#f59e0b",
    rank: 3,
    badgeVariant: "moderate",
    cellClass:
      "bg-amber-100 text-amber-900 border-amber-300 hover:bg-amber-200/80 dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-500/40 dark:hover:bg-amber-900/60",
    strokeWidth: 2.75,
  },
  additive: {
    label: "Additive Risk",
    shortLabel: "Additive",
    hex: "#3b82f6",
    rank: 2,
    badgeVariant: "additive",
    cellClass:
      "bg-blue-100 text-blue-900 border-blue-300 hover:bg-blue-200/80 dark:bg-blue-950/70 dark:text-blue-200 dark:border-blue-500/40 dark:hover:bg-blue-900/60",
    strokeWidth: 2.25,
  },
  minor: {
    label: "Minor Interaction",
    shortLabel: "Minor",
    hex: "#94a3b8",
    rank: 1,
    badgeVariant: "minor",
    cellClass:
      "bg-slate-200/80 text-slate-800 border-slate-300 hover:bg-slate-300/70 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-600/60 dark:hover:bg-slate-700",
    strokeWidth: 1.75,
  },
  none_known: {
    label: "None Known",
    shortLabel: "None",
    hex: "#10b981",
    rank: 0,
    badgeVariant: "none",
    cellClass:
      "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-500/30 dark:hover:bg-emerald-900/40",
    strokeWidth: 1.5,
    dashed: true,
  },
};

export const SEVERITY_ORDER: Severity[] = [
  "major",
  "moderate",
  "additive",
  "minor",
  "none_known",
];

export const EVIDENCE_LABELS: Record<EvidenceBasis, string> = {
  fda_label: "FDA Label",
  pharmacologic_inference: "Pharmacologic Inference",
  supplement_note: "Supplement Note",
};

export const NODE_TYPE_LABELS: Record<NodeType, string> = {
  rx: "Rx",
  otc: "OTC",
  supplement: "Supplement",
};
