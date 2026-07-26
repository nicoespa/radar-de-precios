/**
 * Estado del explorador y su representación en la URL.
 *
 * La URL es la única fuente de verdad de los filtros. Eso da tres cosas
 * gratis: cualquier vista se comparte con copiar y pegar, el botón «atrás»
 * deshace un filtro, y la página se puede renderizar en el servidor sin
 * esperar a que corra JavaScript.
 *
 * Los nombres de los parámetros están en español porque la URL es parte de la
 * interfaz: `/explorar?periodo=2026-07&categoria=panificados&provincia=cordoba`
 * se entiende leyéndola.
 */
import type {
  FilterCatalog,
  MetricId,
  Period,
  PriceFilters,
  RegionId,
  TimeWindow,
} from "@/data/types";

export type ExplorerView = "mapa" | "ranking" | "evolucion";

export type ExplorerState = {
  period: Period;
  window: TimeWindow;
  provinceSlug: string | null;
  regionId: RegionId | null;
  categoryId: string | null;
  metric: MetricId;
  view: ExplorerView;
  /** Slugs de las jurisdicciones en el comparador. */
  compare: string[];
};

export const PARAM = {
  period: "periodo",
  window: "ventana",
  province: "provincia",
  region: "region",
  category: "categoria",
  metric: "indicador",
  view: "vista",
  compare: "comparar",
} as const;

const VIEWS: ExplorerView[] = ["mapa", "ranking", "evolucion"];
const WINDOWS: TimeWindow[] = ["mes", "6m", "12m"];

export const VIEW_LABELS: Record<ExplorerView, string> = {
  mapa: "Mapa",
  ranking: "Ranking",
  evolucion: "Evolución",
};

export function defaultExplorerState(catalog: FilterCatalog): ExplorerState {
  return {
    period: catalog.latestPeriod,
    window: "mes",
    provinceSlug: null,
    regionId: null,
    categoryId: null,
    metric: "dispersion",
    view: "mapa",
    compare: [],
  };
}

/** Lee el estado desde los parámetros de la URL, descartando valores inválidos. */
export function parseExplorerState(
  params: Record<string, string | string[] | undefined>,
  catalog: FilterCatalog,
): ExplorerState {
  const defaults = defaultExplorerState(catalog);
  const read = (key: string): string | undefined => {
    const value = params[key];
    return Array.isArray(value) ? value[0] : value;
  };

  const period = read(PARAM.period);
  const window = read(PARAM.window) as TimeWindow | undefined;
  const provinceSlug = read(PARAM.province);
  const regionId = read(PARAM.region) as RegionId | undefined;
  const categoryId = read(PARAM.category);
  const metric = read(PARAM.metric) as MetricId | undefined;
  const view = read(PARAM.view) as ExplorerView | undefined;
  const compare = (read(PARAM.compare) ?? "")
    .split(",")
    .map((slug) => slug.trim())
    .filter((slug) => catalog.provinces.some((p) => p.slug === slug))
    .slice(0, 3);

  return {
    period: period && catalog.periods.includes(period) ? period : defaults.period,
    window: window && WINDOWS.includes(window) ? window : defaults.window,
    provinceSlug:
      provinceSlug && catalog.provinces.some((p) => p.slug === provinceSlug)
        ? provinceSlug
        : defaults.provinceSlug,
    regionId:
      regionId && catalog.regions.some((r) => r.id === regionId) ? regionId : defaults.regionId,
    categoryId:
      categoryId && catalog.categories.some((c) => c.id === categoryId)
        ? categoryId
        : defaults.categoryId,
    metric:
      metric && catalog.metrics.some((m) => m.id === metric) ? metric : defaults.metric,
    view: view && VIEWS.includes(view) ? view : defaults.view,
    compare,
  };
}

/**
 * Serializa el estado omitiendo los valores por defecto.
 * Una URL sin filtros aplicados queda limpia, y no `?vista=mapa&ventana=mes&…`.
 */
export function toSearchParams(state: ExplorerState, catalog: FilterCatalog): URLSearchParams {
  const defaults = defaultExplorerState(catalog);
  const params = new URLSearchParams();
  if (state.period !== defaults.period) params.set(PARAM.period, state.period);
  if (state.window !== defaults.window) params.set(PARAM.window, state.window);
  if (state.provinceSlug) params.set(PARAM.province, state.provinceSlug);
  if (state.regionId) params.set(PARAM.region, state.regionId);
  if (state.categoryId) params.set(PARAM.category, state.categoryId);
  if (state.metric !== defaults.metric) params.set(PARAM.metric, state.metric);
  if (state.view !== defaults.view) params.set(PARAM.view, state.view);
  if (state.compare.length) params.set(PARAM.compare, state.compare.join(","));
  return params;
}

export function buildExplorerHref(state: ExplorerState, catalog: FilterCatalog): string {
  const query = toSearchParams(state, catalog).toString();
  return query ? `/explorar?${query}` : "/explorar";
}

/** Traduce el estado del explorador al contrato del repositorio. */
export function toPriceFilters(state: ExplorerState, catalog: FilterCatalog): PriceFilters {
  const province = catalog.provinces.find((p) => p.slug === state.provinceSlug);
  return {
    period: state.period,
    window: state.window,
    provinceId: province?.id,
    regionId: state.regionId ?? undefined,
    categoryId: state.categoryId ?? undefined,
    metric: state.metric,
  };
}

/** ¿Hay algún filtro distinto del estado inicial? Controla el botón de reset. */
export function hasActiveFilters(state: ExplorerState, catalog: FilterCatalog): boolean {
  const defaults = defaultExplorerState(catalog);
  return (
    state.period !== defaults.period ||
    state.window !== defaults.window ||
    state.provinceSlug !== null ||
    state.regionId !== null ||
    state.categoryId !== null ||
    state.metric !== defaults.metric ||
    state.compare.length > 0
  );
}

/** Cantidad de filtros activos, para el contador del drawer en teléfono. */
export function countActiveFilters(state: ExplorerState, catalog: FilterCatalog): number {
  const defaults = defaultExplorerState(catalog);
  let count = 0;
  if (state.period !== defaults.period) count++;
  if (state.window !== defaults.window) count++;
  if (state.provinceSlug) count++;
  if (state.regionId) count++;
  if (state.categoryId) count++;
  if (state.metric !== defaults.metric) count++;
  return count;
}
