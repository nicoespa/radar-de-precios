/**
 * Implementación del repositorio sobre los datos simulados.
 *
 * Toda la agregación vive acá: los componentes reciben DTOs listos para
 * dibujar y no saben nada de percentiles, ponderaciones ni celdas vacías.
 * Cuando se conecte la fuente real, esta clase se reemplaza por otra que
 * implemente la misma interfaz. Ver `docs/CONECTAR-DATOS.md`.
 */
import {
  CATEGORIES,
  CATEGORIES_BY_ID,
  METRICS,
  resolveMetric,
} from "@/data/categories";
import { GLOSSARY } from "@/data/glossary";
import { DATASET_METADATA } from "@/data/metadata";
import { PROVINCES, PROVINCES_BY_ID } from "@/data/provinces";
import { REGIONS, REGIONS_BY_ID } from "@/data/regions";
import { REPORTS } from "@/data/reports";
import {
  getAllRecords,
  LAST_UPDATED,
  LATEST_PERIOD,
  NEXT_UPDATE,
  PERIODS,
  POPULATION_WEIGHT,
} from "@/data/series";
import type {
  CategoryRecord,
  ConfidenceLevel,
  CoverageSummary,
  DatasetMetadata,
  FilterCatalog,
  GlossaryTerm,
  Highlight,
  HistoricalSeries,
  LatestSummary,
  MetricId,
  OpportunityLevel,
  Period,
  PriceFilters,
  PriceIndexRecord,
  ProvinceComparisonRow,
  ProvinceRecord,
  Report,
  SeriesAnnotation,
  TimeSeriesPoint,
  TimeWindow,
} from "@/data/types";
import {
  changeVerb,
  formatPeriod,
  formatPercent,
  formatPointsLong,
} from "@/lib/format";
import {
  classifyLevel,
  confidenceFromObservations,
  levelThresholds,
  percentileOf,
  round1,
  round2,
} from "@/lib/stats";
import type { PriceDataRepository } from "./types";

const WINDOW_MONTHS: Record<TimeWindow, number> = { mes: 1, "6m": 6, "12m": 12 };

export { WINDOW_COMPARISON_LABEL, WINDOW_LABEL } from "./labels";

/** Los `count` períodos de `periods` que terminan en `endPeriod`, inclusive. */
function windowPeriods(periods: Period[], endPeriod: Period, count: number): Period[] {
  const end = periods.indexOf(endPeriod);
  if (end < 0) return [];
  return periods.slice(Math.max(0, end - count + 1), end + 1);
}

/** Ventana inmediatamente anterior, del mismo largo. Para calcular variación. */
function previousWindowPeriods(periods: Period[], endPeriod: Period, count: number): Period[] {
  const end = periods.indexOf(endPeriod);
  if (end < 0) return [];
  const start = end - count + 1;
  return periods.slice(Math.max(0, start - count), Math.max(0, start));
}

function resolveWindow(filters: PriceFilters): TimeWindow {
  return filters.window ?? "mes";
}

/**
 * Conjunto de datos sobre el que trabaja el repositorio.
 *
 * Toda la agregación de esta clase es independiente del origen: lo único que
 * cambia entre los datos simulados y los reales de SEPA es este paquete.
 */
export type RepositoryDataset = {
  records: PriceIndexRecord[];
  /** Períodos disponibles, en orden ascendente. */
  periods: Period[];
  latestPeriod: Period;
  lastUpdated: string;
  nextUpdate: string;
  isDemoData: boolean;
  reports: Report[];
};

function simulatedDataset(): RepositoryDataset {
  return {
    records: getAllRecords(),
    periods: PERIODS,
    latestPeriod: LATEST_PERIOD,
    lastUpdated: LAST_UPDATED,
    nextUpdate: NEXT_UPDATE,
    isDemoData: true,
    reports: REPORTS,
  };
}

/**
 * Índice de una jurisdicción: media simple de las celdas utilizables.
 *
 * Simple y no ponderada a propósito. Cada categoría de la canasta pesa igual,
 * de manera que el número se puede explicar en una oración («el promedio de
 * las siete categorías») y no depende de cuántos productos entraron en cada
 * una. Las celdas sin observaciones suficientes quedan afuera del cálculo.
 */
