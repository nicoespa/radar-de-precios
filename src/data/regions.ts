import type { Region, RegionId } from "./types";

/**
 * Regionalización geográfica de las 24 jurisdicciones.
 *
 * Nota metodológica: no coincide con las regiones del IPC del INDEC, que
 * separan el Gran Buenos Aires del resto de la región Pampeana. Acá se agrupa
 * por provincia completa porque la unidad de análisis del índice es la
 * jurisdicción, no el aglomerado.
 */
export const REGIONS: Region[] = [
  {
    id: "centro",
    name: "Centro",
    fullName: "Centro y Pampeana",
  },
  {
    id: "noa",
    name: "NOA",
    fullName: "Noroeste argentino",
  },
  {
    id: "nea",
    name: "NEA",
    fullName: "Noreste argentino",
  },
  {
    id: "cuyo",
    name: "Cuyo",
    fullName: "Cuyo",
  },
  {
    id: "patagonia",
    name: "Patagonia",
    fullName: "Patagonia",
  },
];

export const REGIONS_BY_ID = new Map<RegionId, Region>(REGIONS.map((r) => [r.id, r]));

export function regionName(id: RegionId): string {
  return REGIONS_BY_ID.get(id)?.name ?? id;
}
