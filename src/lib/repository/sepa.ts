/**
 * Repositorio sobre los datos reales de SEPA.
 *
 * Lee `data/procesado/mensual.json`, que produce `npm run sepa` a partir de
 * los volcados diarios del dataset «Precios Claros - Base SEPA»
 * (docs/FUENTE-SEPA.md). Toda la agregación de pantallas la hereda de la
 * clase base: lo único que cambia es el origen de los registros y los
 * informes, que acá se generan a partir de los datos en lugar de escribirse
 * a mano.
 *
 * Este módulo usa el sistema de archivos: sólo puede importarse del lado del
 * servidor. Por eso `labels.ts` existe aparte, para los componentes cliente.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { CATEGORIES_BY_ID } from "@/data/categories";
import { DATASET_METADATA } from "@/data/metadata";
import { PROVINCES_BY_ID } from "@/data/provinces";
import type {
  ConfidenceLevel,
  DatasetMetadata,
  Period,
  PriceIndexRecord,
  Report,
} from "@/data/types";
import { formatPercent, formatPeriodCapitalized } from "@/lib/format";
import { MockPriceDataRepository, type RepositoryDataset } from "./mock";

const PROCESSED_FILE = path.join(process.cwd(), "data", "procesado", "mensual.json");

type ProcessedFile = {
  generadoEl: string;
  dias: string[];
  ultimoDia: string;
  periodos: Period[];
  registros: {
    period: Period;
    provinceId: string;
    categoryId: string;
    dispersionIndex: number | null;
    averagePriceIndex: number | null;
    storesCount: number;
    productsCount: number;
    observationsCount: number;
    confidenceLevel: ConfidenceLevel;
  }[];
};

function loadDataset(): RepositoryDataset {
  const parsed = JSON.parse(readFileSync(PROCESSED_FILE, "utf8")) as ProcessedFile;
  if (!parsed.registros?.length || !parsed.periodos?.length) {
    throw new Error(`${PROCESSED_FILE} no tiene registros procesados`);
  }

  const records: PriceIndexRecord[] = [];
  for (const row of parsed.registros) {
    const province = PROVINCES_BY_ID.get(row.provinceId);
    const category = CATEGORIES_BY_ID.get(row.categoryId);
    if (!province || !category) continue;
    records.push({
      period: row.period,
      provinceId: province.id,
      provinceName: province.name,
      region: province.region,
      categoryId: category.id,
      categoryName: category.name,
      dispersionIndex: row.dispersionIndex ?? Number.NaN,
      // La base recalcula las comparaciones a partir de los agregados; estos
      // dos campos del registro crudo no se leen en ninguna vista.
      nationalDifference: 0,
      monthlyChange: 0,
      averagePriceIndex: row.averagePriceIndex ?? undefined,
      storesCount: row.storesCount,
      productsCount: row.productsCount,
      observationsCount: row.observationsCount,
      confidenceLevel: row.dispersionIndex === null ? "insufficient" : row.confidenceLevel,
    });
  }

  const periods = [...parsed.periodos].sort();
  const lastUpdated = parsed.ultimoDia;
  const nextUpdate = nextDay(parsed.ultimoDia);

  return {
    records,
    periods,
    latestPeriod: periods[periods.length - 1],
    lastUpdated,
    nextUpdate,
    isDemoData: false,
    reports: [],
  };
}

function nextDay(iso: string): string {
  const date = new Date(`${iso}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

export class SepaPriceDataRepository extends MockPriceDataRepository {
  private generatedReports: Promise<Report[]> | null = null;

  constructor() {
    super(loadDataset());
  }

  /**
   * Informes generados a partir de los datos. El archivo mensual editorial
   * (hallazgo, contexto, redacción) es del Centro; mientras no exista, se
   * publica un resumen automático honesto por período.
   */
  async getReports(): Promise<Report[]> {
    if (!this.generatedReports) {
      this.generatedReports = Promise.all(
        [...this.periods].reverse().map((period) => this.buildReport(period)),
      );
    }
    return this.generatedReports;
  }

  async getReport(slug: string): Promise<Report | null> {
    const reports = await this.getReports();
    return reports.find((r) => r.slug === slug) ?? null;
  }

  private async buildReport(period: Period): Promise<Report> {
    const ranking = await this.getCategoryRanking({ period, window: "mes" });
    const top = ranking[0];
    const bottom = ranking[ranking.length - 1];
    const mes = formatPeriodCapitalized(period);

    return {
      slug: period,
      period,
      title: `${mes}: ${top.categoryName} encabezó la dispersión de precios`,
      finding: `${top.categoryName} registró ${formatPercent(top.value)} de dispersión de precios, el valor más alto entre las ${ranking.length} categorías de la canasta.`,
      summary: `En el otro extremo, ${bottom.categoryName} mostró los precios más parecidos entre comercios, con ${formatPercent(bottom.value)}. Resumen generado automáticamente a partir de los datos del período.`,
      publishedAt: this.lastUpdated,
      keyPoints: ranking
        .slice(0, 3)
        .map(
          (c) =>
            `${c.categoryName}: ${formatPercent(c.value)} de dispersión (puesto ${c.rank} de ${ranking.length}).`,
        ),
      isDemoData: false,
    };
  }

  async getMetadata(): Promise<DatasetMetadata> {
    return {
      ...DATASET_METADATA,
      updateFrequency:
        "Diaria: el pipeline incorpora el volcado abierto de SEPA de cada día y el índice se agrega por mes calendario",
      lastUpdated: this.lastUpdated,
      nextUpdate: this.nextUpdate,
      isDemoData: false,
    };
  }
}
