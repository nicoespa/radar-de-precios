/**
 * Serie mensual simulada del Índice de Competencia de Precios.
 *
 * ⚠️ DATOS DE DEMOSTRACIÓN. Ningún número de este archivo proviene de SEPA.
 * La serie se genera de forma determinística a partir de una semilla, de modo
 * que la aplicación siempre muestra lo mismo, los tests son reproducibles y no
 * hace falta versionar un CSV de 4.000 filas.
 *
 * El generador respeta tres propiedades que el dato real también tiene, para
 * que la interfaz se ejercite contra algo verosímil:
 *
 *   1. El promedio nacional es la media ponderada de las jurisdicciones, no un
 *      número independiente. Cambiar una provincia mueve el nacional.
 *   2. La cobertura es muy desigual: hay celdas con miles de observaciones y
 *      celdas que no llegan al mínimo para publicar un valor.
 *   3. La dispersión es mayor donde conviven más formatos comerciales
 *      (áreas metropolitanas) y menor donde hay menos bocas de venta.
 *      Ojo: eso NO significa que ahí haya «más competencia». Ver metodología.
 *
 * Para reemplazar esto por datos reales no hace falta tocar este archivo:
 * se implementa otro `PriceDataRepository`. Ver `docs/CONECTAR-DATOS.md`.
 */
import type { ConfidenceLevel, Period, PriceIndexRecord } from "./types";
import { CATEGORIES } from "./categories";
import { PROVINCES } from "./provinces";
import { confidenceFromObservations, round1, round2 } from "@/lib/stats";

/** Último período con datos publicados. */
export const LATEST_PERIOD: Period = "2026-07";
/** Cantidad de meses de historia disponible. */
export const PERIODS_COUNT = 24;
/** Fecha de corte de la extracción. */
export const LAST_UPDATED = "2026-07-18";
export const NEXT_UPDATE = "2026-08-17";

/** Genera los `PERIODS_COUNT` períodos que terminan en `LATEST_PERIOD`. */
function buildPeriods(): Period[] {
  const [endYear, endMonth] = LATEST_PERIOD.split("-").map(Number);
  const periods: Period[] = [];
  for (let i = PERIODS_COUNT - 1; i >= 0; i--) {
    const total = endYear * 12 + (endMonth - 1) - i;
    const year = Math.floor(total / 12);
    const month = (total % 12) + 1;
    periods.push(`${year}-${String(month).padStart(2, "0")}`);
  }
  return periods;
}

export const PERIODS: Period[] = buildPeriods();