function aggregateWithinProvince(records: PriceIndexRecord[]): number {
  const usable = records.filter((r) => r.confidenceLevel !== "insufficient");
  if (usable.length === 0) return Number.NaN;
  return usable.reduce((sum, r) => sum + r.dispersionIndex, 0) / usable.length;
}

/**
 * Índice agregado de un conjunto de jurisdicciones: primero se resuelve el
 * índice de cada una y recién después se promedian, ponderando por población.
 *
 * El orden importa. Promediar todas las celdas de golpe daría más peso a las
 * jurisdicciones con más categorías publicadas, no a las que tienen más gente.
 * Los pesos se renormalizan sobre las jurisdicciones que efectivamente tienen
 * dato, así una provincia sin publicar no arrastra el agregado hacia abajo.
 */
function aggregateDispersion(records: PriceIndexRecord[]): number {
  const byProvince = new Map<string, PriceIndexRecord[]>();
  for (const record of records) {
    const bucket = byProvince.get(record.provinceId);
    if (bucket) bucket.push(record);
    else byProvince.set(record.provinceId, [record]);
  }

  let weighted = 0;
  let weight = 0;
  for (const [provinceId, cells] of byProvince) {
    const value = aggregateWithinProvince(cells);
    if (!Number.isFinite(value)) continue;
    const province = PROVINCES_BY_ID.get(provinceId);
    const w = province ? (POPULATION_WEIGHT[province.slug] ?? 0) : 0;
    weighted += w * value;
    weight += w;
  }
  return weight === 0 ? Number.NaN : weighted / weight;
}

function groupBy<T>(items: T[], key: (item: T) => string): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const k = key(item);
    const bucket = map.get(k);
    if (bucket) bucket.push(item);
    else map.set(k, [item]);
  }
  return map;
}

function matchesScope(record: PriceIndexRecord, filters: PriceFilters): boolean {
  if (filters.provinceId && record.provinceId !== filters.provinceId) return false;
  if (filters.regionId && record.region !== filters.regionId) return false;
  return true;
}

export class MockPriceDataRepository implements PriceDataRepository {
  protected records: PriceIndexRecord[];
  protected periods: Period[];
  protected latestPeriod: Period;
  protected lastUpdated: string;
  protected nextUpdate: string;
  protected isDemoData: boolean;
  protected reports: Report[];

  constructor(dataset: RepositoryDataset = simulatedDataset()) {
    this.records = dataset.records;
    this.periods = dataset.periods;
    this.latestPeriod = dataset.latestPeriod;
    this.lastUpdated = dataset.lastUpdated;
    this.nextUpdate = dataset.nextUpdate;
    this.isDemoData = dataset.isDemoData;
    this.reports = dataset.reports;
  }

  protected resolvePeriod(filters: PriceFilters): Period {
    return filters.period && this.periods.includes(filters.period)
      ? filters.period
      : this.latestPeriod;
  }

  /* -------------------------------------------------------------------- */
  /* Catálogo                                                              */
  /* -------------------------------------------------------------------- */

  async getCatalog(): Promise<FilterCatalog> {
    return {
      periods: [...this.periods].reverse(),
      provinces: PROVINCES,
      regions: REGIONS,
      categories: CATEGORIES,
      metrics: METRICS,
      latestPeriod: this.latestPeriod,
    };
  }

  /* -------------------------------------------------------------------- */
  /* Ranking de categorías                                                 */
  /* -------------------------------------------------------------------- */

