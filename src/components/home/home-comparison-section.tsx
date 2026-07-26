"use client";

import * as React from "react";
import type { Province, ProvinceComparisonRow } from "@/data/types";
import { ProvinceComparison } from "@/components/viz/province-comparison";

/**
 * Comparador de la portada.
 *
 * Arranca con tres jurisdicciones ya elegidas —una metropolitana, una del
 * interior y una patagónica— en lugar de un estado vacío. Un comparador vacío
 * le pasa al lector el trabajo de adivinar qué vale la pena comparar; uno con
 * un ejemplo armado muestra de entrada para qué sirve.
 */
export function HomeComparisonSection({
  provinces,
  allRows,
  initialIds,
}: {
  provinces: Province[];
  allRows: ProvinceComparisonRow[];
  initialIds: string[];
}) {
  const [selectedIds, setSelectedIds] = React.useState<string[]>(initialIds);
  const rows = selectedIds
    .map((id) => allRows.find((row) => row.provinceId === id))
    .filter((row): row is ProvinceComparisonRow => Boolean(row));

  return (
    <ProvinceComparison
      provinces={provinces}
      rows={rows}
      selectedIds={selectedIds}
      onChange={setSelectedIds}
    />
  );
}
