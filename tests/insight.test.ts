import { beforeAll, describe, expect, it } from "vitest";
import { getPriceDataRepository } from "@/lib/repository";
import { describeMap, describeSelection, describeYourProvince } from "@/lib/insight";
import { defaultExplorerState, parseExplorerState } from "@/lib/filters";
import type { FilterCatalog } from "@/data/types";

/**
 * La oración generada es lo primero que se lee en el explorador. Tiene que ser
 * gramatical, cierta y estar escrita con el vocabulario que el producto
 * decidió usar.
 */
describe("oración dinámica", () => {
  const repository = getPriceDataRepository();
  let catalog: FilterCatalog;

  beforeAll(async () => {
    catalog = await repository.getCatalog();
  });

  async function frase(query: string) {
    const state = parseExplorerState(Object.fromEntries(new URLSearchParams(query)), catalog);
    const [ranking, provinces] = await Promise.all([
      repository.getCategoryRanking({
        period: state.period,
        window: state.window,
        provinceId: catalog.provinces.find((p) => p.slug === state.provinceSlug)?.id,
        regionId: state.regionId ?? undefined,
      }),
      repository.getProvinceData({ period: state.period, categoryId: state.categoryId ?? undefined }),
    ]);
    return describeSelection({ state, catalog, ranking, provinces });
  }

  it("nombra el mes, la categoría líder y el valor cuando no hay filtros", async () => {
    const texto = await frase("");
    expect(texto).toContain("julio de 2026");
    expect(texto).toContain("Panificados");
    expect(texto).toContain("3,8%");
    expect(texto).toContain("en todo el país");
  });

  it("menciona la región cuando hay una elegida", async () => {
    const texto = await frase("region=centro");
    expect(texto).toContain("en la región Centro");
  });

  it("habla de la jurisdicción cuando se elige una sin categoría", async () => {
    const texto = await frase("provincia=cordoba");
    expect(texto).toContain("Córdoba");
    expect(texto).toMatch(/promedio nacional/);
  });

  it("adapta la introducción a la ventana temporal", async () => {
    expect(await frase("ventana=6m")).toContain("En los seis meses hasta");
    expect(await frase("ventana=12m")).toContain("En los doce meses hasta");
  });

  it("avisa cuando la combinación no tiene observaciones suficientes", async () => {
    const texto = await frase("provincia=tierra-del-fuego&categoria=frutas-y-verduras");
    expect(texto).toContain("no hay observaciones suficientes");
  });

  it("no usa el vocabulario que el producto descartó", async () => {
    const textos = await Promise.all([
      frase(""),
      frase("region=centro"),
      frase("provincia=cordoba"),
      frase("categoria=carnes"),
    ]);
    for (const texto of textos.map((t) => t.toLowerCase())) {
      expect(texto).not.toContain("ahorr");
      expect(texto).not.toContain("más barato");
      expect(texto).not.toContain("ganador");
      expect(texto).not.toContain("competencia alta");
    }
  });

  it("termina en punto y empieza en mayúscula", async () => {
    for (const query of ["", "region=noa", "provincia=salta", "categoria=bebidas"]) {
      const texto = await frase(query);
      expect(texto).toMatch(/^[A-ZÁÉÍÓÚÑ]/);
      expect(texto).toMatch(/\.$/);
    }
  });
});

describe("descripción textual del mapa", () => {
  const repository = getPriceDataRepository();

  it("resume la estructura, no sólo la existencia del gráfico", async () => {
    const provinces = await repository.getProvinceData({});
    const texto = describeMap(provinces, "Dispersión de precios");
    expect(texto).toContain("24 jurisdicciones");
    expect(texto).toContain("Los valores más altos");
    expect(texto).toContain("Los más bajos");
  });

  it("enumera las jurisdicciones sin dato suficiente", async () => {
    const provinces = await repository.getProvinceData({ categoryId: "frutas-y-verduras" });
    const texto = describeMap(provinces, "Dispersión de precios");
    expect(texto).toContain("Sin observaciones suficientes");
    expect(texto).toContain("Tierra del Fuego");
  });
});

describe("resumen de tu provincia", () => {
  const repository = getPriceDataRepository();

  it("nombra la jurisdicción, el valor y la relación con el promedio nacional", async () => {
    const [row] = await repository.getProvinceComparison(["14"], {});
    const texto = describeYourProvince(row, "2026-07");
    expect(texto).toMatch(/^En julio de 2026, Córdoba registró \d+,\d% de dispersión de precios/);
    expect(texto).toContain("promedio nacional");
    expect(texto).toMatch(/\.$/);
  });

  it("menciona la categoría donde más conviene comparar", async () => {
    const [row] = await repository.getProvinceComparison(["02"], {});
    const texto = describeYourProvince(row, "2026-07");
    expect(texto).toContain("La categoría con mayor dispersión fue");
    expect(texto).toContain(row.topCategory!.categoryName);
  });

  it("no promete ahorro ni usa vocabulario descartado", async () => {
    const rows = await repository.getProvinceComparison(["02", "14", "58"], {});
    for (const row of rows) {
      const texto = describeYourProvince(row, "2026-07").toLowerCase();
      expect(texto).not.toContain("ahorr");
      expect(texto).not.toContain("más barato");
      expect(texto).not.toContain("competencia");
    }
  });

  it("avisa cuando no hay observaciones suficientes", () => {
    const texto = describeYourProvince(
      {
        provinceName: "Tierra del Fuego",
        dispersionIndex: Number.NaN,
        nationalDifference: Number.NaN,
        topCategory: null,
      },
      "2026-07",
    );
    expect(texto).toContain("no hay observaciones suficientes");
    expect(texto).toContain("Tierra del Fuego");
  });
});

describe("estado inicial", () => {
  it("arranca en el último período disponible", async () => {
    const catalog = await getPriceDataRepository().getCatalog();
    expect(defaultExplorerState(catalog).period).toBe(catalog.latestPeriod);
  });
});