  async getCategoryRanking(filters: PriceFilters): Promise<CategoryRecord[]> {
    const period = this.resolvePeriod(filters);
    const window = resolveWindow(filters);
    const months = WINDOW_MONTHS[window];
    const current = windowPeriods(this.periods, period, months);
    const previous = previousWindowPeriods(this.periods, period, months);

    const scoped = this.records.filter((r) => matchesScope(r, filters));
    const byCategory = groupBy(scoped, (r) => r.categoryId);

    /**
     * Distribución histórica de referencia.
     *
     * Se agrupan TODAS las categorías de TODOS los períodos, calculadas con el
     * mismo estadístico y la misma ventana que el valor que se va a clasificar.
     * Es la decisión que hace que la etiqueta signifique algo: «mayor
     * oportunidad» quiere decir alta respecto de lo que este índice suele valer
     * en cualquier categoría, y no alta respecto del propio pasado de esa
     * categoría. Si fuera lo segundo, una categoría con precios muy parecidos
     * entre comercios quedaría marcada como oportunidad sólo por venir subiendo.
     */
    const historical: number[] = [];
    for (const [, cells] of byCategory) {
      for (const end of this.periods.slice(months - 1)) {
        const periodsInWindow = new Set(windowPeriods(this.periods, end, months));
        const v = aggregateDispersion(cells.filter((r) => periodsInWindow.has(r.period)));
        // Se clasifica contra los valores publicados, redondeados a un decimal.
        // Si se comparara la precisión interna, dos celdas que muestran 2,6%
        // podrían terminar con etiquetas distintas, y desde afuera se leería
        // como un error.
        if (Number.isFinite(v)) historical.push(round1(v));
      }
    }
    const thresholds = levelThresholds(historical);

    const rows = CATEGORIES.map((category) => {
      const ofCategory = byCategory.get(category.id) ?? [];

      const value = aggregateDispersion(ofCategory.filter((r) => current.includes(r.period)));
      const previousValue = aggregateDispersion(
        ofCategory.filter((r) => previous.includes(r.period)),
      );

      const latestCells = ofCategory.filter((r) => r.period === period);
      const observations = latestCells.reduce((s, r) => s + r.observationsCount, 0);
      const stores = latestCells.reduce((s, r) => s + r.storesCount, 0);
      const products = Math.round(
        latestCells.reduce((s, r) => s + r.productsCount, 0) / Math.max(1, latestCells.length),
      );

      const nationalCells = this.records.filter(
        (r) => r.categoryId === category.id && current.includes(r.period),
      );
      const nationalValue = aggregateDispersion(nationalCells);

      return {
        categoryId: category.id,
        categoryName: category.name,
        description: category.description,
        examples: category.examples,
        value: round1(value),
        rank: 0,
        level: classifyLevel(round1(value), thresholds) as OpportunityLevel,
        percentile: round2(percentileOf(historical, round1(value))),
        monthlyChange: Number.isFinite(previousValue) ? round1(value - previousValue) : 0,
        nationalDifference: Number.isFinite(nationalValue) ? round1(value - nationalValue) : 0,
        storesCount: stores,
        productsCount: products,
        observationsCount: observations,
        confidenceLevel: confidenceFromObservations(observations),
      } satisfies CategoryRecord;
    })
      .filter((row) => Number.isFinite(row.value))
      .sort((a, b) => b.value - a.value);

    return rows.map((row, index) => ({ ...row, rank: index + 1 }));
  }

  /* -------------------------------------------------------------------- */
  /* Datos por jurisdicción                                                */
  /* -------------------------------------------------------------------- */

