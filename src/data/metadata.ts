import type { DatasetMetadata } from "./types";
import { LAST_UPDATED, NEXT_UPDATE } from "./series";

/**
 * Metadatos institucionales y del dataset.
 *
 * Los campos marcados como PENDIENTE deben ser confirmados por el Centro antes
 * de publicar. No se inventan: se muestran explícitamente como pendientes en la
 * interfaz para que nadie los tome por definitivos.
 */
export const SITE = {
  name: "Radar de Precios",
  tagline: "Descubrí dónde y cuándo vale la pena comparar.",
  centerName: "Centro de Estudios Cuantitativos en Negocios",
  centerShortName: "CECN",
  university: "Universidad de San Andrés",
  universityUrl: "https://www.udesa.edu.ar/centro-de-estudios-cuantitativos-en-negocios",
  /** PENDIENTE: confirmar con el Centro. */
  contactEmail: "PENDIENTE@udesa.edu.ar",
  /** URL pública del sitio; se usa para metadata, Open Graph y datos estructurados. */
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://radar-de-precios.example.org",
} as const;

/** Aviso único sobre el origen de los datos que se muestran en la demo. */
export const DEMO_NOTICE = {
  short: "Datos de demostración",
  long: "Las cifras de este sitio son simuladas y sirven para mostrar cómo funciona el producto. No provienen de SEPA ni fueron publicadas por el Centro.",
} as const;

export const DATASET_METADATA: DatasetMetadata = {
  sourceName: "SEPA",
  sourceFullName: "Sistema Electrónico de Publicidad de Precios Argentinos",
  sourceUrl: "https://datos.produccion.gob.ar/dataset/sepa-precios",
  /**
   * Licencia declarada por el dataset «Precios Claros - Base SEPA» en el
   * portal de datos abiertos de Desarrollo Productivo. Ver docs/FUENTE-SEPA.md.
   */
  sourceLicense: "Creative Commons Atribución 4.0 (CC BY 4.0)",
  /** PENDIENTE: confirmar la licencia con la que el Centro republica el derivado. */
  license: "PENDIENTE: definir licencia de republicación",
  updateFrequency: "Mensual, dentro de los primeros veinte días del mes siguiente",
  lastUpdated: LAST_UPDATED,
  nextUpdate: NEXT_UPDATE,
  isDemoData: true,
  dictionary: [
    {
      field: "period",
      type: "string (AAAA-MM)",
      description: "Mes al que corresponde la observación.",
      example: "2026-07",
    },
    {
      field: "province_id",
      type: "string",
      description: "Código oficial INDEC de la jurisdicción.",
      example: "14",
    },
    {
      field: "province_name",
      type: "string",
      description: "Nombre normalizado de la jurisdicción.",
      example: "Córdoba",
    },
    {
      field: "region",
      type: "string",
      description: "Agrupamiento regional: centro, noa, nea, cuyo o patagonia.",
      example: "centro",
    },
    {
      field: "category_id",
      type: "string",
      description: "Identificador de la categoría de productos.",
      example: "panificados",
    },
    {
      field: "dispersion_index",
      type: "number",
      description: "Índice de dispersión de precios, en porcentaje, con un decimal.",
      example: "3,8",
    },
    {
      field: "national_difference",
      type: "number",
      description:
        "Diferencia contra el promedio nacional de la misma categoría y período, en puntos porcentuales.",
      example: "+0,4",
    },
    {
      field: "monthly_change",
      type: "number",
      description: "Variación contra el mes anterior, en puntos porcentuales.",
      example: "+0,1",
    },
    {
      field: "average_price_index",
      type: "number",
      description:
        "Nivel de precios relativo de la jurisdicción; base 100 = promedio nacional del período.",
      example: "104,2",
    },
    {
      field: "stores_count",
      type: "integer",
      description: "Cantidad de sucursales con al menos una observación válida.",
      example: "269",
    },
    {
      field: "products_count",
      type: "integer",
      description: "Cantidad de productos comparables incluidos en el cálculo.",
      example: "132",
    },
    {
      field: "observations_count",
      type: "integer",
      description: "Cantidad de observaciones de precio utilizadas.",
      example: "94.318",
    },
    {
      field: "confidence_level",
      type: "string",
      description:
        "Confianza del valor según el volumen de observaciones: high, medium, low o insufficient.",
      example: "high",
    },
  ],
};

/**
 * Bloques de la metodología.
 *
 * ⚠️ La fórmula definitiva la define el Centro. Mientras no esté confirmada, la
 * página muestra el bloque `formula` marcado como pendiente en lugar de
 * inventar una especificación que después contradiga a la publicada.
 */
export const METHODOLOGY_STATUS = {
  formulaConfirmed: false,
  formulaPlaceholder: "Reemplazar con la metodología oficial del Centro.",
} as const;
