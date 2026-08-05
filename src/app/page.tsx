import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { CategoryRecord, HistoricalSeries, MetricId, ProvinceRecord, TimeWindow } from "@/data/types";
import { getPriceDataRepository } from "@/lib/repository";
import { SITE } from "@/data/metadata";
import { formatMonthName, formatPeriod } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/ui/section";
import { GlossaryProvider } from "@/components/ui/glossary";
import { LatestReportHero } from "@/components/home/latest-report-hero";
import { MonthlyHighlights } from "@/components/home/monthly-highlights";
import { HomeRankingSection } from "@/components/home/home-ranking-section";
import { YourProvinceSection } from "@/components/home/your-province-section";
import { HomeMapSection } from "@/components/home/home-map-section";
import { HomeComparisonSection } from "@/components/home/home-comparison-section";
import { HomeSeriesSection } from "@/components/home/home-series-section";
import { MetricExplanation } from "@/components/home/metric-explanation";
import { CoverageSummary } from "@/components/home/coverage-summary";
import { ReportCard } from "@/components/reports/report-card";

export async function generateMetadata(): Promise<Metadata> {
  const repository = getPriceDataRepository();
  const summary = await repository.getLatestSummary();
  const description = `${summary.highlights[0].headline} Índice de dispersión de precios de supermercados por categoría y jurisdicción, ${formatPeriod(summary.period)}.`;

  return {
    title: `¿Dónde vale la pena comparar precios? — ${SITE.name}`,
    description,
    openGraph: { title: `${SITE.name} — ${formatPeriod(summary.period)}`, description },
    twitter: { title: `${SITE.name} — ${formatPeriod(summary.period)}`, description },
    alternates: { canonical: "/" },
  };
}

export default async function HomePage() {
  const repository = getPriceDataRepository();

  const [summary, catalog, coverage, reports, glossary] = await Promise.all([
    repository.getLatestSummary(),
    repository.getCatalog(),
    repository.getCoverage(),
    repository.getReports(),
    repository.getGlossary(),
  ]);

  const period = summary.period;
  const mes = formatMonthName(period);

  // Todo lo que el lector puede alternar sin esperar se calcula acá, de una vez.
  const windows: TimeWindow[] = ["mes", "6m", "12m"];
  const rankingEntries = await Promise.all(
    windows.map(
      async (window) =>
        [window, await repository.getCategoryRanking({ period, window })] as const,
    ),
  );
  const rankingByWindow = Object.fromEntries(rankingEntries) as Record<
    TimeWindow,
    CategoryRecord[]
  >;

  const metricIds: MetricId[] = catalog.metrics.map((m) => m.id);
  const provinceEntries = await Promise.all(
    metricIds.map(
      async (metric) =>
        [metric, await repository.getProvinceData({ period, metric })] as const,
    ),
  );
  const provincesByMetric = Object.fromEntries(provinceEntries) as Record<
    MetricId,
    ProvinceRecord[]
  >;

  const [nationalSeries, seriesEntries, comparisonRows] = await Promise.all([
    repository.getHistoricalSeries({ period, window: "12m" }),
    Promise.all(
      catalog.categories.map(
        async (category) =>
          [
            category.id,
            await repository.getHistoricalSeries({
              period,
              window: "12m",
              categoryId: category.id,
            }),
          ] as const,
      ),
    ),
    repository.getProvinceComparison(
      catalog.provinces.map((p) => p.id),
      { period },
    ),
  ]);
  const seriesByCategory = Object.fromEntries(seriesEntries) as Record<string, HistoricalSeries>;

  return (
    <GlossaryProvider terms={glossary}>
      <LatestReportHero summary={summary} />

      <Section
        id="resumen"
        eyebrow={`Informe de ${mes}`}
        title={`Lo más importante de ${mes}`}
        lead="Tres conclusiones del último período, con la cifra que las respalda y qué significa cada una."
        width="ancho"
      >
        <MonthlyHighlights highlights={summary.highlights} />
      </Section>

      <Section
        id="tu-provincia"
        eyebrow="Tu provincia"
        title="¿Y en tu provincia?"
        lead="Elegila una vez y este bloque queda armado para vos: cómo está, en qué categorías conviene comparar ahí y cómo viene su serie. La elección se guarda sólo en este dispositivo."
        width="ancho"
      >
        <YourProvinceSection
          provinces={catalog.provinces}
          rows={comparisonRows}
          period={period}
        />
      </Section>

      <Section
        id="ranking"
        eyebrow="Ranking por categoría"
        title="¿En qué categorías conviene comparar?"
        lead="El orden sale de la dispersión de precios de cada categoría. Los niveles se calculan con los percentiles de la serie histórica, no con umbrales fijos."
        width="ancho"
      >
        <HomeRankingSection byWindow={rankingByWindow} />
      </Section>

      <Section
        id="mapa"
        eyebrow="Mapa por jurisdicción"
        title="¿Qué pasa en cada región?"
        lead="Tocá una jurisdicción para ver su valor, cuánto se aparta del promedio nacional y con cuántos datos se calculó."
        width="ancho"
      >
        <HomeMapSection byMetric={provincesByMetric} metrics={metricIds} />
      </Section>

      <Section
        id="comparador"
        eyebrow="Comparador regional"
        title="Compará hasta tres jurisdicciones"
        lead="Mismo período, mismas categorías, lado a lado."
        width="ancho"
      >
        <HomeComparisonSection
          provinces={catalog.provinces}
          allRows={comparisonRows}
          initialIds={["02", "14", "58"]}
        />
      </Section>

      <Section
        id="evolucion"
        eyebrow="Serie histórica"
        title="Cómo evolucionó la dispersión"
        lead="Los últimos doce meses del promedio nacional. Sumá una categoría para ver si se movió distinto que el conjunto."
        width="ancho"
      >
        <HomeSeriesSection
          categories={catalog.categories}
          seriesByCategory={seriesByCategory}
          nationalSeries={nationalSeries}
        />
      </Section>

      <Section
        id="interpretacion"
        eyebrow="Cómo se lee"
        title="¿Cómo se interpreta?"
        lead="El índice dice cuánto varían los precios entre comercios. No dice cuánto vas a ahorrar."
        width="ancho"
      >
        <MetricExplanation />
      </Section>

      <Section
        id="datos"
        eyebrow="Los datos"
        title="Millones de precios, convertidos en información útil"
        lead={
          <>
            El análisis se construye a partir de la información que los supermercados publican en{" "}
            SEPA para todo el país. Cada valor que ves acá resume miles de observaciones de precio
            de productos comparables entre sí.
          </>
        }
        width="ancho"
      >
        <CoverageSummary coverage={coverage} />
      </Section>

      <Section
        id="informes"
        eyebrow="Archivo"
        title="Informes anteriores"
        aside={
          <Button asChild variant="secondary" size="sm">
            <Link href="/informes">
              Ver todos los informes
              <ArrowRight aria-hidden className="size-4" strokeWidth={2} />
            </Link>
          </Button>
        }
        width="ancho"
      >
        <div>
          {reports.slice(0, 4).map((report, index) => (
            <ReportCard key={report.slug} report={report} featured={index === 0} />
          ))}
        </div>
      </Section>
    </GlossaryProvider>
  );
}