  async getProvinceData(filters: PriceFilters): Promise<ProvinceRecord[]> {
    const period = this.resolvePeriod(filters);
    const window = resolveWindow(filters);
    const months = WINDOW_MONTHS[window];
    const current = windowPeriods(this.periods, period, months);
    const previous = previousWindowPeriods(this.periods, period, months);
    const metric = resolveMetric(filters.metric);
    const categoryId = filters.categoryId;

    const inCategory = (r: PriceIndexRecord) => !categoryId || r.categoryId === categoryId;

    /**
     * Distribución de referencia del índice provincial: las 24 jurisdicciones
     * a lo largo de los últimos doce meses.
     *
     * La ventana móvil es deliberada. Con toda la serie, una dispersión que
     * viene subiendo en todo el país haría que casi cualquier jurisdicción
     * quedara etiquetada como «mayor oportunidad» simplemente por ser reciente,
     * y la etiqueta dejaría de distinguir nada. Doce meses mantienen la lectura
     * comparativa que le sirve a alguien que quiere saber dónde conviene
     * comparar hoy, sin volverla un ranking del mes que cambie de sentido
     * cada treinta días.
     */
    const referencePeriods = new Set(windowPeriods(this.periods, period, 12));
    const scopedForHistory = this.records.filter((r) => inCategory(r) && referencePeriods.has(r.period));
    const historical: number[] = [];
    for (const [, cells] of groupBy(scopedForHistory, (r) => `${r.period}|${r.provinceId}`)) {
      const v = aggregateWithinProvince(cells);
      if (Number.isFinite(v)) historical.push(round1(v));
    }
    const thresholds = levelThresholds(historical);

    const nationalCurrent = aggregateDispersion(
      this.records.filter((r) => current.includes(r.period) && inCategory(r)),
    );

    return PROVINCES.map((province) => {
      const all = this.records.filter((r) => r.provinceId === province.id && inCategory(r));
      const currentCells = all.filter((r) => current.includes(r.period));
      const previousCells = all.filter((r) => previous.includes(r.period));
      const latestCells = all.filter((r) => r.period === period);

      const usable = currentCells.filter((r) => r.confidenceLevel !== "insufficient");
      const observations = latestCells.reduce((s, r) => s + r.observationsCount, 0);
      const usableLatest = latestCells.filter((r) => r.confidenceLevel !== "insufficient");
      // La confianza de la jurisdicción se mide sobre la celda promedio, no
      // sobre el total: siete categorías flacas no hacen una provincia sólida.
      const confidence: ConfidenceLevel =
        usableLatest.length === 0
          ? "insufficient"
          : confidenceFromObservations(observations / Math.max(1, latestCells.length));

      const dispersion = aggregateWithinProvince(currentCells);
      const previousDispersion = aggregateWithinProvince(previousCells);
      const hasData = usable.length > 0 && Number.isFinite(dispersion);

      const priceLevel = usableLatest.length
        ? usableLatest.reduce((s, r) => s + (r.averagePriceIndex ?? 100), 0) / usableLatest.length
        : Number.NaN;

      const nationalDifference = hasData ? dispersion - nationalCurrent : Number.NaN;
      const monthlyChange =
        hasData && Number.isFinite(previousDispersion) ? dispersion - previousDispersion : Number.NaN;

      const topCategoryCell = latestCells
        .filter((r) => r.confidenceLevel !== "insufficient")
        .sort((a, b) => b.dispersionIndex - a.dispersionIndex)[0];

      const value = hasData
        ? pickMetricValue(metric.id, {
            dispersion,
            priceLevel,
            nationalDifference,
            monthlyChange,
          })
        : null;

      return {
        provinceId: province.id,
        provinceSlug: province.slug,
        provinceName: province.name,
        shortName: province.shortName,
        iso: province.iso,
        region: province.region,
        regionName: REGIONS_BY_ID.get(province.region)?.name ?? province.region,
        period,
        value: value === null || !Number.isFinite(value) ? null : round1(value),
        dispersionIndex: hasData ? round1(dispersion) : Number.NaN,
        averagePriceIndex: Number.isFinite(priceLevel) ? round1(priceLevel) : Number.NaN,
        nationalDifference: Number.isFinite(nationalDifference) ? round1(nationalDifference) : Number.NaN,
        monthlyChange: Number.isFinite(monthlyChange) ? round1(monthlyChange) : Number.NaN,
        level: hasData ? classifyLevel(round1(dispersion), thresholds) : null,
        topCategory: topCategoryCell
          ? {
              categoryId: topCategoryCell.categoryId,
              categoryName: topCategoryCell.categoryName,
              value: round1(topCategoryCell.dispersionIndex),
            }
          : null,
        storesCount: latestCells[0]?.storesCount ?? 0,
        productsCount: latestCells.reduce((s, r) => s + r.productsCount, 0),
        observationsCount: observations,
        confidenceLevel: confidence,
        updatedAt: this.lastUpdated,
      } satisfies ProvinceRecord;
    });
  }

  /* -------------------------------------------------------------------- */
  /* Serie histórica                                                       */
  /* -------------------------------------------------------------------- */

