import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Download } from "lucide-react";
import { getPriceDataRepository } from "@/lib/repository";
import { SITE } from "@/data/metadata";
import { Container, Section } from "@/components/ui/section";
import { Button } from "@/components/ui/button";
import { DemoBadge } from "@/components/ui/badges";
import { CategoryRanking } from "@/components/viz/category-ranking";
import { formatDate, formatPeriod, formatPeriodCapitalized } from "@/lib/format";

export async function generateStaticParams() {
  const reports = await getPriceDataRepository().getReports();
  return reports.map((report) => ({ slug: report.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const report = await getPriceDataRepository().getReport(slug);
  if (!report) return { title: "Informe no encontrado" };

  return {
    title: report.title,
    description: report.finding,
    openGraph: {
      type: "article",
      title: report.title,
      description: report.finding,
      publishedTime: report.publishedAt,
    },
    twitter: { title: report.title, description: report.finding },
    alternates: { canonical: `/informes/${report.slug}` },
  };
}

export default async function InformePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const repository = getPriceDataRepository();
  const report = await repository.getReport(slug);
  if (!report) notFound();

  const [ranking, reports] = await Promise.all([
    repository.getCategoryRanking({ period: report.period, window: "mes" }),
    repository.getReports(),
  ]);

  const index = reports.findIndex((r) => r.slug === report.slug);
  const newer = index > 0 ? reports[index - 1] : null;
  const older = index < reports.length - 1 ? reports[index + 1] : null;

  /**
   * Datos estructurados del informe. Un informe mensual con un hallazgo
   * concreto es exactamente lo que un buscador puede mostrar como resultado
   * enriquecido; sin esto, aparece como una página más.
   */
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Report",
    headline: report.title,
    abstract: report.finding,
    datePublished: report.publishedAt,
    inLanguage: "es-AR",
    isAccessibleForFree: true,
    author: { "@type": "Organization", name: SITE.centerName, url: SITE.universityUrl },
    publisher: { "@type": "Organization", name: SITE.centerName },
    temporalCoverage: report.period,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Container width="texto">
        <div className="pt-10 pb-4 sm:pt-14">
          <Link
            href="/informes"
            className="text-tinta-media hover:text-azul inline-flex items-center gap-1.5 text-sm"
          >
            <ArrowLeft aria-hidden className="size-4" strokeWidth={2} />
            Todos los informes
          </Link>

          <div className="mt-8 mb-4 flex flex-wrap items-center gap-3">
            <p className="versalita text-tinta-suave text-sm">
              {formatPeriodCapitalized(report.period)}
            </p>
            {report.isDemoData ? <DemoBadge compact /> : null}
          </div>

          <h1 className="font-editorial text-tinta text-[2.125rem] leading-[1.08] font-semibold tracking-[-0.02em] text-balance sm:text-[2.75rem]">
            {report.title}
          </h1>

          <p className="text-tinta mt-6 border-azul border-l-2 py-1 pl-5 text-[1.1875rem] leading-relaxed text-pretty">
            {report.finding}
          </p>

          <p className="text-tinta-media mt-6 text-[1.0625rem] leading-[1.7] text-pretty">
            {report.summary}
          </p>

          <p className="text-tinta-suave tabular border-linea mt-8 border-t pt-4 text-sm">
            Publicado el {formatDate(report.publishedAt)} · {SITE.centerName}
          </p>
        </div>

        <section className="border-linea border-t py-9">
          <h2 className="font-editorial text-tinta text-[1.375rem] leading-snug font-semibold">
            Puntos destacados
          </h2>
          <ul className="divide-linea border-linea mt-5 divide-y border-t">
            {report.keyPoints.map((point) => (
              <li key={point} className="text-tinta-media py-3.5 leading-relaxed text-pretty">
                {point}
              </li>
            ))}
          </ul>
        </section>
      </Container>

      <Section
        eyebrow="Datos del período"
        title={`El ranking de ${formatPeriod(report.period)}`}
        lead="El mismo cálculo que muestra el explorador, congelado en el período de este informe."
        width="normal"
      >
        <CategoryRanking
          categories={ranking}
          window="mes"
          linkPrefix={`/explorar?periodo=${report.period}`}
        />

        <div className="border-linea mt-10 flex flex-wrap items-center gap-3 border-t pt-8">
          <Button asChild size="md">
            <Link href={`/explorar?periodo=${report.period}`}>
              Explorar este período
              <ArrowRight aria-hidden className="size-4" strokeWidth={2} />
            </Link>
          </Button>
          <Button asChild variant="secondary" size="md">
            <Link href="/datos#descargas">
              <Download aria-hidden className="size-4" strokeWidth={2} />
              Descargar los datos
            </Link>
          </Button>
        </div>
      </Section>

      <Container width="normal">
        <nav
          aria-label="Otros informes"
          className="border-linea grid gap-6 border-t py-10 sm:grid-cols-2"
        >
          {older ? (
            <Link href={`/informes/${older.slug}`} className="group">
              <p className="text-tinta-suave text-xs">Informe anterior</p>
              <p className="font-editorial text-tinta group-hover:text-azul mt-1.5 text-lg leading-snug font-semibold transition-colors text-balance">
                {older.title}
              </p>
              <p className="text-tinta-suave mt-1 text-sm">
                {formatPeriodCapitalized(older.period)}
              </p>
            </Link>
          ) : (
            <span />
          )}
          {newer ? (
            <Link href={`/informes/${newer.slug}`} className="group sm:text-right">
              <p className="text-tinta-suave text-xs">Informe siguiente</p>
              <p className="font-editorial text-tinta group-hover:text-azul mt-1.5 text-lg leading-snug font-semibold transition-colors text-balance">
                {newer.title}
              </p>
              <p className="text-tinta-suave mt-1 text-sm">
                {formatPeriodCapitalized(newer.period)}
              </p>
            </Link>
          ) : null}
        </nav>
      </Container>
    </>
  );
}
