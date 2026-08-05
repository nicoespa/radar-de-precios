/**
 * Parser del formato de archivos SEPA (Anexo II, Res. 678/2020).
 *
 * Los archivos se llaman `.csv` pero el separador es la barra vertical `|`.
 * Los valores pueden ir entre comillas dobles (con comillas internas
 * duplicadas) cuando contienen el separador. Después de la última fila de
 * datos hay una línea en blanco y una línea `Última actualización: <ISO8601>`
 * que no es un registro.
 */

/** Divide una línea SEPA en campos, respetando comillas dobles. */
export function dividirLineaSepa(linea) {
  const campos = [];
  let actual = "";
  let entreComillas = false;
  for (let i = 0; i < linea.length; i++) {
    const c = linea[i];
    if (entreComillas) {
      if (c === '"') {
        if (linea[i + 1] === '"') {
          actual += '"';
          i++;
        } else {
          entreComillas = false;
        }
      } else {
        actual += c;
      }
    } else if (c === '"' && actual === "") {
      entreComillas = true;
    } else if (c === "|") {
      campos.push(actual);
      actual = "";
    } else {
      actual += c;
    }
  }
  campos.push(actual);
  return campos;
}

/**
 * Itera las filas de un CSV SEPA como objetos `{ campo: valor }`.
 *
 * `lineas` es cualquier iterable asincrónico de líneas (p. ej. `readline`).
 * Descarta la línea final de «Última actualización», las líneas vacías y las
 * filas rotas (menos campos que el encabezado), contándolas en `descartadas`.
 */
export async function* filasSepa(lineas, estadisticas = {}) {
  let encabezado = null;
  for await (const cruda of lineas) {
    const linea = cruda.replace(/\r$/, "").replace(/^﻿/, "");
    if (!encabezado) {
      encabezado = dividirLineaSepa(linea).map((c) => c.trim().toLowerCase());
      continue;
    }
    if (linea.trim() === "") continue;
    // La línea de cierre puede venir con la codificación rota («Ãltima»),
    // así que se detecta por estructura además de por texto.
    if (/ltima actualizaci/i.test(linea) && !linea.includes("|")) continue;
    const campos = dividirLineaSepa(linea);
    if (campos.length < encabezado.length) {
      estadisticas.descartadas = (estadisticas.descartadas ?? 0) + 1;
      continue;
    }
    const fila = {};
    for (let i = 0; i < encabezado.length; i++) fila[encabezado[i]] = campos[i];
    yield fila;
  }
}

/** Precio SEPA (punto decimal) a número, o `null` si no es utilizable. */
export function precioNumerico(valor) {
  if (!valor) return null;
  const n = Number(valor);
  // Un precio de lista de consumo masivo menor a 10 pesos en 2026 es un
  // artefacto de carga (bonificaciones, renglones internos), no un precio.
  if (!Number.isFinite(n) || n < 10 || n > 100_000_000) return null;
  return n;
}
