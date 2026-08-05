import { describe, expect, it } from "vitest";
import { dividirLineaSepa, filasSepa, precioNumerico } from "../scripts/sepa/lib/parseo.mjs";
import { clasificar, normalizarDescripcion } from "../scripts/sepa/lib/canasta.mjs";
import { provinciaIndec } from "../scripts/sepa/lib/provincias.mjs";
import { coeficienteVariacion, sinAtipicos } from "../scripts/sepa/lib/estadistica.mjs";

async function* deLineas(lineas: string[]) {
  yield* lineas;
}

describe("parser del formato SEPA", () => {
  it("divide por barra vertical respetando comillas", () => {
    expect(dividirLineaSepa("16|1|YERBA X 1 KG.|3369")).toEqual(["16", "1", "YERBA X 1 KG.", "3369"]);
    expect(dividirLineaSepa('16|"VALOR|CON PIPE"|2')).toEqual(["16", "VALOR|CON PIPE", "2"]);
    expect(dividirLineaSepa('16|"DICE ""HOLA"""|2')).toEqual(["16", 'DICE "HOLA"', "2"]);
  });

  it("mapea el encabezado y descarta la línea de última actualización", async () => {
    const filas = [];
    for await (const fila of filasSepa(
      deLineas([
        "id_comercio|productos_descripcion|productos_precio_lista",
        "16|YERBA MAÑANITA|3369",
        "",
        "Ãltima actualizaciÃ³n: 2026-08-04T03:06:17-03:00",
      ]),
    )) {
      filas.push(fila);
    }
    expect(filas).toEqual([
      { id_comercio: "16", productos_descripcion: "YERBA MAÑANITA", productos_precio_lista: "3369" },
    ]);
  });

  it("cuenta las filas rotas en lugar de romperse", async () => {
    const estadisticas: { descartadas?: number } = {};
    const filas = [];
    for await (const fila of filasSepa(
      deLineas(["a|b|c", "1|2|3", "filarota", "4|5|6"]),
      estadisticas,
    )) {
      filas.push(fila);
    }
    expect(filas).toHaveLength(2);
    expect(estadisticas.descartadas).toBe(1);
  });

  it("rechaza precios que no son precios", () => {
    expect(precioNumerico("3369")).toBe(3369);
    expect(precioNumerico("111.66")).toBe(111.66);
    expect(precioNumerico(".02")).toBeNull();
    expect(precioNumerico("")).toBeNull();
    expect(precioNumerico("no-precio")).toBeNull();
  });
});

describe("canasta provisoria", () => {
  it("normaliza mayúsculas, acentos y eñes", () => {
    // La ñ se reduce a n a propósito: los comercios escriben «MAÑANITA» y
    // «MANANITA» para el mismo producto.
    expect(normalizarDescripcion("YERBA MAÑANITA  X 1 KG.")).toBe("yerba mananita x 1 kg.");
    expect(normalizarDescripcion("AZÚCAR LEDESMA")).toBe("azucar ledesma");
  });

  it("clasifica descripciones reales de SEPA", () => {
    expect(clasificar("YERBA MAÑANITA 4 FLEX X 1 KG.")).toBe("almacen");
    expect(clasificar("PAN LACTAL BIMBO X 460G")).toBe("panificados");
    expect(clasificar("GASEOSA COCA COLA REGULAR 2.25L")).toBe("bebidas");
    expect(clasificar("LECHE ENTERA LA SERENISIMA 1L")).toBe("lacteos");
    expect(clasificar("DETERGENTE MAGISTRAL LIMON 750ML")).toBe("higiene-y-limpieza");
    expect(clasificar("POLLO ENTERO CONGELADO X KG")).toBe("carnes");
    expect(clasificar("BANANA ECUADOR X KG")).toBe("frutas-y-verduras");
  });

  it("no confunde productos parecidos", () => {
    expect(clasificar("DULCE DE LECHE SANCOR 400G")).not.toBe("lacteos");
    expect(clasificar("PAPAS FRITAS LAYS 140G")).not.toBe("frutas-y-verduras");
    expect(clasificar("VINAGRE DE VINO CASALTA 500ML")).not.toBe("bebidas");
    expect(clasificar("CALDO DE POLLO KNORR X 6")).not.toBe("carnes");
    expect(clasificar("HEL CHOMP CHOCOLATE C/DDL.-")).toBeNull();
  });
});

describe("provincias de SEPA", () => {
  it("traduce ISO 3166-2 al código INDEC", () => {
    expect(provinciaIndec("AR-X")).toBe("14");
    expect(provinciaIndec(" ar-c ")).toBe("02");
    expect(provinciaIndec("ZZ-9")).toBeNull();
    expect(provinciaIndec("")).toBeNull();
  });
});

describe("estadística del índice provisorio", () => {
  it("calcula el coeficiente de variación entre banderas", () => {
    // Media 100, desvío poblacional ~8.16 → CV ~8.2%
    const cv = coeficienteVariacion([90, 100, 110]);
    expect(cv).toBeGreaterThan(7.5);
    expect(cv).toBeLessThan(9);
  });

  it("exige un mínimo de banderas comparables", () => {
    expect(coeficienteVariacion([100, 110])).toBeNaN();
  });

  it("excluye precios disparatados antes de comparar", () => {
    expect(sinAtipicos([100, 105, 110, 9000])).toEqual([100, 105, 110]);
    // Con el atípico afuera quedan menos del mínimo de banderas.
    expect(coeficienteVariacion([100, 102, 9000])).toBeNaN();
  });
});
