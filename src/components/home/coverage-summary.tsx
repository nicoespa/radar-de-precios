import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { CoverageSummary as Coverage } from "@/data/types";
import { DemoBadge } from "@/components/ui/badges";
import { Button } from "@/components/ui/button";
import { formatCompact, formatDate, formatInteger, formatPeriod } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Cobertura del dataset.
 *
 * Las métricas van marcadas como demostrativas de forma explícita y una sola
 * vez, arriba de todas. Repetir el aviso en cada cifra lo vuelve ruido; no
 * ponerlo en ningún lado lo vuelve una afirmación falsa.
 */
export function CoverageSummary({
  coverage,
  className,
  compact = false,
}: {
  coverage: Coverage;
  className?: string;
  compact?: boolean;
}) {
  const metrics = [
    {
      label: "Precios procesados",
      value: formatCompact(coverage.observationsCount),
      note: `en ${formatPeriod(coverage.period)}`,
      exact: formatInteger(coverage.observationsCount),
    },
    {
      label: "Productos comparables",
      value: formatInteger(coverage.productsCount),
      note: "en todas las jurisdicciones",
    },
    {
      label: "Sucursales relevadas",
      value: formatInteger(coverage.storesCount),
      note: "con al menos una observación válida",
    },
    {
      label: "Jurisdicciones",
      value: formatInteger(coverage.provincesCount),
      note: `y ${coverage.categoriesCount} categorías`,
    },
    {
      label: "Meses de serie",
      value: formatInteger(coverage.periodsCount),
      note: `desde ${formatPeriod(coverage.firstPeriod)}`,
    },
  ];

  return (
    <div className={className}>
      {coverage.isDemoData ? (
        <div className="mb-8 flex flex-wrap items-center gap-x-3 gap-y-2">
          <DemoBadge />
          <p className="text-tinta-media text-sm">
            Estas cifras son simuladas y se reemplazan al conectar la fuente real.
          </p>
        </div>
      ) : null}

      <dl
        className={cn(
          "border-linea grid gap-x-8 gap-y-8 border-t pt-8",
          compact ? "sm:grid-cols-3" : "sm:grid-cols-3 lg:grid-cols-5",
        )}
      >
        {metrics.map((metric) => (
          <div key={metric.label}>
            <dd className="cifra font-editorial text-tinta text-[2rem] leading-none font-semibold tracking-[-0.02em]">
              {metric.value}
            </dd>
            <dt className="text-tinta mt-2.5 text-sm font-medium">{metric.label}</dt>
            <p className="text-tinta-suave mt-0.5 text-xs leading-snug">{metric.note}</p>
          </div>
        ))}
      </dl>

      <div className="border-linea mt-8 flex flex-wrap items-center justify-between gap-4 border-t pt-6">
        <p className="text-tinta-suave tabular text-sm">
          Última actualización: {formatDate(coverage.updatedAt)}
        </p>
        <Button asChild variant="secondary" size="sm">
          <Link href="/datos">
            Conocer la cobertura
            <ArrowRight aria-hidden className="size-4" strokeWidth={2} />
          </Link>
        </Button>
      </div>
    </div>
  );
}
