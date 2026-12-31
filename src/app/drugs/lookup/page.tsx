import { Suspense } from "react";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { DrugLookupView } from "@/components/DrugLookupView";
import { Header } from "@/components/Header";

export const metadata = {
  title: "Live Drug Lookup — PolyRx Graph",
  description:
    "Live NIH RxNorm, MedlinePlus, DailyMed, and OpenFDA drug profile lookup.",
};

export default function DrugLookupPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <DisclaimerBanner />
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-6 sm:px-6 sm:py-8">
        <Suspense fallback={<div className="h-64" />}>
          <DrugLookupView />
        </Suspense>
      </main>
    </div>
  );
}
