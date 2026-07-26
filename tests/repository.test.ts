import { beforeAll, describe, expect, it } from "vitest";
import { getPriceDataRepository } from "@/lib/repository";
import type { FilterCatalog, LatestSummary } from "@/data/types";

/**
 * El repositorio es el contrato que separa la interfaz de los datos.
 *
 * Estos tests verifican propiedades que cualquier implementación tiene que
 * cumplir —no valores puntuales del mock— para que sigan sirviendo cuando se
 * conecte la fuente real. Las únicas excepciones son las invariantes del
 * escenario simulado, que están agrupadas al final y marcadas como tales.
 */
describe("PriceDataRepository", () => {
  const repository = getPriceDataRepository();
  let catalog: FilterCatalog;
  let summary: LatestSummary;

  beforeAll(async () => {
    catalog = await repository.getCatalog();
    summary = await repository.getLatestSummary();
  });

  describe("catálogo", () => {
    it("cubre las 24 jurisdicciones sin repetir slugs ni códigos", () => {
      expect(catalog.provinces).toHaveLength(24);
      expect(new Set(catalog.provinces.map((p) => p.slug)).size).toBe(24);
      expect(new Set(catalog.provinces.map((p) => p.id)).size).toBe(24);
      expect(new Set(catalog.provinces.map((p) => p.iso)).size).toBe(24);
    });

    it("asigna cada jurisdicción a una región existente", () => {
      const regiones = new Set(catalog.regions.map((r) => r.id));
      for (const province of catalog.provinces) {
        expect(regiones).toContain(province.region);
      }
    });

    it("ordena los períodos del más reciente al más antiguo", () => {
      const ordenados = [...catalog.periods].sort((a, b) => b.localeCompare(a));
      expect(catalog.periods).toEqual(ordenados);
      expect(catalog.periods[0]).toBe(catalog.latestPeriod);
    });
  });

  describe("ranking de categorías", () => {
    it("viene ordenado de mayor a menor y numerado en consecuencia", async () => {
      const ranking = await repository.getCategoryRanking({});
      expect(ranking.length).toBeGreaterThan(0);
      for (let i = 1; i < ranking.length; i++) {
        expect(ranking[i].value).toBeLessThanOrEqual(ranking[i - 1].value);
        expect(ranking[i].rank).toBe(i + 1);
      }
    });

    it("mantiene el nivel coherente con el orden del ranking", async () => {
      const ranking = await repository.getCategoryRanking({});
      const orden = { baja: 0, media: 1, alta: 2 } as const;
      for (let i = 1; i < ranking.length; i++) {
        // Un valor menor nunca puede tener un nivel más alto que uno mayor.
        expect(orden[ranking[i].level]).toBeLessThanOrEqual(orden[ranking[i - 1].level]);
      }
    });

    it("cambia los valores al cambiar la ventana temporal", async () => {
      const mes = await repository.getCategoryRanking({ window: "mes" });
      const anio = await repository.getCategoryRanking({ window: "12m" });
      expect(mes.map((c) => c.value)).not.toEqual(anio.map((c) => c.value));
    });

    it("responde al filtro de jurisdicción", async () => {
      const nacional = await repository.getCategoryRanking({});
      const caba = await repository.getCategoryRanking({ provinceId: "02" });
      expect(caba.map((c) => c.value)).not.toEqual(nacional.map((c) => c.value));
    });
  });

  describe("datos por jurisdicción", () => {
    it("devuelve siempre las 24, con dato o sin dato", async () => {
      const provinces = await repository.getProvinceData({});
      expect(provinces).toHaveLength(24);
    });

    it("devuelve null y nivel vacío donde no hay observaciones suficientes", async () => {
      const provinces = await repository.getProvinceData({ categoryId: "frutas-y-verduras" });
      const sinDatos = provinces.filter((p) => p.confidenceLevel === "insufficient");
      expect(sinDatos.length).toBeGreaterThan(0);
      for (const province of sinDatos) {
        // Nunca se publica un número donde no hay respaldo para publicarlo.
        expect(province.value).toBeNull();
        expect(province.level).toBeNull();
      }
    });

    it("expone la cobertura junto a cada valor publicado", async () => {
      const provinces = await repository.getProvinceData({});
      for (const province of provinces.filter((p) => p.value !== null)) {
        expect(province.observationsCount).toBeGreaterThan(0);
        expect(province.storesCount).toBeGreaterThan(0);
        expect(province.confidenceLevel).not.toBe("insufficient");
      }
    });

    it("cambia el valor devuelto según el indicador elegido", async () => {
      const dispersion = await repository.getProvinceData({ metric: "dispersion" });
      const nivel = await repository.getProvinceData({ metric: "nivelPrecios" });
      expect(dispersion[0].value).not.toBe(nivel[0].value);
      // La dispersión subyacente no cambia: cambia qué se expone como `value`.
      expect(dispersion[0].dispersionIndex).toBe(nivel[0].dispersionIndex);
    });
  });

  describe("serie histórica", () => {
    it("devuelve los períodos en orden cronológico", async () => {
      const series = await repository.getHistoricalSeries({ window: "12m" });
      const periodos = series.points.map((p) => p.period);
      expect([...periodos].sort()).toEqual(periodos);
    });

    it("suma la serie de la categoría cuando hay una elegida", async () => {
      const sinCategoria = await repository.getHistoricalSeries({ window: "6m" });
      const conCategoria = await repository.getHistoricalSeries({
        window: "6m",
        categoryId: "panificados",
      });
      expect(sinCategoria.legend).toHaveLength(1);
      expect(conCategoria.legend).toHaveLength(2);
      expect(conCategoria.points[0].categoria).toBeTypeOf("number");
    });

    it("cubre seis variaciones mensuales cuando la ventana es de seis meses", async () => {
      const series = await repository.getHistoricalSeries({ window: "6m" });
      expect(series.points).toHaveLength(7);
    });

    it("genera una conclusión coherente con el primer y el último punto", async () => {
      const series = await repository.getHistoricalSeries({
        window: "6m",
        categoryId: "panificados",
      });
      const primero = series.points[0].categoria!;
      const ultimo = series.points[series.points.length - 1].categoria!;
      const verbo = ultimo > primero + 0.049 ? "aumentó" : ultimo < primero - 0.049 ? "bajó" : "mantuvo";
      expect(series.insight).toContain(verbo);
      expect(series.insight).toContain("Panificados");
      // La frase habla en puntos porcentuales, nunca en por ciento.
      if (verbo !== "mantuvo") expect(series.insight).toContain("puntos porcentuales");
    });

    it("no anota un extremo que ya está rotulado al final de la línea", async () => {
      const series = await repository.getHistoricalSeries({ window: "6m" });
      const ultimo = series.points[series.points.length - 1].period;
      expect(series.annotations.some((a) => a.period === ultimo)).toBe(false);
    });
  });

  describe("comparador", () => {
    it("respeta el orden pedido y descarta identificadores inexistentes", async () => {
      const rows = await repository.getProvinceComparison(["14", "02", "no-existe"], {});
      expect(rows.map((r) => r.provinceId)).toEqual(["14", "02"]);
    });

    it("devuelve una serie por jurisdicción para el minigráfico", async () => {
      const [row] = await repository.getProvinceComparison(["06"], {});
      expect(row.series.length).toBeGreaterThan(1);
      expect(row.categories).toHaveLength(7);
      expect(row.shortName).toBe("Buenos Aires");
    });
  });

  describe("cobertura y metadatos", () => {
    it("informa una cobertura por jurisdicción consistente con el catálogo", async () => {
      const coverage = await repository.getCoverage();
      expect(coverage.byProvince).toHaveLength(24);
      expect(coverage.provincesCount).toBe(24);
      expect(coverage.periodsCount).toBeGreaterThan(1);
      expect(coverage.firstPeriod < coverage.lastPeriod).toBe(true);
    });

    it("marca explícitamente que los datos son de demostración", async () => {
      const [coverage, metadata, reports] = await Promise.all([
        repository.getCoverage(),
        repository.getMetadata(),
        repository.getReports(),
      ]);
      expect(coverage.isDemoData).toBe(true);
      expect(metadata.isDemoData).toBe(true);
      expect(summary.isDemoData).toBe(true);
      expect(reports.every((r) => r.isDemoData)).toBe(true);
    });

    it("no publica una licencia ni un contacto inventados", async () => {
      const metadata = await repository.getMetadata();
      expect(metadata.license).toContain("PENDIENTE");
    });

    it("devuelve null para un informe que no existe", async () => {
      expect(await repository.getReport("1999-01")).toBeNull();
      expect(await repository.getReport("2026-07")).not.toBeNull();
    });

    it("ordena los informes del más reciente al más antiguo", async () => {
      const reports = await repository.getReports();
      const ordenados = [...reports].sort((a, b) => b.period.localeCompare(a.period));
      expect(reports).toEqual(ordenados);
    });
  });

  describe("resumen del período", () => {
    it("acompaña cada cifra destacada con su interpretación", () => {
      expect(summary.highlights).toHaveLength(3);
      for (const highlight of summary.highlights) {
        expect(highlight.value.length).toBeGreaterThan(0);
        expect(highlight.interpretation.length).toBeGreaterThan(20);
        expect(highlight.headline).toMatch(/\.$/);
      }
    });

    it("calcula la brecha como la distancia entre los extremos del ranking", () => {
      expect(summary.spread).toBeCloseTo(summary.topCategory.value - summary.bottomCategory.value, 5);
      expect(summary.topCategory.rank).toBe(1);
      expect(summary.bottomCategory.rank).toBe(summary.categories.length);
    });

    it("deja el promedio nacional entre el mínimo y el máximo del ranking", () => {
      expect(summary.nationalDispersion).toBeLessThanOrEqual(summary.topCategory.value);
      expect(summary.nationalDispersion).toBeGreaterThanOrEqual(summary.bottomCategory.value);
    });
  });

  /**
   * Invariantes del escenario simulado.
   *
   * A diferencia de todo lo anterior, estos valores SÍ son propios del mock.
   * Están acá para que, si alguien toca el generador, se entere de que rompió
   * los titulares que muestra la portada en lugar de descubrirlo en producción.
   */
  describe("escenario de demostración", () => {
    it("mantiene los valores que citan la portada y los informes", () => {
      expect(summary.period).toBe("2026-07");
      expect(summary.topCategory.categoryName).toBe("Panificados");
      expect(summary.topCategory.value).toBe(3.8);
      expect(summary.bottomCategory.categoryName).toBe("Frutas y verduras");
      expect(summary.bottomCategory.value).toBe(2.5);
      expect(summary.spread).toBe(1.3);
      expect(summary.nationalDispersion).toBe(3);
    });

    it("deja Higiene y limpieza por encima del promedio nacional", () => {
      const higiene = summary.categories.find((c) => c.categoryId === "higiene-y-limpieza")!;
      expect(higiene.value).toBeGreaterThan(summary.nationalDispersion);
      expect(higiene.value).toBe(3.4);
    });

    it("es determinístico entre ejecuciones", async () => {
      const otra = await repository.getLatestSummary();
      expect(otra.categories.map((c) => c.value)).toEqual(
        summary.categories.map((c) => c.value),
      );
    });
  });
});
