import type { Province, RegionId } from "./types";

/**
 * Las 24 jurisdicciones de la Argentina.
 *
 * Los códigos `id` son los oficiales del INDEC y los `iso` siguen ISO 3166-2,
 * tal como los devuelve el servicio de normalización geográfica de datos.gob.ar.
 * El campo `iso` es la clave que vincula cada fila con la geometría del mapa
 * (`public/geo/provincias-ar.topo.json`).
 */
export const PROVINCES: Province[] = [
  { id: "02", slug: "caba", iso: "AR-C", name: "Ciudad Autónoma de Buenos Aires", shortName: "CABA", region: "centro" },
  { id: "06", slug: "buenos-aires", iso: "AR-B", name: "Buenos Aires", shortName: "Buenos Aires", region: "centro" },
  { id: "10", slug: "catamarca", iso: "AR-K", name: "Catamarca", shortName: "Catamarca", region: "noa" },
  { id: "14", slug: "cordoba", iso: "AR-X", name: "Córdoba", shortName: "Córdoba", region: "centro" },
  { id: "18", slug: "corrientes", iso: "AR-W", name: "Corrientes", shortName: "Corrientes", region: "nea" },
  { id: "22", slug: "chaco", iso: "AR-H", name: "Chaco", shortName: "Chaco", region: "nea" },
  { id: "26", slug: "chubut", iso: "AR-U", name: "Chubut", shortName: "Chubut", region: "patagonia" },
  { id: "30", slug: "entre-rios", iso: "AR-E", name: "Entre Ríos", shortName: "Entre Ríos", region: "centro" },
  { id: "34", slug: "formosa", iso: "AR-P", name: "Formosa", shortName: "Formosa", region: "nea" },
  { id: "38", slug: "jujuy", iso: "AR-Y", name: "Jujuy", shortName: "Jujuy", region: "noa" },
  { id: "42", slug: "la-pampa", iso: "AR-L", name: "La Pampa", shortName: "La Pampa", region: "centro" },
  { id: "46", slug: "la-rioja", iso: "AR-F", name: "La Rioja", shortName: "La Rioja", region: "noa" },
  { id: "50", slug: "mendoza", iso: "AR-M", name: "Mendoza", shortName: "Mendoza", region: "cuyo" },
  { id: "54", slug: "misiones", iso: "AR-N", name: "Misiones", shortName: "Misiones", region: "nea" },
  { id: "58", slug: "neuquen", iso: "AR-Q", name: "Neuquén", shortName: "Neuquén", region: "patagonia" },
  { id: "62", slug: "rio-negro", iso: "AR-R", name: "Río Negro", shortName: "Río Negro", region: "patagonia" },
  { id: "66", slug: "salta", iso: "AR-A", name: "Salta", shortName: "Salta", region: "noa" },
  { id: "70", slug: "san-juan", iso: "AR-J", name: "San Juan", shortName: "San Juan", region: "cuyo" },
  { id: "74", slug: "san-luis", iso: "AR-D", name: "San Luis", shortName: "San Luis", region: "cuyo" },
  { id: "78", slug: "santa-cruz", iso: "AR-Z", name: "Santa Cruz", shortName: "Santa Cruz", region: "patagonia" },
  { id: "82", slug: "santa-fe", iso: "AR-S", name: "Santa Fe", shortName: "Santa Fe", region: "centro" },
  { id: "86", slug: "santiago-del-estero", iso: "AR-G", name: "Santiago del Estero", shortName: "Sgo. del Estero", region: "noa" },
  { id: "90", slug: "tucuman", iso: "AR-T", name: "Tucumán", shortName: "Tucumán", region: "noa" },
  { id: "94", slug: "tierra-del-fuego", iso: "AR-V", name: "Tierra del Fuego, Antártida e Islas del Atlántico Sur", shortName: "Tierra del Fuego", region: "patagonia" },
];

export const PROVINCES_BY_ID = new Map(PROVINCES.map((p) => [p.id, p]));
export const PROVINCES_BY_SLUG = new Map(PROVINCES.map((p) => [p.slug, p]));
export const PROVINCES_BY_ISO = new Map(PROVINCES.map((p) => [p.iso, p]));

export function provincesByRegion(region: RegionId): Province[] {
  return PROVINCES.filter((p) => p.region === region);
}

/**
 * Resuelve una provincia desde un valor de URL, que puede ser el slug
 * (`"cordoba"`) o el código INDEC (`"14"`).
 */
export function resolveProvince(value: string | undefined | null): Province | undefined {
  if (!value) return undefined;
  return PROVINCES_BY_SLUG.get(value) ?? PROVINCES_BY_ID.get(value);
}
