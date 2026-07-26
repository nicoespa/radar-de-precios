import type {
  CategoryRecord,
  CoverageSummary,
  DatasetMetadata,
  FilterCatalog,
  GlossaryTerm,
  HistoricalSeries,
  LatestSummary,
  PriceFilters,
  ProvinceComparisonRow,
  ProvinceRecord,
  Report,
} from "@/data/types";

/**
 * Contrato de acceso a datos del Índice de Competencia de Precios.
 *
 * **Ningún componente importa `src/data/` directamente.** Todo pasa por acá.
 * Esa es la única regla que hace que reemplazar los datos simulados por la
 * fuente real sea un cambio de una línea en `src/lib/repository/index.ts`.
 *
 * Todos los métodos son asincrónicos aunque la implementación mock resuelva de
 * inmediato: así la interfaz ya está escrita para una fuente que tarda, y las
 * pantallas de carga son reales y no decorativas.
 */
export interface PriceDataRepository {
  /** Opciones disponibles para los controles de filtrado. */
  getCatalog(): Promise<FilterCatalog>;

  /** Resumen del último período publicado: titulares, ranking y contexto. */
  getLatestSummary(): Promise<LatestSummary>;

  /** Una fila por jurisdicción, con el indicador pedido en los filtros. */
  getProvinceData(filters: PriceFilters): Promise<ProvinceRecord[]>;

  /** Ranking de categorías para el recorte pedido. */
  getCategoryRanking(filters: PriceFilters): Promise<CategoryRecord[]>;

  /** Serie mensual con anotaciones editoriales y una conclusión generada. */
  getHistoricalSeries(filters: PriceFilters): Promise<HistoricalSeries>;

  /** Comparación lado a lado de hasta tres jurisdicciones. */
  getProvinceComparison(
    provinceIds: string[],
    filters: PriceFilters,
  ): Promise<ProvinceComparisonRow[]>;

  /** Cobertura del dataset: qué hay, de cuándo y con cuánto respaldo. */
  getCoverage(): Promise<CoverageSummary>;

  /** Archivo de informes mensuales, del más reciente al más antiguo. */
  getReports(): Promise<Report[]>;

  /** Un informe puntual, o `null` si no existe. */
  getReport(slug: string): Promise<Report | null>;

  /** Metadatos de la fuente, licencia y diccionario de variables. */
  getMetadata(): Promise<DatasetMetadata>;

  /** Glosario de términos que la interfaz explica en contexto. */
  getGlossary(): Promise<GlossaryTerm[]>;
}
