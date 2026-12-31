import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { Header } from "@/components/Header";
import { SafetyAlertsView } from "@/components/SafetyAlertsView";

export const metadata = {
  title: "Safety Alerts & Recalls — PolyRx Graph",
  description:
    "Live FDA MedWatch safety communications and OpenFDA drug recall notices.",
};

export default function AlertsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <DisclaimerBanner />
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-6 sm:px-6 sm:py-8">
        <SafetyAlertsView />
      </main>
    </div>
  );
}
