"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { MetricId, ProvinceRecord } from "@/data/types";
import { resolveMetric } from "@/data/categories";
import { buildScaleForMetric } from "@/lib/viz/scales";
import { describeMap } from "@/lib/insight";
import { formatInteger, formatPointsShort } from "@/lib/format";
import { ArgentinaPriceMap, formatMetricValue } from "@/components/viz/argentina-price-map";
import { MapLegend } from "@/components/viz/map-legend";
import { ProvinceDetailPanel } from "@/components/viz/province-detail-panel";
import { AccessibleDataTable, TableDisclosure } from "@/components/ui/data-table";
import { LevelBadge } from "@/components/ui/badges";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Mapa de la portada.
 *
 * Recibe los datos ya calculados para los cuatro indicadores, así cambiar de
 * indicador no dispara ninguna petición: la lectura del mapa es exploratoria y
 * una espera de medio segundo por cada clic la mata.
 *
 * La selección no se sincroniza con la URL acá. En la portada el mapa es una
 * pieza de la narrativa; quien quiere una vista para compartir tiene el
 * explorador, y hasta ahí lleva el enlace del pie.
 */
export function HomeMapSection({
  byMetric,
  metrics,
}: {
  byMetric: Record<MetricId, ProvinceRecord[]>;
  metrics: MetricId[];
}) {
  const [metricId, setMetricId] = React.useState<MetricId>("dispersion");
  const [selectedId, setSelectedId] = React.useState<string | null>(null);

  const metric = resolveMetric(metricId);
  const provinces = byMetric[metricId] ?? [];
  const values = provinces
    .map((p) => p.value)
    .filter((v): v is number => v !== null && Number.isFinite(v));
  const scale = React.useMemo(() => buildScaleForMetric(metric, values), [metric, values]);
  const selected = provinces.find((p) => p.provinceId === selectedId) ?? null;
  const missingCount = provinces.filter((p) => p.value === null).length;

  return (
    <div>
      <fieldset className="border-linea mb-9 border-t pt-5">
        <legend className="solo-lectores">Elegir indicador para el mapa</legend>
        <div className="flex flex-wrap gap-x-6 gap-y-2.5">
          {metrics.map((id) => {
            const option = resolveMetric(id);
            return (
              <label
                key={id}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-2 text-sm transition-colors",
                  id === metricId ? "text-azul font-medium" : "text-tinta-media hover:text-tinta",
                )}
              >
                <input
                  type="radio"
                  name="indicador-mapa"
                  value={id}
                  checked={id === metricId}
                  onChange={() => setMetricId(id)}
                  className="accent-azul size-4"
                />
                {option.label}
                {option.demoOnly ? (
                  <span className="text-tinta-suave text-xs">(demostrativo)</span>
                ) : null}
              </label>
            );
          })}
        </div>
      </fieldset>

      <p className="solo-lectores">{describeMap(provinces, metric.label)}</p>

      <div className="grid justify-center gap-10 lg:grid-cols-[23rem_minmax(0,30rem)] lg:justify-start lg:gap-16 xl:gap-24">
        <div className="mx-auto w-full max-w-[21rem] sm:max-w-[23rem]">
          <ArgentinaPriceMap
            provinces={provinces}
            metric={metric}
            scale={scale}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
        </div>

        <div>
          <MapLegend scale={scale} metric={metric} hasMissing={missingCount > 0} />
          <ProvinceDetailPanel record={selected} className="mt-8" />
          <Button asChild variant="secondary" size="md" className="mt-6 w-full">
            <Link href="/explorar?vista=mapa">
              Abrir en el explorador
              <ArrowRight aria-hidden className="size-4" strokeWidth={2} />
            </Link>
          </Button>
        </div>
      </div>

      <TableDisclosure label="Ver el mapa en una tabla" className="mt-10">
        <AccessibleDataTable
          caption={`${metric.label} por jurisdicción.`}
          rows={[...provinces].sort((a, b) => (b.value ?? -Infinity) - (a.value ?? -Infinity))}
          rowKey={(row) => row.provinceId}
          highlightRow={(row) => row.provinceId === selectedId}
          columns={[
            { key: "prov", header: "Jurisdicción", width: "12rem", render: (r) => r.provinceName },
            { key: "region", header: "Región", render: (r) => r.regionName },
            {
              key: "value",
              header: metric.label,
              align: "right",
              render: (r) => <span className="tabular">{formatMetricValue(r.value, metric)}</span>,
            },
            {
              key: "nac",
              header: "vs. nacional",
              align: "right",
              render: (r) => (
                <span className="tabular">
                  {Number.isFinite(r.nationalDifference)
                    ? formatPointsShort(r.nationalDifference)
                    : "—"}
                </span>
              ),
            },
            {
              key: "nivel",
              header: "Nivel",
              render: (r) =>
                r.level ? (
                  <LevelBadge level={r.level} short />
                ) : (
                  <span className="text-tinta-suave text-xs">Sin datos suficientes</span>
                ),
            },
            {
              key: "suc",
              header: "Sucursales",
              align: "right",
              render: (r) => <span className="tabular">{formatInteger(r.storesCount)}</span>,
            },
            {
              key: "obs",
              header: "Observaciones",
              align: "right",
              render: (r) => <span className="tabular">{formatInteger(r.observationsCount)}</span>,
            },
          ]}
        />
      </TableDisclosure>

      <p className="text-tinta-suave mt-6 text-xs leading-relaxed">
        Geometría de las 24 jurisdicciones a partir de Natural Earth (dominio público), con los
        identificadores oficiales del servicio de normalización geográfica de datos.gob.ar.
        Proyección cónica de igual área, para que el tamaño de cada jurisdicción en el mapa sea
        proporcional a su superficie real.
      </p>
    </div>
  );
}
