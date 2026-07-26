"use client";

import * as React from "react";
import {
  CartesianGrid,
  Label,
  Line,
  LineChart,
  ReferenceDot,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";
import type { HistoricalSeries } from "@/data/types";
import { SERIES_STYLE } from "@/lib/viz/scales";
import { formatPercent, formatPeriod, formatPeriodTick } from "@/lib/format";
import { AccessibleDataTable, TableDisclosure } from "@/components/ui/data-table";
import { cn } from "@/lib/utils";

type SeriesKey = "nacional" | "categoria" | "provincia";

/**
 * Serie histórica de dispersión.
 *
 * Sin tooltip como único camino al dato. El valor de cada línea se imprime al
 * final del trazo y los puntos que importan —máximo, mínimo, el salto más
 * grande— quedan anotados sobre el gráfico. Alguien que llega desde un
 * teléfono, o que no puede usar el hover, tiene que poder leer lo mismo.
 *
 * Las series se distinguen por color y por tipo de trazo a la vez. El trazo
 * sobrevive a la impresión en blanco y negro y al daltonismo; el color, no.
 */
export function HistoricalChart({
  series,
  className,
  height = 340,
}: {
  series: HistoricalSeries;
  className?: string;
  height?: number;
}) {
  const { points, annotations, legend } = series;

  const values = points.flatMap((point) =>
    legend.map((entry) => point[entry.key]).filter((v): v is number => typeof v === "number"),
  );
  const min = Math.min(...values);
  const max = Math.max(...values);
  // Aire suficiente para que las líneas no toquen los bordes ni las etiquetas
  // se corten, pero no tanto como para aplastar la variación contra el centro.
  const pad = Math.max(0.15, (max - min) * 0.14);
  const domain: [number, number] = [
    Math.max(0, Math.floor((min - pad) * 10) / 10),
    Math.ceil((max + pad) * 10) / 10,
  ];

  // En series largas se rotula un mes de cada tres para que el eje respire.
  const tickInterval = points.length > 14 ? 2 : points.length > 8 ? 1 : 0;

  return (
    <div className={className}>
      <ul className="mb-5 flex flex-wrap gap-x-6 gap-y-2">
        {legend.map((entry) => {
          const style = SERIES_STYLE[entry.key];
          return (
            <li key={entry.key} className="flex items-center gap-2 text-sm">
              <svg width="22" height="10" aria-hidden className="shrink-0">
                <line
                  x1="0"
                  y1="5"
                  x2="22"
                  y2="5"
                  stroke={style.color}
                  strokeWidth={style.width}
                  strokeDasharray={style.dash}
                />
              </svg>
              <span className="text-tinta-media">{entry.label}</span>
            </li>
          );
        })}
      </ul>

      <div style={{ height }} aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points} margin={{ top: 24, right: 56, bottom: 8, left: 0 }}>
            <CartesianGrid
              stroke="var(--color-linea)"
              strokeDasharray="0"
              vertical={false}
            />
            <XAxis
              dataKey="period"
              tickLine={false}
              axisLine={{ stroke: "var(--color-linea-fuerte)" }}
              interval={tickInterval}
              tick={{ fill: "var(--color-tinta-suave)", fontSize: 12 }}
              tickFormatter={(period: string, index: number) =>
                formatPeriodTick(period, index === 0 || period.endsWith("-01"))
              }
              minTickGap={4}
            />
            <YAxis
              domain={domain}
              tickLine={false}
              axisLine={false}
              width={44}
              tick={{ fill: "var(--color-tinta-suave)", fontSize: 12 }}
              tickFormatter={(value: number) => formatPercent(value)}
            />

            {legend.map((entry) => {
              const style = SERIES_STYLE[entry.key];
              return (
                <Line
                  key={entry.key}
                  type="monotone"
                  dataKey={entry.key}
                  stroke={style.color}
                  strokeWidth={style.width}
                  strokeDasharray={style.dash}
                  dot={false}
                  activeDot={false}
                  isAnimationActive={false}
                  connectNulls
                />
              );
            })}

            {/* Valor final impreso al costado de cada línea. */}
            {legend.map((entry) => {
              const last = [...points].reverse().find((p) => typeof p[entry.key] === "number");
              if (!last) return null;
              const style = SERIES_STYLE[entry.key];
              return (
                <ReferenceDot
                  key={`fin-${entry.key}`}
                  x={last.period}
                  y={last[entry.key] as number}
                  r={3.5}
                  fill={style.color}
                  stroke="var(--color-marfil)"
                  strokeWidth={2}
                >
                  <Label
                    value={formatPercent(last[entry.key] as number)}
                    position="right"
                    offset={8}
                    fill={style.color}
                    fontSize={13}
                    fontWeight={600}
                  />
                </ReferenceDot>
              );
            })}

            {/* Anotaciones editoriales: máximo, mínimo y mayor salto mensual. */}
            {annotations.map((annotation) => (
              <ReferenceDot
                key={`${annotation.kind}-${annotation.period}`}
                x={annotation.period}
                y={annotation.value}
                r={4}
                fill="var(--color-marfil)"
                stroke="var(--color-tinta)"
                strokeWidth={1.5}
              >
                <Label
                  value={annotation.kind === "maximo" ? "máx." : annotation.kind === "minimo" ? "mín." : "salto"}
                  position="top"
                  offset={9}
                  fill="var(--color-tinta-media)"
                  fontSize={11}
                />
              </ReferenceDot>
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>

      {annotations.length ? (
        <ul className="text-tinta-media border-linea mt-4 space-y-1 border-t pt-4 text-xs">
          {annotations.map((annotation) => (
            <li key={`${annotation.kind}-${annotation.period}`}>{annotation.label}</li>
          ))}
        </ul>
      ) : null}

      <TableDisclosure label="Ver la serie en una tabla">
        <AccessibleDataTable
          caption="Dispersión de precios mes a mes, por serie."
          rows={points}
          rowKey={(row) => row.period}
          dense
          columns={[
            {
              key: "period",
              header: "Mes",
              width: "9rem",
              render: (row) => formatPeriod(row.period),
            },
            ...legend.map((entry) => ({
              key: entry.key,
              header: entry.label,
              align: "right" as const,
              render: (row: (typeof points)[number]) => (
                <span className="tabular">
                  {typeof row[entry.key as SeriesKey] === "number"
                    ? formatPercent(row[entry.key as SeriesKey] as number)
                    : "—"}
                </span>
              ),
            })),
          ]}
        />
      </TableDisclosure>
    </div>
  );
}

/**
 * Conclusión generada a partir de la serie.
 *
 * La escribe el repositorio, no el componente: es un hecho sobre los datos y
 * tiene que seguir siendo cierto cuando los datos cambien.
 */
export function DynamicInsight({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <p
      aria-live="polite"
      className={cn(
        "border-azul text-tinta font-editorial border-l-2 py-1 pl-4 text-[1.0625rem] leading-relaxed text-pretty",
        className,
      )}
    >
      {children}
    </p>
  );
}
