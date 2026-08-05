/**
 * Estadística del pipeline provisorio.
 *
 * El estimador de dispersión de una celda (provincia × categoría) es:
 *
 * 1. Para cada producto (EAN estándar) se calcula el precio medio por bandera
 *    comercial dentro de la provincia. Comparar banderas —y no sucursales—
 *    evita que una cadena con 200 sucursales idénticas pese 200 veces.
 * 2. Con al menos MIN_BANDERAS banderas, la dispersión del producto es el
 *    coeficiente de variación de esos precios medios, en porcentaje.
 * 3. La celda publica el promedio de los CV de sus productos, con al menos
 *    MIN_PRODUCTOS productos; si no llega, la celda queda sin valor.
 *
 * ⚠️ PROVISORIO: la fórmula oficial del índice la define el Centro
 * (PRODUCT.md). Este estimador existe para que el sitio funcione con datos
 * reales mientras tanto, y está documentado en docs/FUENTE-SEPA.md.
 */

export const MIN_BANDERAS = 3;
export const MIN_PRODUCTOS = 5;

export function media(valores) {
  if (valores.length === 0) return NaN;
  return valores.reduce((s, v) => s + v, 0) / valores.length;
}

export function mediana(valores) {
  if (valores.length === 0) return NaN;
  const orden = [...valores].sort((a, b) => a - b);
  const m = Math.floor(orden.length / 2);
  return orden.length % 2 ? orden[m] : (orden[m - 1] + orden[m]) / 2;
}

/**
 * Filtra precios medios disparatados antes de calcular el CV: un valor a más
 * del triple (o menos de un tercio) de la mediana es casi siempre un error de
 * carga o un producto distinto bajo el mismo código, no un precio real.
 */
export function sinAtipicos(valores) {
  const m = mediana(valores);
  if (!Number.isFinite(m) || m <= 0) return [];
  return valores.filter((v) => v >= m / 3 && v <= m * 3);
}

/** Coeficiente de variación en porcentaje, o NaN si no se puede calcular. */
export function coeficienteVariacion(valores) {
  const limpios = sinAtipicos(valores);
  if (limpios.length < MIN_BANDERAS) return NaN;
  const mu = media(limpios);
  if (!(mu > 0)) return NaN;
  const varianza = media(limpios.map((v) => (v - mu) ** 2));
  return (Math.sqrt(varianza) / mu) * 100;
}

/**
 * Confianza según volumen de observaciones. Mismos cortes que
 * `confidenceFromObservations` en `src/lib/stats.ts`; si cambia uno, cambiar
 * el otro.
 */
export function confianza(observaciones) {
  if (observaciones < 400) return "insufficient";
  if (observaciones < 2_000) return "low";
  if (observaciones < 8_000) return "medium";
  return "high";
}

export function redondear1(valor) {
  return Math.round(valor * 10) / 10;
}
