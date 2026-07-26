import { describe, expect, it } from "vitest";
import {
  changeVerb,
  formatCompact,
  formatDate,
  formatDecimal,
  formatInteger,
  formatPercent,
  formatPeriod,
  formatPeriodCapitalized,
  formatPeriodShort,
  formatPointsLong,
  formatPointsShort,
  formatSignedPointsLong,
  joinWithAnd,
} from "@/lib/format";

/**
 * El formateo local no es un detalle cosmético: «3.8%» en un sitio argentino
 * se lee como treinta y ocho décimas mal escritas, y confundir por ciento con
 * puntos porcentuales cambia el significado de la cifra.
 */
describe("formateo en español rioplatense", () => {
  it("usa coma decimal, nunca punto", () => {
    expect(formatDecimal(3.8)).toBe("3,8");
    expect(formatPercent(3.8)).toBe("3,8%");
    expect(formatPercent(3.8)).not.toContain(".");
  });

  it("mantiene un decimal aunque el valor sea entero", () => {
    expect(formatPercent(3)).toBe("3,0%");
    expect(formatDecimal(100)).toBe("100,0");
  });

  it("separa los miles con punto", () => {
    expect(formatInteger(1234567)).toBe("1.234.567");
    expect(formatInteger(3267)).toBe("3.267");
  });

  it("resume cifras grandes en prosa", () => {
    expect(formatCompact(6064695)).toBe("6,1 millones");
    expect(formatCompact(14110)).toBe("14 mil");
    expect(formatCompact(842)).toBe("842");
  });

  describe("puntos porcentuales", () => {
    it("abrevia con signo explícito", () => {
      expect(formatPointsShort(0.4)).toBe("+0,4 pp");
      expect(formatPointsShort(-0.4)).toBe("−0,4 pp");
      expect(formatPointsShort(0)).toBe("±0,0 pp");
    });

    it("usa el signo menos tipográfico, no el guión", () => {
      expect(formatPointsShort(-0.4)).toContain("−");
      expect(formatPointsShort(-0.4)).not.toContain("-");
    });

    it("concuerda el singular y el plural", () => {
      expect(formatPointsLong(1.3)).toBe("1,3 puntos porcentuales");
      expect(formatPointsLong(1)).toBe("1 punto porcentual");
      expect(formatPointsLong(0.5)).toBe("0,5 puntos porcentuales");
    });

    it("toma el valor absoluto en la versión larga sin signo", () => {
      expect(formatPointsLong(-0.4)).toBe("0,4 puntos porcentuales");
      expect(formatSignedPointsLong(-0.4)).toBe("−0,4 puntos porcentuales");
    });
  });

  describe("períodos", () => {
    it("expande AAAA-MM a texto", () => {
      expect(formatPeriod("2026-07")).toBe("julio de 2026");
      expect(formatPeriodCapitalized("2026-07")).toBe("Julio de 2026");
      expect(formatPeriodShort("2026-07")).toBe("jul 2026");
    });

    it("cubre los doce meses sin huecos", () => {
      const meses = Array.from({ length: 12 }, (_, i) =>
        formatPeriod(`2026-${String(i + 1).padStart(2, "0")}`),
      );
      expect(new Set(meses).size).toBe(12);
      expect(meses[0]).toBe("enero de 2026");
      expect(meses[11]).toBe("diciembre de 2026");
    });

    it("devuelve la entrada tal cual si no es un período válido", () => {
      expect(formatPeriod("no-es-un-periodo")).toBe("no-es-un-periodo");
      expect(formatPeriod("2026-13")).toBe("2026-13");
    });

    it("formatea fechas completas", () => {
      expect(formatDate("2026-07-18")).toBe("18 de julio de 2026");
      expect(formatDate("2026-07-01")).toBe("1 de julio de 2026");
    });
  });

  describe("narración de cambios", () => {
    it("elige el verbo según la dirección", () => {
      expect(changeVerb(0.4)).toBe("aumentó");
      expect(changeVerb(-0.4)).toBe("bajó");
    });

    it("trata como estable lo que redondea a cero", () => {
      expect(changeVerb(0.04)).toBe("se mantuvo");
      expect(changeVerb(-0.04)).toBe("se mantuvo");
      expect(changeVerb(0)).toBe("se mantuvo");
    });
  });

  it("une listas con «y» y no con coma final", () => {
    expect(joinWithAnd(["Panificados"])).toBe("Panificados");
    expect(joinWithAnd(["Panificados", "Almacén"])).toBe("Panificados y Almacén");
    expect(joinWithAnd(["A", "B", "C"])).toBe("A, B y C");
    expect(joinWithAnd([])).toBe("");
  });
});
