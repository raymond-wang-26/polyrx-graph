import { ShieldAlert } from "lucide-react";

export function DisclaimerBanner() {
  return (
    <div
      role="note"
      className="border-b border-amber-200/70 bg-amber-50/70 px-4 py-2 text-xs text-amber-950 dark:border-amber-500/20 dark:bg-amber-950/30 dark:text-amber-200/90"
    >
      <div className="mx-auto flex max-w-7xl items-center gap-2 sm:px-2">
        <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
        <p className="leading-snug">
          <strong className="font-semibold">Educational POC only:</strong> Built
          on public RxNorm/OpenFDA labels and AI synthesis. Not medical advice or
          guaranteed interaction completeness—always verify changes with a
          licensed pharmacist or physician.
        </p>
      </div>
    </div>
  );
}
