/**
 * Tipos del dominio del Índice de Competencia de Precios.
 *
 * Estos tipos describen la forma de los datos que consume la aplicación,
 * independientemente de su origen. Hoy los provee `MockPriceDataRepository`;
 * mañana pueden venir de una API, de CSV procesados o de una base de datos.
 * Si el pipeline real produce otra forma, se adapta en el repositorio, no acá.
 */

/** Período mensual en formato `AAAA-MM`. Ej.: `"2026-07"`. */
export type Period = string;

/** Regionalización geográfica usada para agrupar las 24 jurisdicciones. */
export type RegionId = "centro" | "noa" | "nea" | "cuyo" | "patagonia";

export type Region = {
  id: RegionId;
  name: string;
  /** Nombre extendido, para tooltips y metodología. */
  fullName: string;
};

export type Province = {
  /** Código oficial INDEC de la jurisdicción. Ej.: `"14"` para Córdoba. */
  id: string;
  /** Identificador para URLs. Ej.: `"cordoba"`. */
  slug: string;
  /** ISO 3166-2. Ej.: `"AR-X"`. Vincula con la geometría del mapa. */
  iso: string;
  name: string;
  /** Nombre corto para etiquetas del mapa. */
  shortName: string;
  region: RegionId;
};

export type Category = {
  /** Identificador para URLs. Ej.: `"panificados"`. */
  id: string;
  name: string;
  /** Qué entra en la categoría, en lenguaje cotidiano. */
  description: string;
  /** Ejemplos de productos, para explicar sin tecnicismos. */
  examples: string[];
};

/**
 * Registro base del índice: una combinación de período, jurisdicción y
 * categoría. Es la unidad mínima que produce el pipeline de datos.
 */
export type PriceIndexRecord = {
  period: Period;
  provinceId: string;
  provinceName: string;
  region: RegionId;
  categoryId: string;
  categoryName: string;
  /**
   * Dispersión de precios dentro de la celda, expresada en porcentaje.
   * Es la magnitud que el producto llama «cuánto varían los precios».
   */
  dispersionIndex: number;
  /** Diferencia contra el promedio nacional del mismo período, en pp. */
  nationalDifference: number;
  /** Variación contra el mes anterior, en pp. */
  monthlyChange: number;
  /** Nivel de precios relativo (base 100 = promedio nacional del período). */
  averagePriceIndex?: number;
  storesCount: number;
  productsCount: number;
  observationsCount: number;
  /**
   * Confianza del dato según el volumen de observaciones.
   * `"insufficient"` significa que no se debe publicar un valor.
   */
  confidenceLevel?: ConfidenceLevel;
};

export type ConfidenceLevel = "high" | "medium" | "low" | "insufficient";

/**
 * Nivel interpretativo del índice. Se calcula por percentiles de la serie
 * histórica, no con umbrales fijos. Ver `src/lib/stats.ts`.
 */
export type OpportunityLevel = "alta" | "media" | "baja";

/** Indicador que el usuario puede elegir ver en el mapa y el explorador. */
export type MetricId =
  | "dispersion"
  | "nivelPrecios"
  | "diferenciaNacional"
  | "variacionMensual";

export type MetricDefinition = {
  id: MetricId;
  /** Etiqueta corta para controles. */
  label: string;
  /** Qué mide, en una frase, sin jerga. */
  shortDescription: string;
  /** Unidad para el eje y los valores. */
  unit: "porcentaje" | "puntos" | "indice";
  /** Escala de color apropiada para la naturaleza del indicador. */
  scale: "secuencial" | "divergente";
  /** Si el indicador puede no estar disponible con datos simulados. */
  demoOnly?: boolean;
};

/** Filtros compartidos por todas las vistas y sincronizados con la URL. */
export type PriceFilters = {
  period?: Period;
  /** Rango de períodos hacia atrás desde `period`. */
  window?: TimeWindow;
  provinceId?: string;
  regionId?: RegionId;
  categoryId?: string;
  metric?: MetricId;
};

export type TimeWindow = "mes" | "6m" | "12m";

/* ------------------------------------------------------------------------ */
/* DTOs que consumen las vistas                                              */
/* ------------------------------------------------------------------------ */

export type CategoryRecord = {
  categoryId: string;
  categoryName: string;
  description: string;
  examples: string[];
  /** Valor del indicador para el recorte pedido. */
  value: number;
  /** Posición en el ranking, empezando en 1. */
  rank: number;
  level: OpportunityLevel;
  /** Percentil del valor dentro de la serie histórica, entre 0 y 1. */
  percentile: number;
  monthlyChange: number;
  nationalDifference: number;
  storesCount: number;
  productsCount: number;
  observationsCount: number;
  confidenceLevel: ConfidenceLevel;
};