  async getHistoricalSeries(filters: PriceFilters): Promise<HistoricalSeries> {
    const window = resolveWindow(filters);
    const period = this.resolvePeriod(filters);
    // «Últimos seis meses» son seis variaciones mensuales, o sea siete puntos.
    // Sin ese punto extra la frase generada mentiría por un mes.
    const months = window === "mes" ? this.periods.length : WINDOW_MONTHS[window] + 1;
    const periods = windowPeriods(this.periods, period, Math.max(months, 6));

    const category = filters.categoryId ? CATEGORIES_BY_ID.get(filters.categoryId) : undefined;
    const province = filters.provinceId ? PROVINCES_BY_ID.get(filters.provinceId) : undefined;

    const points: TimeSeriesPoint[] = periods.map((p) => {
      const inPeriod = this.records.filter((r) => r.period === p);
      const point: TimeSeriesPoint = {
        period: p,
        nacional: round1(aggregateDispersion(inPeriod)),
      };
      if (category) {
        point.categoria = round1(
          aggregateDispersion(inPeriod.filter((r) => r.categoryId === category.id)),
        );
      }
      if (province) {
        const cells = inPeriod.filter(
          (r) => r.provinceId === province.id && (!category || r.categoryId === category.id),
        );
        const value = aggregateWithinProvince(cells);
        if (Number.isFinite(value)) point.provincia = round1(value);
      }
      return point;
    });

    const legend: HistoricalSeries["legend"] = [{ key: "nacional", label: "Promedio nacional" }];
    if (category) legend.push({ key: "categoria", label: category.name });
    if (province) legend.push({ key: "provincia", label: province.shortName });

    const primaryKey: SeriesAnnotation["target"] = category
      ? "categoria"
      : province
        ? "provincia"
        : "nacional";
    // Sin artículo: la frase generada ya lo aporta («la dispersión de X»).
    const primaryLabel = category?.name ?? province?.shortName ?? "los precios en todo el país";
    const seriesValues = points
      .map((p) => ({ period: p.period, value: p[primaryKey] }))
      .filter((p): p is { period: Period; value: number } => typeof p.value === "number");

    const annotations = buildAnnotations(seriesValues, primaryKey);

    const first = seriesValues[0];
    const last = seriesValues[seriesValues.length - 1];
    const delta = last && first ? round1(last.value - first.value) : 0;
    const spanLabel =
      window === "12m"
        ? "Durante el último año"
        : window === "6m"
          ? "Durante los últimos seis meses"
          : "Durante los últimos dos años";
    const verb = changeVerb(delta);
    const insight =
      verb === "se mantuvo"
        ? `${spanLabel}, la dispersión de ${primaryLabel} se mantuvo prácticamente sin cambios, en torno a ${formatPercent(last?.value ?? 0)}.`
        : `${spanLabel}, la dispersión de ${primaryLabel} ${verb} ${formatPointsLong(delta)}, de ${formatPercent(first.value)} a ${formatPercent(last.value)}.`;

    return { points, annotations, legend, insight };
  }

  /* -------------------------------------------------------------------- */
  /* Comparador regional                                                   */
  /* -------------------------------------------------------------------- */

  async getProvinceComparison(
    provinceIds: string[],
    filters: PriceFilters,
  ): Promise<ProvinceComparisonRow[]> {
    const period = this.resolvePeriod(filters);
    const provinceRecords = await this.getProvinceData({ ...filters, period, provinceId: undefined });
    const byId = new Map(provinceRecords.map((r) => [r.provinceId, r]));
    const seriesPeriods = windowPeriods(this.periods, period, 12);

    return provinceIds
      .map((id) => {
        const base = byId.get(id);
        const province = PROVINCES_BY_ID.get(id);
        if (!base || !province) return null;

        const categories = CATEGORIES.map((category) => {
          const cells = this.records.filter(
            (r) => r.provinceId === id && r.categoryId === category.id && r.period === period,
          );
          const value = aggregateWithinProvince(cells);
          return {
            categoryId: category.id,
            categoryName: category.name,
            value: Number.isFinite(value) ? round1(value) : Number.NaN,
          };
        });

        const series = seriesPeriods.map((p) => {
          const cells = this.records.filter(
            (r) => r.provinceId === id && r.period === p && (!filters.categoryId || r.categoryId === filters.categoryId),
          );
          return { period: p, value: round1(aggregateWithinProvince(cells)) };
        });

        return {
          provinceId: id,
          provinceName: province.name,
          shortName: province.shortName,
          region: province.region,
          regionName: REGIONS_BY_ID.get(province.region)?.name ?? province.region,
          dispersionIndex: base.dispersionIndex,
          nationalDifference: base.nationalDifference,
          monthlyChange: base.monthlyChange,
          level: base.level ?? "media",
          topCategory: base.topCategory,
          categories,
          series,
          storesCount: base.storesCount,
          productsCount: base.productsCount,
          observationsCount: base.observationsCount,
          confidenceLevel: base.confidenceLevel,
        } satisfies ProvinceComparisonRow;
      })
      .filter((row): row is ProvinceComparisonRow => row !== null);
  }

  /* -------------------------------------------------------------------- */
  /* Resumen del último período                                            */
  /* -------------------------------------------------------------------- */

