import type { MetricDefinition } from "@/data/types";
import type { ColorScale } from "@/lib/viz/scales";
import { LEGEND_COPY } from "@/lib/viz/scales";
import { formatDecimal, formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Leyenda del mapa.
 *
 * Publica los cortes vigentes —que se recalculan con los datos— y explica en
 * una oración qué quiere decir un tono más intenso. Sin esa oración, una
 * escala de color es un adorno: cualquiera ve que hay tonos distintos, pocos
 * saben en qué dirección leerlos.
 */
export function MapLegend({
  scale,
  metric,
  hasMissing = false,
  className,
}: {
  scale: ColorScale;
  metric: MetricDefinition;
  hasMissing?: boolean;
  className?: string;
}) {
  const copy = LEGEND_COPY[metric.id] ?? LEGEND_COPY.dispersion;
  const format = (value: number) =>
    metric.unit === "porcentaje"
      ? formatPercent(value)
      : metric.unit === "puntos"
        ? `${value > 0 ? "+" : value < 0 ? "−" : ""}${formatDecimal(Math.abs(value))}`
        : formatDecimal(value);

  return (
    <div className={cn("text-sm", className)}>
      <p className="text-tinta font-medium">{copy.title}</p>
      <p className="text-tinta-media mt-1 leading-relaxed text-pretty">{copy.help}</p>

      <div className="mt-4">
        <div className="flex" role="img" aria-label={legendAria(scale, metric, format)}>
          {scale.bins.map((bin) => (
            <div key={bin.index} className="flex-1">
              <div
                className="border-marfil h-4 border-r-2 last:border-r-0"
                style={{ backgroundColor: bin.color }}
              />
            </div>
          ))}
        </div>
        <div className="tabular text-tinta-suave mt-1.5 flex justify-between text-xs">
          <span>{format(scale.domain[0])}</span>
          {scale.kind === "divergente" ? <span>0</span> : null}
          <span>{format(scale.domain[1])}</span>
        </div>
      </div>

      {hasMissing ? (
        <p className="text-tinta-media mt-4 flex items-center gap-2 text-xs">
          <span
            aria-hidden
            className="trama-sin-datos border-linea-fuerte inline-block size-4 shrink-0 border"
          />
          Sin observaciones suficientes para publicar un valor
        </p>
      ) : null}
    </div>
  );
}

function legendAria(
  scale: ColorScale,
  metric: MetricDefinition,
  format: (value: number) => string,
): string {
  const direction =
    scale.kind === "divergente"
      ? "Los tonos turquesa indican valores por debajo de la referencia y los ámbar, por encima."
      : "Los tonos más intensos indican valores más altos.";
  return `Escala de color de ${metric.label.toLowerCase()}, de ${format(scale.domain[0])} a ${format(scale.domain[1])}. ${direction}`;
}
