import { Suspense } from "react";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { Header } from "@/components/Header";
import { SideEffectCompareView } from "@/components/SideEffectCompareView";

export const metadata = {
  title: "Side-Effect Comparator — PolyRx",
  description:
    "Compare normalized OpenFDA FAERS adverse-event reporting profiles across 2–4 similar medications.",
};

export default function ComparePage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <DisclaimerBanner />
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-6 sm:px-6 sm:py-8">
        <Suspense fallback={<div className="h-64" />}>
          <SideEffectCompareView />
        </Suspense>
      </main>
    </div>
  );
}
