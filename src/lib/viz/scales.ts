/**
 * Escalas de color de las visualizaciones.
 *
 * Reglas del producto:
 *
 *   1. El color nunca es el único portador de significado. Cada escalón tiene
 *      además una etiqueta en lenguaje corriente, y las áreas sin dato usan una
 *      trama diagonal, no un color más.
 *   2. No se usa el par verde/rojo. Comunica «bueno/malo» y este índice no mide
 *      nada bueno ni malo: mide cuánto varían los precios.
 *   3. La rampa secuencial crece en luminosidad de forma monótona, así que
 *      sobrevive a la impresión en blanco y negro y a los tres tipos de
 *      daltonismo más frecuentes.
 */
import type { MetricDefinition } from "@/data/types";

/** Rampa secuencial para magnitudes que sólo crecen, como la dispersión. */
export const SEQUENTIAL_RAMP = [
  "var(--color-rampa-0)",
  "var(--color-rampa-1)",
  "var(--color-rampa-2)",
  "var(--color-rampa-3)",
  "var(--color-rampa-4)",
  "var(--color-rampa-5)",
] as const;

/** Valores literales, para contextos donde no se resuelven variables CSS. */
export const SEQUENTIAL_RAMP_HEX = [
  "#f5efe2",
  "#efd8a2",
  "#e2b36c",
  "#ce8734",
  "#ac5f19",
  "#7f3d0d",
] as const;

/** Rampa divergente, centrada en cero, para diferencias contra una referencia. */
export const DIVERGING_RAMP_HEX = [
  "#0f6b78",
  "#5799a1",
  "#a9c6c8",
  "#ede6d8",
  "#ebc88c",
  "#d2953b",
  "#a85f10",
] as const;

/** A partir de este escalón el texto encima del relleno va en blanco. */
const SEQUENTIAL_DARK_FROM = 4;
const DIVERGING_DARK_INDEXES = new Set([0, 6]);

export type ColorBin = {
  index: number;
  color: string;
  /** Límite inferior del escalón, inclusive. */
  from: number;
  /** Límite superior del escalón, exclusivo salvo en el último. */
  to: number;
  /** Color de texto legible sobre este relleno. */
  ink: string;
};

export type ColorScale = {
  kind: "secuencial" | "divergente";
  bins: ColorBin[];
  /** Devuelve el relleno de un valor, o el de «sin datos» si es `null`. */
  colorFor: (value: number | null) => string;
  /** Devuelve el índice de escalón, o `null` si no hay dato. */
  binFor: (value: number | null) => number | null;
  domain: [number, number];
};

const SIN_DATOS = "var(--color-marfil-hondo)";

/** Redondea un límite de escalón a un decimal, que es la precisión publicada. */
function tidy(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Escala secuencial de seis escalones sobre el rango observado.
 *
 * Los cortes se calculan sobre el dominio real de los datos y no sobre un
 * rango fijo: si un mes las provincias se parecen más entre sí, la escala se
 * ajusta y el mapa sigue mostrando estructura en lugar de teñirse de un solo
 * tono. La leyenda siempre publica los cortes vigentes, para que nadie compare
 * dos mapas con escalas distintas sin darse cuenta.
 */
export function buildSequentialScale(values: number[]): ColorScale {
  const finite = values.filter((v) => Number.isFinite(v));
  const min = finite.length ? Math.min(...finite) : 0;
  const max = finite.length ? Math.max(...finite) : 1;
  const lo = tidy(min);
  const hi = tidy(max === min ? min + 0.5 : max);
  const step = (hi - lo) / SEQUENTIAL_RAMP_HEX.length;

  const bins: ColorBin[] = SEQUENTIAL_RAMP_HEX.map((color, index) => ({
    index,
    color,
    from: tidy(lo + step * index),
    to: tidy(lo + step * (index + 1)),
    ink: index >= SEQUENTIAL_DARK_FROM ? "#ffffff" : "#191510",
  }));

  const binFor = (value: number | null): number | null => {
    if (value === null || !Number.isFinite(value)) return null;
    if (value <= lo) return 0;
    if (value >= hi) return bins.length - 1;
    const index = Math.floor((value - lo) / step);
    return Math.min(Math.max(index, 0), bins.length - 1);
  };

  return {
    kind: "secuencial",
    bins,
    binFor,
    colorFor: (value) => {
      const index = binFor(value);
      return index === null ? SIN_DATOS : bins[index].color;
    },
    domain: [lo, hi],
  };
}

/**
 * Escala divergente simétrica alrededor de cero, para diferencias.
 *
 * La simetría es deliberada: si el escalón de +0,3 fuera más ancho que el de
 * −0,3, el mapa sugeriría que apartarse hacia arriba es distinto de apartarse
 * hacia abajo, y no lo es.
 */
export function buildDivergingScale(values: number[], center = 0): ColorScale {
  const finite = values.filter((v) => Number.isFinite(v));
  const extent = finite.length ? Math.max(...finite.map((v) => Math.abs(v - center))) : 1;
  const span = tidy(extent === 0 ? 0.5 : extent);
  const step = (span * 2) / DIVERGING_RAMP_HEX.length;

  const bins: ColorBin[] = DIVERGING_RAMP_HEX.map((color, index) => ({
    index,
    color,
    from: tidy(center - span + step * index),
    to: tidy(center - span + step * (index + 1)),
    ink: DIVERGING_DARK_INDEXES.has(index) ? "#ffffff" : "#191510",
  }));

  const binFor = (value: number | null): number | null => {
    if (value === null || !Number.isFinite(value)) return null;
    const index = Math.floor((value - (center - span)) / step);
    return Math.min(Math.max(index, 0), bins.length - 1);
  };

  return {
    kind: "divergente",
    bins,
    binFor,
    colorFor: (value) => {
      const index = binFor(value);
      return index === null ? SIN_DATOS : bins[index].color;
    },
    domain: [tidy(center - span), tidy(center + span)],
  };
}

export function buildScaleForMetric(metric: MetricDefinition, values: number[]): ColorScale {
  if (metric.scale === "divergente") {
    return buildDivergingScale(values, metric.id === "nivelPrecios" ? 100 : 0);
  }
  return buildSequentialScale(values);
}

/** Colores de las series del gráfico de líneas. Diferenciados también por trazo. */
export const SERIES_STYLE = {
  nacional: { color: "#5a5243", dash: "6 4", width: 1.5, label: "Promedio nacional" },
  categoria: { color: "#a55c0b", dash: undefined, width: 2.5, label: "Categoría" },
  provincia: { color: "#1f7a87", dash: "2 3", width: 2, label: "Provincia" },
} as const;

/**
 * Texto de leyenda en lenguaje cotidiano para cada indicador.
 * Lo pide el brief y lo pide la lectura: «3,1%» no significa nada solo.
 */
export const LEGEND_COPY: Record<string, { title: string; help: string }> = {
  dispersion: {
    title: "Dispersión de precios",
    help: "Los tonos más intensos indican mayores diferencias de precios entre comercios.",
  },
  diferenciaNacional: {
    title: "Diferencia con el promedio nacional",
    help: "En ámbar, las jurisdicciones por encima del promedio del país; en turquesa, las que están por debajo.",
  },
  variacionMensual: {
    title: "Variación mensual",
    help: "En ámbar, donde las diferencias de precios crecieron respecto del mes anterior; en turquesa, donde se achicaron.",
  },
  nivelPrecios: {
    title: "Nivel promedio de precios",
    help: "En ámbar, las jurisdicciones más caras que el promedio del país; en turquesa, las más baratas.",
  },
};
