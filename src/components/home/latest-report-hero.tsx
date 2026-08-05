import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { LatestSummary } from "@/data/types";
import { Container } from "@/components/ui/section";
import { CategoryStrip } from "@/components/viz/category-ranking";
import { DemoBadge } from "@/components/ui/badges";
import { Button } from "@/components/ui/button";
import { formatDate, formatPeriod, formatPercent } from "@/lib/format";

/**
 * Primer viewport.
 *
 * Tiene que responder cinco cosas antes de que alguien haga scroll: qué es
 * esto, qué mide, cuál fue el hallazgo del mes, de cuándo son los datos y
 * hacia dónde seguir. La franja de categorías de la derecha no es un adorno:
 * es el dato central del mes ya dibujado, y muestra de entrada que la
 * diferencia entre categorías es real pero acotada.
 */
export function LatestReportHero({ summary }: { summary: LatestSummary }) {
  return (
    <section className="pt-12 pb-14 sm:pt-16 sm:pb-20">
      <Container width="ancho">
        <div className="grid items-start gap-x-14 gap-y-12 lg:grid-cols-[1.25fr_1fr]">
          <div>
            <div className="mb-6 flex flex-wrap items-center gap-3">
              <p className="versalita text-tinta-suave text-sm">
                Índice de Competencia de Precios
              </p>
              {summary.isDemoData ? <DemoBadge compact /> : null}
            </div>

            <h1 className="font-editorial text-tinta text-[2.5rem] leading-[1.05] font-semibold tracking-[-0.025em] text-balance sm:text-[3.5rem] lg:text-[4rem]">
              ¿Dónde vale la pena comparar precios?
            </h1>

            <p className="text-tinta-media mt-6 max-w-xl text-[1.125rem] leading-relaxed text-pretty sm:text-[1.25rem]">
              Analizamos precios de supermercados de todo el país para mostrarte en qué categorías
              y regiones existen mayores diferencias.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Button asChild size="lg">
                <Link href="#resumen">
                  Ver resultados
                  <ArrowRight aria-hidden className="size-4" strokeWidth={2} />
                </Link>
              </Button>
              <Button asChild variant="secondary" size="lg">
                <Link href="/metodologia">¿Cómo se calcula?</Link>
              </Button>
            </div>

            <p className="text-tinta-suave tabular mt-7 text-sm">
              Última actualización: {formatPeriod(summary.period)} · datos al{" "}
              {formatDate(summary.updatedAt)}
            </p>
          </div>

          <figure className="border-linea border-t pt-7">
            <figcaption className="mb-5">
              <p className="text-tinta text-[0.9375rem] font-medium">
                Dispersión de precios por categoría
              </p>
              <p className="text-tinta-suave mt-1 text-sm leading-relaxed text-pretty">
                En {formatPeriod(summary.period)}, {summary.topCategory.categoryName} presentó
                diferencias de {formatPercent(summary.topCategory.value)} entre comercios y{" "}
                {summary.bottomCategory.categoryName}, de{" "}
                {formatPercent(summary.bottomCategory.value)}.
              </p>
            </figcaption>
            <CategoryStrip categories={summary.categories} />
          </figure>
        </div>
      </Container>
    </section>
  );
}
