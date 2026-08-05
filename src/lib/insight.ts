/**
 * Oración que resume lo que el explorador está mostrando.
 *
 * Se recalcula con cada cambio de filtro y encabeza la vista. Es la diferencia
 * entre un tablero que muestra números y un producto que dice algo: alguien
 * que cambia tres controles y ve moverse un mapa no necesariamente sabe qué
 * acaba de averiguar.
 *
 * Función pura: mismos datos, misma oración. Se testea sin montar la interfaz.
 */
import type {
  CategoryRecord,
  FilterCatalog,
  Period,
  ProvinceComparisonRow,
  ProvinceRecord,
} from "@/data/types";
import type { ExplorerState } from "./filters";
import { formatPercent, formatPeriod, formatPointsLong, joinWithAnd } from "./format";

export function describeSelection({
  state,
  catalog,
  ranking,
  provinces,
}: {
  state: ExplorerState;
  catalog: FilterCatalog;
  ranking: CategoryRecord[];
  provinces: ProvinceRecord[];
}): string {
  const periodo = formatPeriod(state.period);
  const category = catalog.categories.find((c) => c.id === state.categoryId);
  const region = catalog.regions.find((r) => r.id === state.regionId);
  const province = catalog.provinces.find((p) => p.slug === state.provinceSlug);

  const lugar = province
    ? `en ${province.name}`
    : region
      ? `en la región ${region.name}`
      : "en todo el país";

  const ventana =
    state.window === "mes"
      ? `En ${periodo}`
      : state.window === "6m"
        ? `En los seis meses hasta ${periodo}`
        : `En los doce meses hasta ${periodo}`;

  // Con una categoría elegida, la oración habla de esa categoría.
  if (category) {
    const row = ranking.find((c) => c.categoryId === category.id);
    if (!row) {
      return `${ventana} no hay observaciones suficientes para publicar un valor de ${category.name} ${lugar}.`;
    }
    const posicion =
      row.rank === 1
        ? "la mayor dispersión de precios de la canasta"
        : row.rank === ranking.length
          ? "la menor dispersión de precios de la canasta"
          : `el puesto ${row.rank} de ${ranking.length} en dispersión de precios`;
    return `${ventana}, ${category.name} presentó ${posicion} ${lugar}, con ${formatPercent(row.value)}.`;
  }

  // Sin categoría pero con una jurisdicción, la oración habla del lugar.
  if (province) {
    const row = provinces.find((p) => p.provinceSlug === province.slug);
    if (!row || row.value === null) {
      return `${ventana} no hay observaciones suficientes para publicar un valor en ${province.name}.`;
    }
    const respecto =
      row.nationalDifference > 0.049
        ? `${formatPointsLong(row.nationalDifference)} por encima del promedio nacional`
        : row.nationalDifference < -0.049
          ? `${formatPointsLong(row.nationalDifference)} por debajo del promedio nacional`
          : "prácticamente en línea con el promedio nacional";
    const top = row.topCategory ? ` La categoría con mayor dispersión fue ${row.topCategory.categoryName}.` : "";
    return `${ventana}, ${province.name} registró ${formatPercent(row.dispersionIndex)} de dispersión de precios, ${respecto}.${top}`;
  }

  // Sin filtros específicos: el titular es el ranking.
  const top = ranking[0];
  if (!top) {
    return `${ventana} no hay datos para la combinación de filtros elegida.`;
  }
  const empatados = ranking.filter((c) => c.value === top.value);
  const nombre =
    empatados.length > 1
      ? joinWithAnd(empatados.map((c) => c.categoryName))
      : top.categoryName;
  return `${ventana}, ${nombre} presentó la mayor dispersión de precios ${lugar}, con ${formatPercent(top.value)}.`;
}

/**
 * Resumen personal de una jurisdicción, para el módulo «¿Y en tu provincia?»
 * de la portada. Misma voz y mismo vocabulario que la oración del explorador:
 * dispersión, promedio nacional, y nunca una promesa de ahorro.
 */
export function describeYourProvince(
  row: Pick<
    ProvinceComparisonRow,
    "provinceName" | "dispersionIndex" | "nationalDifference" | "topCategory"
  >,
  period: Period,
): string {
  const periodo = formatPeriod(period);
  if (!Number.isFinite(row.dispersionIndex)) {
    return `En ${periodo} no hay observaciones suficientes para publicar un valor en ${row.provinceName}.`;
  }
  const respecto =
    row.nationalDifference > 0.049
      ? `${formatPointsLong(row.nationalDifference)} por encima del promedio nacional`
      : row.nationalDifference < -0.049
        ? `${formatPointsLong(row.nationalDifference)} por debajo del promedio nacional`
        : "prácticamente en línea con el promedio nacional";
  const top = row.topCategory
    ? ` La categoría con mayor dispersión fue ${row.topCategory.categoryName}: es donde comparar antes de comprar puede ser más relevante.`
    : "";
  return `En ${periodo}, ${row.provinceName} registró ${formatPercent(row.dispersionIndex)} de dispersión de precios, ${respecto}.${top}`;
}

/**
 * Texto alternativo del mapa: describe la estructura general, no sólo la
 * existencia del gráfico. Es lo que va a leer alguien que no lo ve.
 */
export function describeMap(provinces: ProvinceRecord[], metricLabel: string): string {
  const withData = provinces.filter((p) => p.value !== null);
  if (withData.length === 0) return "No hay jurisdicciones con datos suficientes para este recorte.";

  const sorted = [...withData].sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
  const top = sorted.slice(0, 3);
  const bottom = sorted.slice(-3).reverse();
  const missing = provinces.filter((p) => p.value === null);

  const partes = [
    `${metricLabel} en ${withData.length} de ${provinces.length} jurisdicciones.`,
    `Los valores más altos: ${joinWithAnd(top.map((p) => `${p.shortName} con ${formatPercent(p.value ?? 0)}`))}.`,
    `Los más bajos: ${joinWithAnd(bottom.map((p) => `${p.shortName} con ${formatPercent(p.value ?? 0)}`))}.`,
  ];
  if (missing.length) {
    partes.push(
      `Sin observaciones suficientes: ${joinWithAnd(missing.map((p) => p.shortName))}.`,
    );
  }
  return partes.join(" ");
}
