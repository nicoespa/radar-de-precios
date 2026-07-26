import { describe, expect, it } from "vitest";
import {
  classifyLevel,
  confidenceFromObservations,
  levelThresholds,
  LEVEL_LABELS,
  mean,
  percentileOf,
  quantile,
  round1,
} from "@/lib/stats";

describe("estadística interpretativa", () => {
  describe("cuantiles", () => {
    it("interpola linealmente, como el método 7 de R", () => {
      const sorted = [1, 2, 3, 4];
      expect(quantile(sorted, 0)).toBe(1);
      expect(quantile(sorted, 1)).toBe(4);
      expect(quantile(sorted, 0.5)).toBe(2.5);
      expect(quantile(sorted, 1 / 3)).toBeCloseTo(2, 5);
    });

    it("resuelve los casos degenerados sin romperse", () => {
      expect(quantile([], 0.5)).toBeNaN();
      expect(quantile([7], 0.5)).toBe(7);
    });

    it("acota las probabilidades fuera de rango", () => {
      const sorted = [1, 2, 3];
      expect(quantile(sorted, -1)).toBe(1);
      expect(quantile(sorted, 2)).toBe(3);
    });
  });

  describe("niveles por percentil", () => {
    const serie = [2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 3.0, 3.2, 3.4, 3.8];
    const cortes = levelThresholds(serie);

    it("parte la distribución en tercios", () => {
      expect(cortes.bajo).toBeLessThan(cortes.alto);
      const niveles = serie.map((v) => classifyLevel(v, cortes));
      expect(niveles.filter((n) => n === "baja").length).toBeGreaterThan(0);
      expect(niveles.filter((n) => n === "media").length).toBeGreaterThan(0);
      expect(niveles.filter((n) => n === "alta").length).toBeGreaterThan(0);
    });

    it("es monótona: a mayor valor, nivel igual o más alto", () => {
      const orden = { baja: 0, media: 1, alta: 2 } as const;
      const niveles = serie.map((v) => orden[classifyLevel(v, cortes)]);
      for (let i = 1; i < niveles.length; i++) {
        expect(niveles[i]).toBeGreaterThanOrEqual(niveles[i - 1]);
      }
    });

    it("asigna la misma etiqueta a dos valores iguales", () => {
      expect(classifyLevel(2.6, cortes)).toBe(classifyLevel(2.6, cortes));
    });

    it("no usa la palabra «competencia» en las etiquetas visibles", () => {
      const textos = Object.values(LEVEL_LABELS).join(" ").toLowerCase();
      expect(textos).not.toContain("competencia");
      expect(textos).not.toContain("ahorr");
      expect(textos).not.toContain("barato");
    });
  });

  describe("percentil de un valor", () => {
    it("ubica los extremos donde corresponde", () => {
      const valores = [1, 2, 3, 4, 5];
      expect(percentileOf(valores, 1)).toBeLessThan(0.25);
      expect(percentileOf(valores, 5)).toBeGreaterThan(0.75);
    });

    it("promedia los empates en lugar de romperlos arbitrariamente", () => {
      expect(percentileOf([1, 1, 1, 1], 1)).toBe(0.5);
    });

    it("no falla con una distribución vacía", () => {
      expect(percentileOf([], 3)).toBe(0);
    });
  });

  describe("confianza según cobertura", () => {
    it("crece de forma monótona con las observaciones", () => {
      const orden = { insufficient: 0, low: 1, medium: 2, high: 3 };
      const muestras = [100, 500, 3000, 20000];
      const niveles = muestras.map((n) => orden[confidenceFromObservations(n)]);
      for (let i = 1; i < niveles.length; i++) {
        expect(niveles[i]).toBeGreaterThan(niveles[i - 1]);
      }
    });

    it("marca como insuficiente lo que no llega al mínimo publicable", () => {
      expect(confidenceFromObservations(0)).toBe("insufficient");
      expect(confidenceFromObservations(399)).toBe("insufficient");
      expect(confidenceFromObservations(400)).not.toBe("insufficient");
    });
  });

  it("redondea a la precisión que se publica", () => {
    expect(round1(3.849)).toBe(3.8);
    expect(round1(3.85)).toBe(3.9);
    expect(mean([1, 2, 3])).toBe(2);
  });
});
