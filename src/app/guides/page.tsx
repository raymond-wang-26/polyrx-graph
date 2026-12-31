import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { GuidesIndexView } from "@/components/GuidesIndexView";
import { Header } from "@/components/Header";

export const metadata = {
  title: "Safety Guides & Wiki — PolyRx Graph",
  description:
    "Plain-English medication safety guides covering CYP450, supplement risks, OTC double-dosing, and FDA labels.",
};

export default function GuidesPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <DisclaimerBanner />
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-6 sm:px-6 sm:py-8">
        <GuidesIndexView />
      </main>
    </div>
  );
}
