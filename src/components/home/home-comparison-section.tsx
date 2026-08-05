"use client";

import * as React from "react";
import type { Province, ProvinceComparisonRow } from "@/data/types";
import { useMyProvinceSlug } from "@/lib/preferences";
import { ProvinceComparison } from "@/components/viz/province-comparison";

/**
 * Comparador de la portada.
 *
 * Arranca con tres jurisdicciones ya elegidas —una metropolitana, una del
 * interior y una patagónica— en lugar de un estado vacío. Un comparador vacío
 * le pasa al lector el trabajo de adivinar qué vale la pena comparar; uno con
 * un ejemplo armado muestra de entrada para qué sirve.
 *
 * Si el lector eligió su jurisdicción en «¿Y en tu provincia?», entra primera
 * en la comparación: el ejemplo genérico se vuelve el ejemplo propio. Eso vale
 * hasta que la persona toca el comparador; desde ahí manda lo que eligió acá.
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
  const mySlug = useMyProvinceSlug();
  const [touched, setTouched] = React.useState<string[] | null>(null);

  const mine = mySlug ? provinces.find((p) => p.slug === mySlug) : null;
  const selectedIds =
    touched ??
    (mine && !initialIds.includes(mine.id)
      ? [mine.id, ...initialIds.slice(0, 2)]
      : initialIds);

  const rows = selectedIds
    .map((id) => allRows.find((row) => row.provinceId === id))
    .filter((row): row is ProvinceComparisonRow => Boolean(row));

  return (
    <ProvinceComparison
      provinces={provinces}
      rows={rows}
      selectedIds={selectedIds}
      onChange={setTouched}
    />
  );
}