/* ------------------------------------------------------------------------ */
/* Generador pseudoaleatorio determinístico                                  */
/* ------------------------------------------------------------------------ */

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** mulberry32: pequeño, rápido y estable entre entornos. */
function rng(seed: string): () => number {
  let a = hashSeed(seed);
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Ruido centrado en cero, en el rango `[-amplitude, +amplitude]`. */
function noise(seed: string, amplitude: number): number {
  return (rng(seed)() * 2 - 1) * amplitude;
}

/* ------------------------------------------------------------------------ */
/* Parámetros del escenario simulado                                         */
/* ------------------------------------------------------------------------ */

/**
 * Valor nacional objetivo de cada categoría en `LATEST_PERIOD`, la tendencia
 * anual en puntos porcentuales y cuánto ruido mes a mes tiene la serie.
 */
const CATEGORY_SPEC: Record<string, { target: number; trend: number; volatility: number }> = {
  panificados: { target: 3.8, trend: 0.66, volatility: 0.06 },
  "higiene-y-limpieza": { target: 3.4, trend: 0.3, volatility: 0.05 },
  almacen: { target: 3.1, trend: -0.1, volatility: 0.04 },
  bebidas: { target: 2.9, trend: 0.15, volatility: 0.05 },
  lacteos: { target: 2.8, trend: -0.2, volatility: 0.04 },
  carnes: { target: 2.7, trend: 0.35, volatility: 0.08 },
  "frutas-y-verduras": { target: 2.5, trend: -0.3, volatility: 0.1 },
};

/**
 * Participación aproximada de cada jurisdicción en la población del país
 * (Censo 2022, redondeado). Se usa para ponderar el promedio nacional.
 */
const POPULATION_WEIGHT: Record<string, number> = {
  "buenos-aires": 0.38,
  caba: 0.067,
  cordoba: 0.083,
  "santa-fe": 0.077,
  mendoza: 0.045,
  tucuman: 0.038,
  salta: 0.031,
  "entre-rios": 0.031,
  misiones: 0.029,
  chaco: 0.026,
  corrientes: 0.026,
  "santiago-del-estero": 0.023,
  "san-juan": 0.019,
  jujuy: 0.019,
  "rio-negro": 0.017,
  neuquen: 0.017,
  formosa: 0.014,
  chubut: 0.014,
  "san-luis": 0.013,
  catamarca: 0.01,
  "la-rioja": 0.01,
  "la-pampa": 0.008,
  "santa-cruz": 0.008,
  "tierra-del-fuego": 0.004,
};

/**
 * Cuánto se aparta cada jurisdicción del comportamiento nacional.
 * Más alto donde conviven más cadenas y formatos comerciales distintos.
 */
const DISPERSION_FACTOR: Record<string, number> = {
  caba: 1.18,
  "buenos-aires": 1.12,
  cordoba: 1.1,
  "santa-fe": 1.08,
  mendoza: 1.05,
  tucuman: 1.02,
  "entre-rios": 1.0,
  salta: 0.98,
  "san-juan": 0.97,
  "san-luis": 0.96,
  neuquen: 0.96,
  misiones: 0.95,
  "la-pampa": 0.95,
  corrientes: 0.94,
  "rio-negro": 0.94,
  chaco: 0.93,
  "santiago-del-estero": 0.93,
  jujuy: 0.92,
  chubut: 0.91,
  catamarca: 0.9,
  "la-rioja": 0.89,
  formosa: 0.88,
  "santa-cruz": 0.87,
  "tierra-del-fuego": 0.84,
};

/** Nivel de precios relativo antes de normalizar (base 100 = país). */
const PRICE_LEVEL_RAW: Record<string, number> = {
  "tierra-del-fuego": 112,
  "santa-cruz": 110,
  neuquen: 106,
  chubut: 107,
  "rio-negro": 105,
  caba: 104,
  "buenos-aires": 101,
  "la-pampa": 100,
  cordoba: 99,
  "santa-fe": 99,
  mendoza: 98,
  "entre-rios": 98,
  "san-luis": 97,
  "san-juan": 97,
  misiones: 97,
  corrientes: 96,
  formosa: 96,
  salta: 96,
  chaco: 95,
  jujuy: 95,
  tucuman: 95,
  catamarca: 95,
  "la-rioja": 95,
  "santiago-del-estero": 94,
};

/** Total nacional aproximado de bocas de venta relevadas. */
const TOTAL_STORES = 3_240;

/**
 * Celdas con cobertura deliberadamente insuficiente. Existen para que la
 * interfaz tenga que resolver de verdad el estado «no hay datos suficientes»
 * en lugar de asumir que todas las combinaciones devuelven un número.
 */
const SPARSE_CELLS = new Set(["tierra-del-fuego|frutas-y-verduras", "santa-cruz|frutas-y-verduras"]);

/** Normaliza los factores para que la media ponderada dé exactamente 1. */
function normalizeFactors(raw: Record<string, number>, base: number): Record<string, number> {
  const totalWeight = Object.values(POPULATION_WEIGHT).reduce((s, w) => s + w, 0);
  const weightedMean =
    Object.entries(raw).reduce((sum, [slug, value]) => sum + POPULATION_WEIGHT[slug] * value, 0) /
    totalWeight;
  const scale = base / weightedMean;
  return Object.fromEntries(Object.entries(raw).map(([slug, value]) => [slug, value * scale]));
}

const NORMALIZED_DISPERSION = normalizeFactors(DISPERSION_FACTOR, 1);
const NORMALIZED_PRICE_LEVEL = normalizeFactors(PRICE_LEVEL_RAW, 100);

/* ------------------------------------------------------------------------ */
/* Construcción de la serie                                                  */
/* ------------------------------------------------------------------------ */

/**
 * Serie nacional de cada categoría, alineada con `PERIODS`.
 * Se construye hacia atrás desde el valor objetivo del último período.
 */
function buildNationalSeries(): Map<string, number[]> {
  const result = new Map<string, number[]>();
  const last = PERIODS.length - 1;

  for (const category of CATEGORIES) {
    const spec = CATEGORY_SPEC[category.id];
    const values = new Array<number>(PERIODS.length);
    for (let t = 0; t < PERIODS.length; t++) {
      const monthsBack = last - t;
      // Tendencia lineal más una oscilación estacional suave y ruido acotado.
      const trend = -spec.trend * (monthsBack / 12);
      const seasonal = Math.sin(((t + 3) / 12) * Math.PI * 2) * spec.volatility * 1.4;
      const jitter = noise(`nac|${category.id}|${PERIODS[t]}`, spec.volatility);
      values[t] = spec.target + trend + seasonal + jitter;
    }
    // Se ancla el último valor al objetivo exacto para que los titulares del
    // producto y la serie histórica cuenten la misma historia.
    const offset = spec.target - values[last];
    result.set(
      category.id,
      values.map((v) => round2(v + offset)),
    );
  }
  return result;
}

const NATIONAL_SERIES = buildNationalSeries();

/** Cantidad de bocas de venta relevadas en una jurisdicción. */
function storesFor(slug: string): number {
  return Math.max(6, Math.round(POPULATION_WEIGHT[slug] * TOTAL_STORES));
}

/** Cantidad de productos comparables en una celda provincia × categoría. */
function productsFor(slug: string, categoryId: string): number {
  if (SPARSE_CELLS.has(`${slug}|${categoryId}`)) return 12;
  const scale = Math.min(1, Math.sqrt(POPULATION_WEIGHT[slug] / 0.08));
  const base = categoryId === "frutas-y-verduras" ? 46 : categoryId === "carnes" ? 68 : 132;
  return Math.max(14, Math.round(base * (0.45 + 0.55 * scale)));
}

function observationsFor(slug: string, categoryId: string, stores: number, products: number): number {
  if (SPARSE_CELLS.has(`${slug}|${categoryId}`)) {
    return Math.round(stores * products * 0.9);
  }
  // Aproximadamente un relevamiento semanal de cada producto en cada boca.
  const weeks = 4.3;
  const completeness = 0.62 + noise(`obs|${slug}|${categoryId}`, 0.12);
  return Math.round(stores * products * weeks * completeness);
}

let cachedRecords: PriceIndexRecord[] | null = null;

/**
 * Todos los registros del índice: período × jurisdicción × categoría.
 * Se calcula una sola vez por proceso.
 */
export function getAllRecords(): PriceIndexRecord[] {
  if (cachedRecords) return cachedRecords;

  const records: PriceIndexRecord[] = [];
  // Primera pasada: valor de dispersión por celda, sin diferencias ni cambios.
  const raw = new Map<string, number>();

  for (const province of PROVINCES) {
    const factor = NORMALIZED_DISPERSION[province.slug];
    for (const category of CATEGORIES) {
      const national = NATIONAL_SERIES.get(category.id)!;
      // Afinidad estructural provincia × categoría: constante en el tiempo, no
      // ruido mensual. Refleja que la estructura comercial de cada jurisdicción
      // es distinta —cuántas cadenas hay, qué formatos, qué se produce cerca— y
      // hace que la categoría más dispersa no sea la misma en todo el país.
      const affinity = noise(`afinidad|${province.slug}|${category.id}`, 0.85);
      for (let t = 0; t < PERIODS.length; t++) {
        const period = PERIODS[t];
        const localNoise = noise(`cell|${province.slug}|${category.id}|${period}`, 0.1);
        raw.set(
          `${period}|${province.id}|${category.id}`,
          national[t] * factor + affinity + localNoise,
        );
      }
    }
  }

  // Reanclaje. La afinidad provincial está centrada en cero pero, ponderada por
  // población, no se cancela exactamente: sin este paso el promedio nacional se
  // corre unas décimas del valor que define `CATEGORY_SPEC` y los titulares del
  // producto dejarían de coincidir con el mapa. Se desplaza cada celda por la
  // diferencia entre el nacional obtenido y el buscado, lo que preserva la
  // estructura relativa entre jurisdicciones y fija el agregado.
  const nationalByCell = new Map<string, number>();
  const totalWeight = Object.values(POPULATION_WEIGHT).reduce((s, w) => s + w, 0);
  for (const category of CATEGORIES) {
    const target = NATIONAL_SERIES.get(category.id)!;
    for (let t = 0; t < PERIODS.length; t++) {
      const period = PERIODS[t];
      let achieved = 0;
      for (const province of PROVINCES) {
        achieved +=
          POPULATION_WEIGHT[province.slug] * raw.get(`${period}|${province.id}|${category.id}`)!;
      }
      const shift = target[t] - achieved / totalWeight;
      for (const province of PROVINCES) {
        const key = `${period}|${province.id}|${category.id}`;
        raw.set(key, round2(Math.max(0.4, raw.get(key)! + shift)));
      }
      nationalByCell.set(`${period}|${category.id}`, target[t]);
    }
  }

  for (const province of PROVINCES) {
    const stores = storesFor(province.slug);
    for (const category of CATEGORIES) {
      const products = productsFor(province.slug, category.id);
      const observations = observationsFor(province.slug, category.id, stores, products);
      const confidence: ConfidenceLevel = confidenceFromObservations(observations);

      for (let t = 0; t < PERIODS.length; t++) {
        const period = PERIODS[t];
        const value = raw.get(`${period}|${province.id}|${category.id}`)!;
        const previous = t > 0 ? raw.get(`${PERIODS[t - 1]}|${province.id}|${category.id}`)! : value;
        const national = nationalByCell.get(`${period}|${category.id}`)!;
        const priceLevel =
          NORMALIZED_PRICE_LEVEL[province.slug] + noise(`nivel|${province.slug}|${category.id}|${period}`, 2.2);

        records.push({
          period,
          provinceId: province.id,
          provinceName: province.name,
          region: province.region,
          categoryId: category.id,
          categoryName: category.name,
          dispersionIndex: value,
          nationalDifference: round2(value - national),
          monthlyChange: t === 0 ? 0 : round2(value - previous),
          averagePriceIndex: round1(priceLevel),
          storesCount: stores,
          productsCount: products,
          observationsCount: observations,
          confidenceLevel: confidence,
        });
      }
    }
  }

  cachedRecords = records;
  return records;
}

/** Promedio nacional ponderado de una categoría en un período. */
export function nationalCategoryValue(period: Period, categoryId: string): number {
  const records = getAllRecords().filter((r) => r.period === period && r.categoryId === categoryId);
  return weightedAverage(records);
}

const WEIGHT_BY_PROVINCE_ID = new Map(
  PROVINCES.map((p) => [p.id, POPULATION_WEIGHT[p.slug] ?? 0]),
);

/** Media ponderada por población de un conjunto de registros. */
export function weightedAverage(records: PriceIndexRecord[]): number {
  if (records.length === 0) return Number.NaN;
  let weighted = 0;
  let weight = 0;
  for (const record of records) {
    const w = WEIGHT_BY_PROVINCE_ID.get(record.provinceId) ?? 0;
    weighted += w * record.dispersionIndex;
    weight += w;
  }
  return weight === 0 ? Number.NaN : round2(weighted / weight);
}

/** Peso poblacional de una jurisdicción, expuesto para la metodología. */
export function provinceWeight(slug: string): number {
  const total = Object.values(POPULATION_WEIGHT).reduce((s, w) => s + w, 0);
  return POPULATION_WEIGHT[slug] / total;
}

export { POPULATION_WEIGHT, TOTAL_STORES, SPARSE_CELLS };
