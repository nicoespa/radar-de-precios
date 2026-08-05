"use client";

import * as React from "react";
import { Plus, X } from "lucide-react";
import type { Province, ProvinceComparisonRow } from "@/data/types";
import { formatInteger, formatPercent, formatPointsShort } from "@/lib/format";
import { CONFIDENCE_LABELS } from "@/lib/stats";
import { ChangeIndicator, LevelBadge } from "@/components/ui/badges";
import { AccessibleDataTable, TableDisclosure } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";

const MAX_COMPARISON = 3;
const SERIES_COLORS = ["var(--color-azul)", "var(--color-ambar)", "var(--color-turquesa)"];
const SERIES_DASH = [undefined, "5 3", "2 3"];

/**
 * Comparador de hasta tres jurisdicciones.
 *
 * El límite de tres no es arbitrario: es la cantidad de series que se pueden
 * distinguir en un gráfico chico sin recurrir a una leyenda que obligue a ir y
 * volver. Cada serie tiene color y trazo propios, y la comparación existe
 * también como tabla, que para tres columnas de números suele ser más útil que
 * el gráfico.
 */
export function ProvinceComparison({
  provinces,
  rows,
  selectedIds,
  onChange,
  className,
}: {
  provinces: Province[];
  rows: ProvinceComparisonRow[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  className?: string;
}) {
  const available = provinces.filter((p) => !selectedIds.includes(p.id));
  const selectId = React.useId();

  const add = (id: string) => {
    if (!id || selectedIds.includes(id) || selectedIds.length >= MAX_COMPARISON) return;
    onChange([...selectedIds, id]);
  };

  return (
    <div className={className}>
      <div className="border-linea flex flex-wrap items-center gap-2 border-b pb-5">
        {rows.map((row, index) => (
          <span
            key={row.provinceId}
            className="border-linea-fuerte bg-marfil-tenue inline-flex items-center gap-2 border py-1 pr-1 pl-2.5 text-sm"
          >
            <span
              aria-hidden
              className="inline-block h-0.5 w-4 shrink-0"
              style={{
                backgroundColor: SERIES_COLORS[index],
                backgroundImage: SERIES_DASH[index]
                  ? `repeating-linear-gradient(to right, ${SERIES_COLORS[index]} 0 4px, transparent 4px 7px)`
                  : undefined,
              }}
            />
            {row.shortName}
            <button
              onClick={() => onChange(selectedIds.filter((id) => id !== row.provinceId))}
              className="text-tinta-suave hover:text-tinta inline-flex size-7 items-center justify-center"
              aria-label={`Quitar ${row.shortName} de la comparación`}
            >
              <X aria-hidden className="size-3.5" strokeWidth={2.25} />
            </button>
          </span>
        ))}

        {selectedIds.length < MAX_COMPARISON ? (
          <span className="inline-flex items-center gap-2">
            <label htmlFor={selectId} className="solo-lectores">
              Agregar una jurisdicción a la comparación
            </label>
            <span className="border-linea-fuerte relative inline-flex items-center gap-1.5 border border-dashed py-1 pr-2 pl-2.5 text-sm">
              <Plus aria-hidden className="text-tinta-suave size-3.5" strokeWidth={2.25} />
              <select
                id={selectId}
                value=""
                onChange={(event) => add(event.target.value)}
                className="text-tinta-media min-h-8 cursor-pointer appearance-none bg-transparent pr-1 text-sm"
              >
                <option value="">Agregar jurisdicción</option>
                {available.map((province) => (
                  <option key={province.id} value={province.id}>
                    {province.name}
                  </option>
                ))}
              </select>
            </span>
          </span>
        ) : (
          <span className="text-tinta-suave text-xs">
            Máximo {MAX_COMPARISON} jurisdicciones a la vez
          </span>
        )}

        {selectedIds.length > 0 ? (
          <Button
            variant="link"
            size="inline"
            className="ml-auto text-sm"
            onClick={() => onChange([])}
          >
            Vaciar comparación
          </Button>
        ) : null}
      </div>

      {rows.length === 0 ? (
        <p className="text-tinta-media py-10 text-center text-sm">
          Elegí al menos una jurisdicción para comparar.
        </p>
      ) : (
        <>
          <div className="grid gap-x-8 gap-y-8 py-8 md:grid-cols-3">
            {rows.map((row, index) => (
              <article key={row.provinceId}>
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-editorial text-tinta text-lg leading-tight font-semibold">
                    {row.shortName}
                  </h3>
                  <span className="text-tinta-suave text-xs">{row.regionName}</span>
                </div>

                <p className="cifra font-editorial text-tinta mt-3 text-[2.5rem] leading-none font-semibold tracking-[-0.02em]">
                  {formatPercent(row.dispersionIndex)}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <ChangeIndicator value={row.monthlyChange} label="vs. mes anterior" />
                </div>
                <p className="text-tinta-media tabular mt-1 text-sm">
                  {formatPointsShort(row.nationalDifference)}{" "}
                  <span className="text-tinta-suave text-xs">
                    {row.nationalDifference >= 0 ? "sobre" : "bajo"} el promedio nacional
                  </span>
                </p>

                <div className="mt-4">
                  <LevelBadge level={row.level} short />
                </div>

                <Sparkline
                  points={row.series}
                  color={SERIES_COLORS[index]}
                  dash={SERIES_DASH[index]}
                  label={`Evolución de ${row.shortName} en los últimos doce meses`}
                />

                <ul className="border-linea mt-4 space-y-1.5 border-t pt-4 text-sm">
                  {row.categories
                    .filter((c) => Number.isFinite(c.value))
                    .sort((a, b) => b.value - a.value)
                    .slice(0, 3)
                    .map((category) => (
                      <li key={category.categoryId} className="flex items-baseline justify-between gap-3">
                        <span className="text-tinta-media truncate">{category.categoryName}</span>
                        <span className="tabular text-tinta shrink-0 font-medium">
                          {formatPercent(category.value)}
                        </span>
                      </li>
                    ))}
                </ul>

                <p className="text-tinta-suave tabular mt-4 text-xs">
                  {formatInteger(row.storesCount)} sucursales ·{" "}
                  {formatInteger(row.observationsCount)} observaciones
                </p>
                <p className="text-tinta-suave text-xs">{CONFIDENCE_LABELS[row.confidenceLevel]}</p>
              </article>
            ))}
          </div>

          <TableDisclosure label="Ver la comparación en una tabla" className="border-t-0">
            <AccessibleDataTable
              caption="Comparación de jurisdicciones."
              rows={rows}
              rowKey={(row) => row.provinceId}
              columns={[
                { key: "prov", header: "Jurisdicción", width: "11rem", render: (r) => r.provinceName },
                { key: "region", header: "Región", render: (r) => r.regionName },
                {
                  key: "disp",
                  header: "Dispersión",
                  align: "right",
                  render: (r) => <span className="tabular">{formatPercent(r.dispersionIndex)}</span>,
                },
                {
                  key: "nac",
                  header: "vs. nacional",
                  align: "right",
                  render: (r) => <span className="tabular">{formatPointsShort(r.nationalDifference)}</span>,
                },
                {
                  key: "mes",
                  header: "vs. mes anterior",
                  align: "right",
                  render: (r) => <span className="tabular">{formatPointsShort(r.monthlyChange)}</span>,
                },
                { key: "nivel", header: "Nivel", render: (r) => <LevelBadge level={r.level} short /> },
                {
                  key: "obs",
                  header: "Observaciones",
                  align: "right",
                  render: (r) => <span className="tabular">{formatInteger(r.observationsCount)}</span>,
                },
              ]}
            />
          </TableDisclosure>
        </>
      )}
    </div>
  );
}

/** Minigráfico de doce meses. Decorativo para el lector visual, descrito para el resto. */
export function Sparkline({
  points,
  color,
  dash,
  label,
  width = 200,
}: {
  points: { period: string; value: number }[];
  color: string;
  dash?: string;
  label: string;
  /** Ancho del `viewBox`. Conviene acercarlo al ancho real del contenedor. */
  width?: number;
}) {
  const values = points.map((p) => p.value).filter(Number.isFinite);
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const w = width;
  const h = 44;
  const d = points
    .map((point, index) => {
      const x = (index / (points.length - 1)) * w;
      const y = h - ((point.value - min) / span) * (h - 6) - 3;
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="xMinYMid meet"
      className="mt-4 h-11 w-full"
      role="img"
      aria-label={`${label}. De ${formatPercent(values[0])} a ${formatPercent(values[values.length - 1])}.`}
    >
      <path d={d} fill="none" stroke={color} strokeWidth={1.75} strokeDasharray={dash} />
    </svg>
  );
}

export { MAX_COMPARISON };