  async getLatestSummary(): Promise<LatestSummary> {
    const categories = await this.getCategoryRanking({ period: this.latestPeriod, window: "mes" });
    const top = categories[0];
    const bottom = categories[categories.length - 1];
    const spread = round1(top.value - bottom.value);

    const latestCells = this.records.filter((r) => r.period === this.latestPeriod);
    const national = round1(aggregateDispersion(latestCells));
    const previousPeriod = this.periods[this.periods.length - 2];
    const previousNational = round1(
      aggregateDispersion(this.records.filter((r) => r.period === previousPeriod)),
    );

    const aboveAverage = categories.filter((c) => c.value > national);

    // La afirmación «el más alto de la serie» sólo se publica si es cierta:
    // se compara contra el valor nacional de la categoría en cada período.
    const ofTopCategory = this.records.filter((r) => r.categoryId === top.categoryId);
    const topIsSeriesMax = this.periods.every((p) => {
      const value = aggregateDispersion(ofTopCategory.filter((r) => r.period === p));
      return !Number.isFinite(value) || round1(value) <= top.value;
    });
    const sparkline = windowPeriods(this.periods, this.latestPeriod, 12).map((p) => ({
      period: p,
      value: round1(aggregateDispersion(this.records.filter((r) => r.period === p))),
    }));

    const highlights: Highlight[] = [
      {
        id: "categoria-lider",
        headline: `${top.categoryName} es la categoría donde más vale la pena comparar.`,
        value: formatPercent(top.value),
        interpretation: topIsSeriesMax
          ? `Es el valor más alto entre las ${categories.length} categorías analizadas y también el más alto que registró esta categoría en la serie.`
          : `Es el valor más alto entre las ${categories.length} categorías analizadas en el período.`,
        glossary: ["dispersion"],
        href: `/explorar?periodo=${this.latestPeriod}&categoria=${top.categoryId}&vista=ranking`,
      },
      {
        id: "brecha",
        headline: `La diferencia entre la categoría con mayor y menor dispersión es de ${formatPointsLong(spread)}.`,
        value: `${formatPercent(top.value)} vs. ${formatPercent(bottom.value)}`,
        interpretation: `${top.categoryName} contra ${bottom.categoryName}: en la primera conviene comparar bastante más que en la segunda.`,
        glossary: ["puntos-porcentuales", "dispersion"],
        href: "/explorar?vista=ranking",
      },
      {
        id: "sobre-promedio",
        headline:
          aboveAverage.length > 1
            ? `${aboveAverage[1].categoryName} se mantiene por encima del promedio nacional.`
            : `${top.categoryName} se mantiene por encima del promedio nacional.`,
        value: formatPercent((aboveAverage[1] ?? top).value),
        interpretation: `El promedio nacional del mes es ${formatPercent(national)}. ${
          aboveAverage.length
        } de ${categories.length} categorías quedaron por encima.`,
        glossary: ["promedio-nacional"],
        href: `/explorar?periodo=${this.latestPeriod}&categoria=${(aboveAverage[1] ?? top).categoryId}&vista=evolucion`,
      },
    ];

    return {
      period: this.latestPeriod,
      updatedAt: this.lastUpdated,
      nationalDispersion: national,
      nationalMonthlyChange: Number.isFinite(previousNational)
        ? round1(national - previousNational)
        : 0,
      categories,
      highlights,
      spread,
      topCategory: top,
      bottomCategory: bottom,
      sparkline,
      isDemoData: this.isDemoData,
    };
  }

  /* -------------------------------------------------------------------- */
  /* Cobertura y metadatos                                                 */
  /* -------------------------------------------------------------------- */

