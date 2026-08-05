/**
 * Mapeo de la provincia de SEPA (ISO 3166-2, campo `sucursales_provincia`)
 * al código INDEC que usa el sitio.
 *
 * Réplica de `src/data/provinces.ts` (los scripts son JS plano y no pueden
 * importar TypeScript); si cambia una, tiene que cambiar la otra. El XLSX
 * «traductor de códigos provinciales» del dataset documenta el mismo mapeo.
 */
export const ISO_A_INDEC = {
  "AR-C": "02",
  "AR-B": "06",
  "AR-K": "10",
  "AR-X": "14",
  "AR-W": "18",
  "AR-H": "22",
  "AR-U": "26",
  "AR-E": "30",
  "AR-P": "34",
  "AR-Y": "38",
  "AR-L": "42",
  "AR-F": "46",
  "AR-M": "50",
  "AR-N": "54",
  "AR-Q": "58",
  "AR-R": "62",
  "AR-A": "66",
  "AR-J": "70",
  "AR-D": "74",
  "AR-Z": "78",
  "AR-S": "82",
  "AR-G": "86",
  "AR-T": "90",
  "AR-V": "94",
};

/**
 * Resuelve el valor crudo del campo `sucursales_provincia` a código INDEC.
 * Tolera espacios y minúsculas; devuelve `null` si no se reconoce, y quien
 * llama decide contarlo como descarte (nunca adivinar una provincia).
 */
export function provinciaIndec(valor) {
  if (!valor) return null;
  const iso = valor.trim().toUpperCase();
  return ISO_A_INDEC[iso] ?? null;
}