export type ProvinceRecord = {
  provinceId: string;
  provinceSlug: string;
  provinceName: string;
  shortName: string;
  iso: string;
  region: RegionId;
  regionName: string;
  period: Period;
  /** Valor del indicador pedido en los filtros. */
  value: number | null;
  dispersionIndex: number;
  averagePriceIndex: number;
  nationalDifference: number;
  monthlyChange: number;
  level: OpportunityLevel | null;
  /** Categoría con mayor dispersión dentro de la provincia. */
  topCategory: { categoryId: string; categoryName: string; value: number } | null;
  storesCount: number;
  productsCount: number;
  observationsCount: number;
  confidenceLevel: ConfidenceLevel;
  updatedAt: string;
};

export type TimeSeriesPoint = {
  period: Period;
  /** Promedio nacional del indicador en ese período. */
  nacional: number;
  /** Serie de la categoría seleccionada, si hay una. */
  categoria?: number;
  /** Serie de la provincia seleccionada, si hay una. */
  provincia?: number;
};

export type SeriesAnnotation = {
  period: Period;
  /** A qué serie se ancla la anotación. */
  target: "nacional" | "categoria" | "provincia";
  value: number;
  label: string;
  kind: "maximo" | "minimo" | "cambio";
};

export type HistoricalSeries = {
  points: TimeSeriesPoint[];
  annotations: SeriesAnnotation[];
  /** Etiquetas de cada serie presente, para leyenda y tabla accesible. */
  legend: { key: "nacional" | "categoria" | "provincia"; label: string }[];
  /** Frase generada a partir de la serie. */
  insight: string;
};

export type Highlight = {
  id: string;
  /** Conclusión en una oración, sin jerga. */
  headline: string;
  /** Cifra destacada ya formateada. */
  value: string;
  /** Qué significa esa cifra. Siempre acompaña al número. */
  interpretation: string;
  /** Términos que este texto usa y conviene explicar. */
  glossary: GlossaryTermId[];
  href?: string;
};

export type GlossaryTermId =
  | "dispersion"
  | "promedio-nacional"
  | "puntos-porcentuales"
  | "percentil"
  | "cobertura"
  | "sepa";

export type GlossaryTerm = {
  id: GlossaryTermId;
  term: string;
  /** Definición corta, para tooltip. */
  short: string;
  /** Definición extendida, para la página de metodología. */
  long: string;
};

export type LatestSummary = {
  period: Period;
  updatedAt: string;
  /** Promedio nacional de dispersión del período. */
  nationalDispersion: number;
  nationalMonthlyChange: number;
  /** Ranking completo de categorías del último mes. */
  categories: CategoryRecord[];
  highlights: Highlight[];
  /** Distancia entre la categoría de mayor y menor dispersión, en pp. */
  spread: number;
  topCategory: CategoryRecord;
  bottomCategory: CategoryRecord;
  /** Serie corta para la visualización del hero. */
  sparkline: { period: Period; value: number }[];
  isDemoData: boolean;
};

export type CoverageSummary = {
  period: Period;
  updatedAt: string;
  /** Rango de la serie disponible. */
  firstPeriod: Period;
  lastPeriod: Period;
  periodsCount: number;
  observationsCount: number;
  productsCount: number;
  storesCount: number;
  provincesCount: number;
  categoriesCount: number;
  isDemoData: boolean;
  /** Cobertura desagregada por provincia. */
  byProvince: {
    provinceId: string;
    provinceName: string;
    region: RegionId;
    storesCount: number;
    productsCount: number;
    observationsCount: number;
    confidenceLevel: ConfidenceLevel;
  }[];
};

export type Report = {
  slug: string;
  period: Period;
  title: string;
  /** Hallazgo principal del mes, en una oración. */
  finding: string;
  /** Bajada editorial de dos o tres oraciones. */
  summary: string;
  publishedAt: string;
  /** Puntos destacados del informe. */
  keyPoints: string[];
  isDemoData: boolean;
};

export type DatasetMetadata = {
  sourceName: string;
  sourceFullName: string;
  sourceUrl: string;
  /** Licencia con la que la fuente publica el dataset original. */
  sourceLicense: string;
  license: string;
  licenseUrl?: string;
  updateFrequency: string;
  lastUpdated: string;
  nextUpdate: string;
  isDemoData: boolean;
  /** Diccionario de variables del dataset publicado. */
  dictionary: {
    field: string;
    type: string;
    description: string;
    example: string;
  }[];
};

/** Catálogo que alimenta los controles de filtrado. */
export type FilterCatalog = {
  periods: Period[];
  provinces: Province[];
  regions: Region[];
  categories: Category[];
  metrics: MetricDefinition[];
  latestPeriod: Period;
};

export type ProvinceComparisonRow = {
  provinceId: string;
  provinceName: string;
  shortName: string;
  region: RegionId;
  regionName: string;
  dispersionIndex: number;
  nationalDifference: number;
  monthlyChange: number;
  level: OpportunityLevel;
  topCategory: { categoryId: string; categoryName: string; value: number } | null;
  categories: { categoryId: string; categoryName: string; value: number }[];
  series: { period: Period; value: number }[];
  storesCount: number;
  productsCount: number;
  observationsCount: number;
  confidenceLevel: ConfidenceLevel;
};
