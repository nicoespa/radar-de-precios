/**
 * Formateo localizado para español rioplatense.
 *
 * Regla del producto: los decimales van con coma («3,8%», nunca «3.8%») y los
 * miles con punto. Cuando se compara un porcentaje contra otro se habla de
 * «puntos porcentuales», nunca de «por ciento».
 */

const LOCALE = "es-AR";

const decimal1 = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const decimal2 = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const integer = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });

const MESES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
] as const;

const MESES_ABREV = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
] as const;

/** `3.8` → `"3,8"` */
export function formatDecimal(value: number, digits: 1 | 2 = 1): string {
  return (digits === 1 ? decimal1 : decimal2).format(value);
}

/** `1234567` → `"1.234.567"` */
export function formatInteger(value: number): string {
  return integer.format(value);
}

/**
 * Números grandes en prosa: `1234567` → `"1,2 millones"`.
 * Para tablas y descargas usar siempre `formatInteger`.
 */
export function formatCompact(value: number): string {
  if (value >= 1_000_000) return `${decimal1.format(value / 1_000_000)} millones`;
  if (value >= 10_000) return `${integer.format(Math.round(value / 1000))} mil`;
  return integer.format(value);
}

/** `3.8` → `"3,8%"` */
export function formatPercent(value: number, digits: 1 | 2 = 1): string {
  return `${formatDecimal(value, digits)}%`;
}

/**
 * Diferencia entre dos porcentajes, con signo explícito: `0.4` → `"+0,4 pp"`.
 * `pp` se expande a «puntos porcentuales» en el texto largo.
 */
export function formatPointsShort(value: number, digits: 1 | 2 = 1): string {
  const sign = value > 0 ? "+" : value < 0 ? "−" : "±";
  return `${sign}${formatDecimal(Math.abs(value), digits)} pp`;
}

/**
 * `1.3` → `"1,3 puntos porcentuales"`; `1` → `"1 punto porcentual"`.
 *
 * El decimal se omite justo en el caso singular. En prosa, «1,0 punto
 * porcentual» suena a planilla; en una tabla el decimal sí se mantiene, y para
 * eso está `formatPointsShort`.
 */
export function formatPointsLong(value: number, digits: 1 | 2 = 1): string {
  const abs = Math.abs(value);
  if (abs === 1) return "1 punto porcentual";
  return `${formatDecimal(abs, digits)} puntos porcentuales`;
}

/** Igual que `formatPointsLong` pero conservando el signo delante. */
export function formatSignedPointsLong(value: number, digits: 1 | 2 = 1): string {
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";
  return `${sign}${formatPointsLong(value, digits)}`;
}

/** Verbo para narrar una variación: `0.4` → `"aumentó"`. */
export function changeVerb(value: number): "aumentó" | "bajó" | "se mantuvo" {
  if (value > 0.049) return "aumentó";
  if (value < -0.049) return "bajó";
  return "se mantuvo";
}

/** Dirección de una variación, para elegir ícono y etiqueta accesible. */
export function changeDirection(value: number): "sube" | "baja" | "estable" {
  if (value > 0.049) return "sube";
  if (value < -0.049) return "baja";
  return "estable";
}

/** `"2026-07"` → `"julio de 2026"` */
export function formatPeriod(period: string): string {
  const [year, month] = period.split("-");
  const index = Number(month) - 1;
  if (Number.isNaN(index) || !MESES[index]) return period;
  return `${MESES[index]} de ${year}`;
}

/** `"2026-07"` → `"Julio de 2026"`, para títulos. */
export function formatPeriodCapitalized(period: string): string {
  const label = formatPeriod(period);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** `"2026-07"` → `"julio"` */
export function formatMonthName(period: string): string {
  const index = Number(period.split("-")[1]) - 1;
  return MESES[index] ?? period;
}

/** `"2026-07"` → `"jul 2026"`, para ejes de gráficos. */
export function formatPeriodShort(period: string): string {
  const [year, month] = period.split("-");
  const index = Number(month) - 1;
  if (Number.isNaN(index) || !MESES_ABREV[index]) return period;
  return `${MESES_ABREV[index]} ${year}`;
}

/** `"2026-07"` → `"jul"`. Para ejes densos donde el año va aparte. */
export function formatPeriodTick(period: string, showYear: boolean): string {
  const [year, month] = period.split("-");
  const index = Number(month) - 1;
  const abrev = MESES_ABREV[index] ?? period;
  return showYear ? `${abrev} ’${year.slice(2)}` : abrev;
}

/** `"2026-07-15"` → `"15 de julio de 2026"` */
export function formatDate(iso: string): string {
  const [year, month, day] = iso.split("-");
  const index = Number(month) - 1;
  if (!MESES[index]) return iso;
  return `${Number(day)} de ${MESES[index]} de ${year}`;
}

/** Une una lista en prosa: `["a","b","c"]` → `"a, b y c"`. */
export function joinWithAnd(items: string[]): string {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  return `${items.slice(0, -1).join(", ")} y ${items[items.length - 1]}`;
}
