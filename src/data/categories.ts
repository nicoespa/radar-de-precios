import type { Category, MetricDefinition } from "./types";

/**
 * Categorías del índice.
 *
 * El agrupamiento sigue la lógica de la canasta que publica SEPA; los nombres
 * están escritos como los diría una persona, no como los nombra el clasificador.
 */
export const CATEGORIES: Category[] = [
  {
    id: "panificados",
    name: "Panificados",
    description: "Pan, facturas y productos de panadería envasados.",
    examples: ["Pan lactal", "Galletitas de agua", "Facturas", "Pan rallado"],
  },
  {
    id: "higiene-y-limpieza",
    name: "Higiene y limpieza",
    description: "Productos de higiene personal y de limpieza del hogar.",
    examples: ["Detergente", "Shampoo", "Lavandina", "Papel higiénico"],
  },
  {
    id: "almacen",
    name: "Almacén",
    description: "Secos y envasados de despensa.",
    examples: ["Arroz", "Fideos", "Aceite", "Azúcar", "Yerba mate"],
  },
  {
    id: "bebidas",
    name: "Bebidas",
    description: "Bebidas sin alcohol y con alcohol envasadas.",
    examples: ["Gaseosa", "Agua mineral", "Cerveza", "Vino"],
  },
  {
    id: "lacteos",
    name: "Lácteos",
    description: "Leche, quesos, yogures y derivados.",
    examples: ["Leche entera", "Yogur bebible", "Queso cremoso", "Manteca"],
  },
  {
    id: "carnes",
    name: "Carnes",
    description: "Cortes vacunos, pollo, cerdo y fiambres.",
    examples: ["Asado", "Nalga", "Pollo entero", "Jamón cocido"],
  },
  {
    id: "frutas-y-verduras",
    name: "Frutas y verduras",
    description: "Frescos de verdulería vendidos en góndola.",
    examples: ["Banana", "Papa", "Tomate", "Manzana"],
  },
];

export const CATEGORIES_BY_ID = new Map(CATEGORIES.map((c) => [c.id, c]));

export function resolveCategory(value: string | undefined | null): Category | undefined {
  if (!value) return undefined;
  return CATEGORIES_BY_ID.get(value);
}

/**
 * Indicadores que el usuario puede elegir.
 *
 * `dispersion` es el indicador principal del producto; los otros tres existen
 * para poner esa cifra en contexto. `nivelPrecios` está marcado como
 * demostrativo porque comparar niveles de precios entre jurisdicciones exige
 * una canasta homogénea que la fuente pública todavía no garantiza.
 */
export const METRICS: MetricDefinition[] = [
  {
    id: "dispersion",
    label: "Dispersión de precios",
    shortDescription: "Cuánto varían los precios de un mismo producto entre comercios.",
    unit: "porcentaje",
    scale: "secuencial",
  },
  {
    id: "diferenciaNacional",
    label: "Diferencia con el promedio nacional",
    shortDescription: "Cuánto se aparta la jurisdicción del promedio del país.",
    unit: "puntos",
    scale: "divergente",
  },
  {
    id: "variacionMensual",
    label: "Variación mensual",
    shortDescription: "Cuánto se movió la dispersión respecto del mes anterior.",
    unit: "puntos",
    scale: "divergente",
  },
  {
    id: "nivelPrecios",
    label: "Nivel promedio de precios",
    shortDescription: "Cuán caros o baratos están los precios respecto del promedio del país.",
    unit: "indice",
    scale: "divergente",
    demoOnly: true,
  },
];

export const METRICS_BY_ID = new Map(METRICS.map((m) => [m.id, m]));

export function resolveMetric(value: string | undefined | null): MetricDefinition {
  return METRICS_BY_ID.get(value as MetricDefinition["id"]) ?? METRICS[0];
}
