import { notFound } from "next/navigation";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { DrugProfileView } from "@/components/DrugProfileView";
import { Header } from "@/components/Header";
import { DRUG_CATALOG, getDrugBySlug } from "@/lib/drugs";

export function generateStaticParams() {
  return DRUG_CATALOG.map((drug) => ({ slug: drug.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const drug = getDrugBySlug(slug);
  if (!drug) return { title: "Drug Not Found — PolyRx Graph" };
  return {
    title: `${drug.name} — Drug Library — PolyRx Graph`,
    description: drug.summary,
  };
}

export default async function DrugDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const drug = getDrugBySlug(slug);
  if (!drug) notFound();

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <DisclaimerBanner />
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-6 sm:px-6 sm:py-8">
        <DrugProfileView drug={drug} />
      </main>
    </div>
  );
}
