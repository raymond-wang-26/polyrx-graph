import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { DrugLibraryView } from "@/components/DrugLibraryView";
import { Header } from "@/components/Header";

export const metadata = {
  title: "Drug Library — PolyRx Graph",
  description:
    "Searchable reference library of common prescription drugs, OTC medications, and herbal supplements.",
};

export default function DrugsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <DisclaimerBanner />
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-6 sm:px-6 sm:py-8">
        <DrugLibraryView />
      </main>
    </div>
  );
}
