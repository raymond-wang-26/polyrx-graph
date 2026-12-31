import { Suspense } from "react";
import { PolyRxWorkspace } from "@/components/PolyRxWorkspace";

export default function HomePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <PolyRxWorkspace />
    </Suspense>
  );
}
