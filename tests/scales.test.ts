import { describe, expect, it } from "vitest";
import {
  buildDivergingScale,
  buildSequentialScale,
  DIVERGING_RAMP_HEX,
  LEGEND_COPY,
  SEQUENTIAL_RAMP_HEX,
} from "@/lib/viz/scales";

/** Luminancia relativa según WCAG, para verificar la rampa de color. */
function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe("escalas de color", () => {
  describe("rampa secuencial", () => {
    it("es monótona en luminancia, así sobrevive al blanco y negro", () => {
      const luminancias = SEQUENTIAL_RAMP_HEX.map(luminance);
      for (let i = 1; i < luminancias.length; i++) {
        expect(luminancias[i]).toBeLessThan(luminancias[i - 1]);
      }
    });

    it("distingue escalones contiguos con contraste suficiente", () => {
      for (let i = 1; i < SEQUENTIAL_RAMP_HEX.length; i++) {
        expect(contrast(SEQUENTIAL_RAMP_HEX[i - 1], SEQUENTIAL_RAMP_HEX[i])).toBeGreaterThan(1.2);
      }
    });

    it("elige un color de texto que cumple AA sobre cada relleno", () => {
      const scale = buildSequentialScale([2.4, 3.8]);
      for (const bin of scale.bins) {
        expect(contrast(bin.ink, bin.color)).toBeGreaterThanOrEqual(4.5);
      }
    });

    it("cubre todo el dominio observado", () => {
      const valores = [2.4, 2.8, 3.1, 3.8];
      const scale = buildSequentialScale(valores);
      expect(scale.domain[0]).toBeLessThanOrEqual(Math.min(...valores));
      expect(scale.domain[1]).toBeGreaterThanOrEqual(Math.max(...valores));
    });

    it("asigna escalones crecientes a valores crecientes", () => {
      const scale = buildSequentialScale([2.4, 2.8, 3.1, 3.8]);
      const bins = [2.4, 2.8, 3.1, 3.8].map((v) => scale.binFor(v)!);
      for (let i = 1; i < bins.length; i++) {
        expect(bins[i]).toBeGreaterThanOrEqual(bins[i - 1]);
      }
    });

    it("no se rompe cuando todos los valores son iguales", () => {
      const scale = buildSequentialScale([3, 3, 3]);
      expect(scale.domain[1]).toBeGreaterThan(scale.domain[0]);
      expect(scale.binFor(3)).not.toBeNull();
    });

    it("no colorea lo que no tiene dato", () => {
      const scale = buildSequentialScale([2.4, 3.8]);
      expect(scale.binFor(null)).toBeNull();
      expect(scale.colorFor(null)).toContain("marfil");
      expect(scale.colorFor(null)).not.toBe(scale.colorFor(2.4));
    });
  });

  describe("rampa divergente", () => {
    it("es simétrica alrededor del centro", () => {
      const scale = buildDivergingScale([-0.7, 0.3]);
      expect(scale.domain[0]).toBeCloseTo(-scale.domain[1], 5);
    });

    it("respeta un centro distinto de cero", () => {
      const scale = buildDivergingScale([94, 112], 100);
      expect((scale.domain[0] + scale.domain[1]) / 2).toBeCloseTo(100, 5);
    });

    it("manda valores opuestos a extremos opuestos de la rampa", () => {
      const scale = buildDivergingScale([-0.5, 0.5]);
      expect(scale.binFor(-0.5)).toBe(0);
      expect(scale.binFor(0.5)).toBe(DIVERGING_RAMP_HEX.length - 1);
    });
  });

  describe("leyenda", () => {
    it("explica cada indicador en lenguaje cotidiano", () => {
      for (const [id, copy] of Object.entries(LEGEND_COPY)) {
        expect(copy.title.length, id).toBeGreaterThan(0);
        expect(copy.help.length, id).toBeGreaterThan(30);
      }
    });

    it("no nombra el verde ni el rojo como código de lectura", () => {
      const textos = Object.values(LEGEND_COPY)
        .map((c) => c.help)
        .join(" ")
        .toLowerCase();
      expect(textos).not.toContain("verde");
      expect(textos).not.toContain("rojo");
    });
  });
});
