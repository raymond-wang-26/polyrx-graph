import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Info,
  Network,
  Pill,
} from "lucide-react";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { Header } from "@/components/Header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getDrugBySlug } from "@/lib/drugs";
import { getGuideBySlug, SAFETY_GUIDES } from "@/lib/guides";

export function generateStaticParams() {
  return SAFETY_GUIDES.map((guide) => ({ slug: guide.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = getGuideBySlug(slug);
  if (!guide) return { title: "Guide Not Found — PolyRx Graph" };
  return {
    title: `${guide.title} — PolyRx Graph`,
    description: guide.summary,
  };
}

export default async function GuideDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = getGuideBySlug(slug);
  if (!guide) notFound();

  const relatedDrugs = guide.relatedDrugSlugs
    .map((s) => getDrugBySlug(s))
    .filter((d): d is NonNullable<typeof d> => Boolean(d));

  const explorerHref = guide.explorerDemo
    ? `/?add=${encodeURIComponent(guide.explorerDemo.items.join(","))}${
        guide.explorerDemo.context?.length
          ? `&context=${encodeURIComponent(guide.explorerDemo.context.join(","))}`
          : ""
      }`
    : "/";

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <DisclaimerBanner />

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
        <Link
          href="/guides"
          className="inline-flex items-center gap-1.5 self-start text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Guides
        </Link>

        <article className="flex flex-col gap-6">
          <header className="flex flex-col gap-3 border-b border-border pb-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{guide.category}</Badge>
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="h-3.5 w-3.5" />
                {guide.readingTime}
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
              {guide.title}
            </h1>
            <p className="max-w-3xl text-base leading-relaxed text-muted-foreground">
              {guide.summary}
            </p>
          </header>

          {/* Key Takeaways */}
          <Card className="border-teal-200/80 bg-teal-50/50 dark:border-teal-500/30 dark:bg-teal-950/25">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm uppercase tracking-wider text-teal-900 dark:text-teal-200">
                Key Takeaways
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-teal-950 dark:text-teal-100">
                {guide.keyTakeaways.map((point, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {/* Sections */}
          <div className="flex flex-col gap-7">
            {guide.sections.map((section) => (
              <section key={section.id} id={section.id} className="flex flex-col gap-3">
                <h2 className="text-xl font-bold tracking-tight text-foreground">
                  {section.heading}
                </h2>
                {section.paragraphs.map((p, idx) => (
                  <p
                    key={idx}
                    className="text-sm leading-7 text-foreground/90 sm:text-base"
                  >
                    {p}
                  </p>
                ))}
                {section.bullets && (
                  <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-foreground/90 sm:text-base">
                    {section.bullets.map((b, idx) => (
                      <li key={idx}>{b}</li>
                    ))}
                  </ul>
                )}
                {section.callout && (
                  <div className="mt-1 flex items-start gap-2.5 rounded-xl border border-blue-200/80 bg-blue-50/70 p-4 text-xs text-blue-950 dark:border-blue-500/30 dark:bg-blue-950/30 dark:text-blue-200 sm:text-sm">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                    <div>
                      <p className="font-semibold">{section.callout.title}</p>
                      <p className="mt-0.5 leading-relaxed">
                        {section.callout.body}
                      </p>
                    </div>
                  </div>
                )}
              </section>
            ))}
          </div>

          {/* CTA & Related drugs */}
          <div className="grid grid-cols-1 gap-4 border-t border-border pt-6 md:grid-cols-2">
            {relatedDrugs.length > 0 && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-1.5 text-sm">
                    <Pill className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                    Related Drug Profiles
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                  {relatedDrugs.map((drug) => (
                    <Link
                      key={drug.slug}
                      href={`/drugs/${drug.slug}`}
                      className="rounded-lg border border-border bg-muted/50 px-3 py-1.5 text-xs font-medium text-foreground hover:border-teal-500 hover:bg-teal-50/70 dark:hover:bg-teal-950/40"
                    >
                      {drug.name}
                    </Link>
                  ))}
                </CardContent>
              </Card>
            )}

            {guide.explorerDemo && (
              <Card className="flex flex-col justify-between">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-1.5 text-sm">
                    <Network className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                    Try This in Interaction Explorer
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Button asChild size="sm">
                    <Link href={explorerHref}>{guide.explorerDemo.label}</Link>
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </article>
      </main>
    </div>
  );
}
