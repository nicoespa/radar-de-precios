/**
 * Estadística de apoyo para interpretar el índice.
 *
 * Decisión de producto: los tres niveles («mayor oportunidad de comparación»,
 * «oportunidad media», «precios más similares») NO se definen con umbrales
 * elegidos a mano. Se calculan como percentiles de la serie histórica del
 * propio indicador, de modo que la etiqueta significa «alto respecto de lo que
 * este índice suele valer», y no «alto respecto de un número que alguien eligió».
 */
import type { ConfidenceLevel, OpportunityLevel } from "@/data/types";

/** Percentiles que separan los tres niveles interpretativos. */
export const LEVEL_BREAKS = { bajo: 1 / 3, alto: 2 / 3 } as const;

/**
 * Cuantil por interpolación lineal, equivalente al método 7 de R
 * (el mismo que usa `numpy.quantile` por defecto).
 */
export function quantile(sortedValues: number[], p: number): number {
  if (sortedValues.length === 0) return Number.NaN;
  if (sortedValues.length === 1) return sortedValues[0];
  const clamped = Math.min(Math.max(p, 0), 1);
  const position = clamped * (sortedValues.length - 1);
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  if (lower === upper) return sortedValues[lower];
  return sortedValues[lower] + (position - lower) * (sortedValues[upper] - sortedValues[lower]);
}

/** Ordena una copia y devuelve los cortes de nivel de la distribución. */
export function levelThresholds(values: number[]): { bajo: number; alto: number } {
  const sorted = [...values].sort((a, b) => a - b);
  return {
    bajo: quantile(sorted, LEVEL_BREAKS.bajo),
    alto: quantile(sorted, LEVEL_BREAKS.alto),
  };
}

/**
 * Posición de un valor dentro de una distribución, entre 0 y 1.
 * Se usa para explicar el nivel («está por encima del 80% de los valores
 * históricos») sin exponer el umbral.
 */
export function percentileOf(values: number[], value: number): number {
  if (values.length === 0) return 0;
  const below = values.reduce((count, v) => count + (v < value ? 1 : 0), 0);
  const equal = values.reduce((count, v) => count + (v === value ? 1 : 0), 0);
  return (below + equal / 2) / values.length;
}

/** Clasifica un valor contra los cortes de su propia serie histórica. */
export function classifyLevel(
  value: number,
  thresholds: { bajo: number; alto: number },
): OpportunityLevel {
  if (value >= thresholds.alto) return "alta";
  if (value <= thresholds.bajo) return "baja";
  return "media";
}

/** Etiquetas visibles de cada nivel. Nunca decimos «competencia alta». */
export const LEVEL_LABELS: Record<OpportunityLevel, string> = {
  alta: "Mayor oportunidad de comparación",
  media: "Oportunidad media",
  baja: "Precios más similares",
};

/** Versión corta, para chips y celdas de tabla. */
export const LEVEL_LABELS_SHORT: Record<OpportunityLevel, string> = {
  alta: "Mayor oportunidad",
  media: "Oportunidad media",
  baja: "Precios similares",
};

/** Explicación de qué implica el nivel para una persona que va a comprar. */
export const LEVEL_MEANING: Record<OpportunityLevel, string> = {
  alta: "Los precios varían bastante entre comercios: comparar antes de comprar puede ser más relevante.",
  media: "Hay diferencias moderadas entre comercios.",
  baja: "Los precios son parecidos entre comercios: cambiar de supermercado podría producir una diferencia menor.",
};

export const CONFIDENCE_LABELS: Record<ConfidenceLevel, string> = {
  high: "Cobertura alta",
  medium: "Cobertura media",
  low: "Cobertura baja",
  insufficient: "Observaciones insuficientes",
};

export const CONFIDENCE_MEANING: Record<ConfidenceLevel, string> = {
  high: "El volumen de observaciones permite publicar el valor con el margen habitual.",
  medium: "El volumen de observaciones es menor al del promedio nacional; conviene leer el valor con cautela.",
  low: "Hay pocas observaciones en esta combinación; el valor puede moverse bastante de un mes a otro.",
  insufficient: "No hay suficientes observaciones para publicar un resultado confiable.",
};

/**
 * Asigna confianza según el volumen de observaciones.
 * Los cortes son del pipeline de demostración; el pipeline real debería
 * derivarlos del error estándar de la estimación.
 */
export function confidenceFromObservations(observations: number): ConfidenceLevel {
  if (observations < 400) return "insufficient";
  if (observations < 2_000) return "low";
  if (observations < 8_000) return "medium";
  return "high";
}

export function mean(values: number[]): number {
  if (values.length === 0) return Number.NaN;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

/** Redondea a un decimal, que es la precisión que publica el índice. */
export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