  async getCoverage(): Promise<CoverageSummary> {
    const latest = this.records.filter((r) => r.period === this.latestPeriod);

    const byProvince = PROVINCES.map((province) => {
      const cells = latest.filter((r) => r.provinceId === province.id);
      const observations = cells.reduce((s, r) => s + r.observationsCount, 0);
      const usable = cells.filter((r) => r.confidenceLevel !== "insufficient");
      return {
        provinceId: province.id,
        provinceName: province.name,
        region: province.region,
        storesCount: cells[0]?.storesCount ?? 0,
        productsCount: cells.reduce((s, r) => s + r.productsCount, 0),
        observationsCount: observations,
        confidenceLevel:
          usable.length === 0
            ? ("insufficient" as ConfidenceLevel)
            : confidenceFromObservations(observations / Math.max(1, cells.length)),
      };
    });

    return {
      period: this.latestPeriod,
      updatedAt: this.lastUpdated,
      firstPeriod: this.periods[0],
      lastPeriod: this.latestPeriod,
      periodsCount: this.periods.length,
      observationsCount: latest.reduce((s, r) => s + r.observationsCount, 0),
      productsCount: byProvince.reduce((s, p) => s + p.productsCount, 0),
      storesCount: byProvince.reduce((s, p) => s + p.storesCount, 0),
      provincesCount: PROVINCES.length,
      categoriesCount: CATEGORIES.length,
      isDemoData: this.isDemoData,
      byProvince,
    };
  }

  async getReports(): Promise<Report[]> {
    return [...this.reports].sort((a, b) => b.period.localeCompare(a.period));
  }

  async getReport(slug: string): Promise<Report | null> {
    return this.reports.find((r) => r.slug === slug) ?? null;
  }

  async getMetadata(): Promise<DatasetMetadata> {
    return {
      ...DATASET_METADATA,
      lastUpdated: this.lastUpdated,
      nextUpdate: this.nextUpdate,
      isDemoData: this.isDemoData,
    };
  }

  async getGlossary(): Promise<GlossaryTerm[]> {
    return GLOSSARY;
  }
}

/* ------------------------------------------------------------------------ */
/* Auxiliares                                                                */
/* ------------------------------------------------------------------------ */

function pickMetricValue(
  metric: MetricId,
  values: {
    dispersion: number;
    priceLevel: number;
    nationalDifference: number;
    monthlyChange: number;
  },
): number {
  switch (metric) {
    case "nivelPrecios":
      return values.priceLevel;
    case "diferenciaNacional":
      return values.nationalDifference;
    case "variacionMensual":
      return values.monthlyChange;
    case "dispersion":
    default:
      return values.dispersion;
  }
}

/**
 * Anotaciones editoriales de una serie: máximo, mínimo y el salto mensual más
 * grande. Sólo se anotan cuando aportan algo, es decir, cuando el punto se
 * despega del resto y no coincide con otra anotación.
 */
function buildAnnotations(
  series: { period: Period; value: number }[],
  target: SeriesAnnotation["target"],
): SeriesAnnotation[] {
  if (series.length < 4) return [];

  const annotations: SeriesAnnotation[] = [];
  // Ante empates gana la ocurrencia más reciente: decir que el máximo fue en
  // junio cuando julio marca el mismo valor es técnicamente cierto y
  // engañoso al mismo tiempo.
  const max = series.reduce((a, b) => (b.value >= a.value ? b : a));
  const min = series.reduce((a, b) => (b.value <= a.value ? b : a));
  const lastPeriod = series[series.length - 1].period;

  if (max.value - min.value >= 0.2) {
    // Si el extremo cae en el último punto, la etiqueta al final de la línea
    // ya lo dice. Anotarlo otra vez apila dos rótulos en el mismo lugar.
    if (max.period !== lastPeriod) {
      annotations.push({
        period: max.period,
        target,
        value: max.value,
        label: `Máximo de la serie: ${formatPercent(max.value)} en ${formatPeriod(max.period)}`,
        kind: "maximo",
      });
    }
    if (min.period !== lastPeriod) {
      annotations.push({
        period: min.period,
        target,
        value: min.value,
        label: `Mínimo de la serie: ${formatPercent(min.value)} en ${formatPeriod(min.period)}`,
        kind: "minimo",
      });
    }
  }

  let biggest = { period: series[1].period, value: series[1].value, delta: 0 };
  for (let i = 1; i < series.length; i++) {
    const delta = series[i].value - series[i - 1].value;
    if (Math.abs(delta) > Math.abs(biggest.delta)) {
      biggest = { period: series[i].period, value: series[i].value, delta };
    }
  }
  const alreadyMarked = annotations.some((a) => a.period === biggest.period);
  if (!alreadyMarked && Math.abs(biggest.delta) >= 0.2) {
    annotations.push({
      period: biggest.period,
      target,
      value: biggest.value,
      label: `Mayor cambio mensual: ${formatPointsLong(biggest.delta)} en ${formatPeriod(biggest.period)}`,
      kind: "cambio",
    });
  }

  return annotations;
}
