/**
 * Consolida los agregados diarios (`data/procesado/dias/*.json`) en el
 * archivo mensual que lee el sitio: `data/procesado/mensual.json`.
 *
 * Uso: node scripts/sepa/agregar-mensual.mjs
 *
 * Reglas de agregación de una celda (provincia × categoría) en el mes:
 * - dispersión y nivel de precios: promedio de los días con valor;
 * - observaciones: suma de los días;
 * - productos y sucursales: máximo diario (son recuentos de cobertura, no
 *   se suman entre días porque son en gran parte los mismos);
 * - la celda publica valor sólo si al menos la mitad de los días procesados
 *   del mes lo tuvieron.
 */
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { confianza, media, redondear1 } from "./lib/estadistica.mjs";

const RAIZ = path.join(import.meta.dirname, "..", "..");
const DIAS = path.join(RAIZ, "data", "procesado", "dias");
const SALIDA = path.join(RAIZ, "data", "procesado", "mensual.json");

const archivos = (await readdir(DIAS).catch(() => []))
  .filter((nombre) => /^\d{4}-\d{2}-\d{2}\.json$/.test(nombre))
  .sort();
if (archivos.length === 0) {
  console.error(`No hay días procesados en ${DIAS}. Corré primero el pipeline de días.`);
  process.exit(1);
}

const dias = [];
for (const nombre of archivos) {
  dias.push(JSON.parse(await readFile(path.join(DIAS, nombre), "utf8")));
}

const diasPorMes = new Map();
for (const dia of dias) {
  const mes = dia.fecha.slice(0, 7);
  const lista = diasPorMes.get(mes) ?? [];
  lista.push(dia);
  diasPorMes.set(mes, lista);
}

const registros = [];
for (const [periodo, diasDelMes] of [...diasPorMes.entries()].sort()) {
  const porCelda = new Map();
  for (const dia of diasDelMes) {
    for (const celda of dia.celdas) {
      const clave = `${celda.provinceId}|${celda.categoryId}`;
      const acumulado = porCelda.get(clave) ?? {
        provinceId: celda.provinceId,
        categoryId: celda.categoryId,
        dispersiones: [],
        niveles: [],
        observaciones: 0,
        productos: 0,
        sucursales: 0,
      };
      if (celda.dispersion !== null) acumulado.dispersiones.push(celda.dispersion);
      if (celda.nivelPrecios !== null) acumulado.niveles.push(celda.nivelPrecios);
      acumulado.observaciones += celda.observaciones;
      acumulado.productos = Math.max(acumulado.productos, celda.productos);
      acumulado.sucursales = Math.max(acumulado.sucursales, celda.sucursales);
      porCelda.set(clave, acumulado);
    }
  }

  for (const celda of porCelda.values()) {
    const suficiente = celda.dispersiones.length >= diasDelMes.length / 2;
    const dispersion = suficiente ? redondear1(media(celda.dispersiones)) : null;
    registros.push({
      period: periodo,
      provinceId: celda.provinceId,
      categoryId: celda.categoryId,
      dispersionIndex: dispersion,
      averagePriceIndex: celda.niveles.length ? redondear1(media(celda.niveles)) : null,
      storesCount: celda.sucursales,
      productsCount: celda.productos,
      observationsCount: celda.observaciones,
      confidenceLevel: dispersion === null ? "insufficient" : confianza(celda.observaciones),
    });
  }
}

const fechas = dias.map((d) => d.fecha).sort();
const salida = {
  generadoEl: new Date().toISOString(),
  dias: fechas,
  ultimoDia: fechas[fechas.length - 1],
  periodos: [...diasPorMes.keys()].sort(),
  registros,
};

await mkdir(path.dirname(SALIDA), { recursive: true });
await writeFile(SALIDA, JSON.stringify(salida, null, 1));
console.log(
  `✔ mensual.json: ${salida.periodos.join(", ")} · ${registros.length} celdas ` +
    `(${registros.filter((r) => r.dispersionIndex !== null).length} con valor) · ${fechas.length} días`,
);
