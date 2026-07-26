import { beforeAll, describe, expect, it } from "vitest";
import { getPriceDataRepository } from "@/lib/repository";
import {
  buildExplorerHref,
  countActiveFilters,
  defaultExplorerState,
  hasActiveFilters,
  parseExplorerState,
  toPriceFilters,
  toSearchParams,
  type ExplorerState,
} from "@/lib/filters";
import type { FilterCatalog } from "@/data/types";

/**
 * La URL es la única fuente de verdad de los filtros. Si el ida y vuelta entre
 * estado y query string pierde información, dos personas que abren el mismo
 * enlace ven cosas distintas.
 */
describe("estado del explorador en la URL", () => {
  const repository = getPriceDataRepository();
  let catalog: FilterCatalog;

  beforeAll(async () => {
    catalog = await repository.getCatalog();
  });

  const parseFromQuery = (query: string) =>
    parseExplorerState(Object.fromEntries(new URLSearchParams(query)), catalog);

  it("lee el ejemplo del enlace compartible", () => {
    const state = parseFromQuery("periodo=2026-05&categoria=panificados&provincia=cordoba");
    expect(state.period).toBe("2026-05");
    expect(state.categoryId).toBe("panificados");
    expect(state.provinceSlug).toBe("cordoba");
  });

  it("hace ida y vuelta sin perder nada", () => {
    const original: ExplorerState = {
      period: "2026-03",
      window: "6m",
      provinceSlug: "mendoza",
      regionId: null,
      categoryId: "lacteos",
      metric: "diferenciaNacional",
      view: "evolucion",
      compare: ["caba", "cordoba"],
    };
    const query = toSearchParams(original, catalog).toString();
    expect(parseFromQuery(query)).toEqual(original);
  });

  it("omite los valores por defecto para que la URL quede limpia", () => {
    const query = toSearchParams(defaultExplorerState(catalog), catalog).toString();
    expect(query).toBe("");
    expect(buildExplorerHref(defaultExplorerState(catalog), catalog)).toBe("/explorar");
  });

  describe("entradas inválidas", () => {
    it("descarta un período que no existe en la serie", () => {
      expect(parseFromQuery("periodo=1899-01").period).toBe(catalog.latestPeriod);
    });

    it("descarta una provincia, categoría o región inexistente", () => {
      const state = parseFromQuery("provincia=narnia&categoria=hobbits&region=mordor");
      expect(state.provinceSlug).toBeNull();
      expect(state.categoryId).toBeNull();
      expect(state.regionId).toBeNull();
    });

    it("cae al indicador y la vista por defecto ante valores desconocidos", () => {
      const state = parseFromQuery("indicador=cualquiera&vista=galaxia&ventana=siglo");
      expect(state.metric).toBe("dispersion");
      expect(state.view).toBe("mapa");
      expect(state.window).toBe("mes");
    });

    it("no explota con parámetros repetidos", () => {
      const state = parseExplorerState(
        { categoria: ["panificados", "lacteos"] },
        catalog,
      );
      expect(state.categoryId).toBe("panificados");
    });

    it("limita el comparador a tres jurisdicciones y filtra las inválidas", () => {
      const state = parseFromQuery("comparar=caba,cordoba,inexistente,mendoza,salta");
      expect(state.compare).toEqual(["caba", "cordoba", "mendoza"]);
    });
  });

  describe("detección de filtros activos", () => {
    it("no marca nada activo en el estado inicial", () => {
      const state = defaultExplorerState(catalog);
      expect(hasActiveFilters(state, catalog)).toBe(false);
      expect(countActiveFilters(state, catalog)).toBe(0);
    });

    it("cuenta cada filtro aplicado", () => {
      const state = parseFromQuery("categoria=carnes&provincia=salta&ventana=6m");
      expect(hasActiveFilters(state, catalog)).toBe(true);
      expect(countActiveFilters(state, catalog)).toBe(3);
    });

    it("no cuenta la vista como filtro: no cambia qué datos se ven", () => {
      const state = parseFromQuery("vista=ranking");
      expect(countActiveFilters(state, catalog)).toBe(0);
    });
  });

  it("traduce el slug de la URL al código INDEC que espera el repositorio", () => {
    const state = parseFromQuery("provincia=cordoba");
    expect(toPriceFilters(state, catalog).provinceId).toBe("14");
  });
});
