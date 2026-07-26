"use client";

import * as React from "react";
import { geoConicEqualArea, geoPath, type GeoPermissibleObjects } from "d3-geo";
import { feature } from "topojson-client";
import type { FeatureCollection, Geometry } from "geojson";
import type { Topology, GeometryCollection } from "topojson-specification";
import type { MetricDefinition, ProvinceRecord } from "@/data/types";
import type { ColorScale } from "@/lib/viz/scales";
import { formatDecimal, formatPercent, formatPointsShort } from "@/lib/format";
import { Skeleton } from "@/components/ui/states";
import { cn } from "@/lib/utils";

/** Relación de aspecto del lienzo. Argentina entra cómoda en 1:1,85. */
const VIEW_W = 520;
const VIEW_H = 960;

type ProvinceProps = { id: string; iso: string; nombre: string; nombreCorto: string };

/**
 * Mapa coroplético de las 24 jurisdicciones.
 *
 * Decisiones que valen la pena explicar:
 *
 * - **Proyección cónica de igual área** (Albers, paralelos −30 y −50). En un
 *   coroplético el área es información: una proyección que agranda la Patagonia
 *   le da un peso visual que sus datos no tienen. Mercator, que es el default
 *   de cualquier librería de mapas, estira Tierra del Fuego casi al triple.
 *
 * - **SVG y no canvas.** Cada jurisdicción es un `<path>` que recibe foco, se
 *   activa con Enter y anuncia su valor. En un canvas habría que reimplementar
 *   todo eso a mano, y normalmente no se implementa.
 *
 * - **La geometría se pide aparte.** No entra en el bundle de JavaScript: son
 *   45 KB que se piden cuando el componente se monta, con su propio estado de
 *   carga.
 *
 * - **CABA sale del mapa.** Es la jurisdicción de mayor dispersión del país y
 *   mide dos píxeles: se dibuja además como un recuadro con guía, del tamaño
 *   táctil mínimo.
 */
export function ArgentinaPriceMap({
  provinces,
  metric,
  scale,
  selectedId,
  onSelect,
  className,
}: {
  provinces: ProvinceRecord[];
  metric: MetricDefinition;
  scale: ColorScale;
  selectedId: string | null;
  onSelect: (provinceId: string | null) => void;
  className?: string;
}) {
  const [geo, setGeo] = React.useState<FeatureCollection<Geometry, ProvinceProps> | null>(null);
  const [failed, setFailed] = React.useState(false);
  const [hoveredId, setHoveredId] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    fetch("/geo/provincias-ar.topo.json")
      .then((response) => {
        if (!response.ok) throw new Error(String(response.status));
        return response.json();
      })
      .then((topology: Topology<{ provincias: GeometryCollection<ProvinceProps> }>) => {
        if (cancelled) return;
        setGeo(
          feature(topology, topology.objects.provincias) as FeatureCollection<
            Geometry,
            ProvinceProps
          >,
        );
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const byId = React.useMemo(
    () => new Map(provinces.map((p) => [p.provinceId, p])),
    [provinces],
  );

  const { paths, cabaCentroid } = React.useMemo(() => {
    if (!geo) return { paths: [], cabaCentroid: null as [number, number] | null };
    const projection = geoConicEqualArea()
      .rotate([64, 0])
      .center([0, -38])
      .parallels([-30, -50])
      .fitExtent(
        [
          [14, 14],
          [VIEW_W - 14, VIEW_H - 14],
        ],
        geo as unknown as GeoPermissibleObjects,
      );
    const path = geoPath(projection);
    const caba = geo.features.find((f) => f.properties.id === "02");
    return {
      paths: geo.features.map((f) => ({
        id: f.properties.id,
        name: f.properties.nombre,
        shortName: f.properties.nombreCorto,
        d: path(f as unknown as GeoPermissibleObjects) ?? "",
      })),
      cabaCentroid: caba
        ? (path.centroid(caba as unknown as GeoPermissibleObjects) as [number, number])
        : null,
    };
  }, [geo]);

  const activeId = hoveredId ?? selectedId;

  if (failed) {
    return (
      <div
        className={cn(
          "border-linea bg-marfil-tenue text-tinta-media flex min-h-64 items-center justify-center border p-8 text-center text-sm",
          className,
        )}
      >
        No pudimos cargar el mapa. Los mismos datos están disponibles en la tabla de abajo.
      </div>
    );
  }

  if (!geo) {
    return (
      <div className={className}>
        <Skeleton className="aspect-[520/960] w-full" />
        <span className="solo-lectores">Cargando el mapa de la Argentina…</span>
      </div>
    );
  }

  return (
    <div className={cn("relative", className)}>
      <svg
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        className="h-auto w-full"
        role="group"
        aria-label={`Mapa de la Argentina por jurisdicción. Indicador: ${metric.label}. Usá Tab para recorrer las jurisdicciones y Enter para seleccionar una.`}
      >
        <defs>
          {/* La trama, y no un color más, es lo que marca «sin datos suficientes». */}
          <pattern
            id="trama-sin-datos"
            width="6"
            height="6"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="6" height="6" fill="var(--color-marfil-hondo)" />
            <line x1="0" y1="0" x2="0" y2="6" stroke="var(--color-linea-fuerte)" strokeWidth="1.5" />
          </pattern>
        </defs>

        {paths.map((province) => {
          const record = byId.get(province.id);
          const hasValue = record?.value !== null && record?.value !== undefined;
          const isActive = activeId === province.id;
          const isSelected = selectedId === province.id;

          return (
            <path
              key={province.id}
              d={province.d}
              className="foco-sobre-color cursor-pointer transition-[fill,stroke] duration-150 outline-none"
              fill={hasValue ? scale.colorFor(record.value) : "url(#trama-sin-datos)"}
              stroke={isActive ? "var(--color-tinta)" : "var(--color-marfil)"}
              strokeWidth={isActive ? 2 : 0.75}
              strokeLinejoin="round"
              tabIndex={0}
              role="button"
              aria-pressed={isSelected}
              aria-label={describeProvince(record, province.name, metric)}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") setHoveredId(province.id);
              }}
              onPointerLeave={(event) => {
                if (event.pointerType === "mouse") setHoveredId(null);
              }}
              onFocus={() => setHoveredId(province.id)}
              onBlur={() => setHoveredId(null)}
              onClick={() => onSelect(isSelected ? null : province.id)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onSelect(isSelected ? null : province.id);
                }
              }}
            />
          );
        })}

        {/* Recuadro de CABA: mismo relleno, tamaño alcanzable. */}
        {cabaCentroid ? (
          <CabaInset
            centroid={cabaCentroid}
            record={byId.get("02")}
            scale={scale}
            metric={metric}
            isActive={activeId === "02"}
            isSelected={selectedId === "02"}
            onSelect={onSelect}
            onHover={setHoveredId}
          />
        ) : null}
      </svg>

      {/* Lectura al pasar el cursor. En táctil no aparece: ahí manda el panel. */}
      {hoveredId ? <HoverCard record={byId.get(hoveredId)} metric={metric} /> : null}
    </div>
  );
}

function CabaInset({
  centroid,
  record,
  scale,
  metric,
  isActive,
  isSelected,
  onSelect,
  onHover,
}: {
  centroid: [number, number];
  record: ProvinceRecord | undefined;
  scale: ColorScale;
  metric: MetricDefinition;
  isActive: boolean;
  isSelected: boolean;
  onSelect: (id: string | null) => void;
  onHover: (id: string | null) => void;
}) {
  const [cx, cy] = centroid;
  const boxX = cx + 58;
  const boxY = cy - 18;
  const size = 30;
  const hasValue = record?.value !== null && record?.value !== undefined;

  return (
    <g>
      <line
        x1={cx + 3}
        y1={cy}
        x2={boxX}
        y2={boxY + size / 2}
        stroke="var(--color-linea-fuerte)"
        strokeWidth={1}
      />
      <rect
        x={boxX}
        y={boxY}
        width={size}
        height={size}
        className="foco-sobre-color cursor-pointer outline-none"
        fill={hasValue ? scale.colorFor(record.value) : "url(#trama-sin-datos)"}
        stroke={isActive ? "var(--color-tinta)" : "var(--color-linea-fuerte)"}
        strokeWidth={isActive ? 2 : 1}
        tabIndex={0}
        role="button"
        aria-pressed={isSelected}
        aria-label={describeProvince(record, "Ciudad Autónoma de Buenos Aires", metric)}
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse") onHover("02");
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === "mouse") onHover(null);
        }}
        onFocus={() => onHover("02")}
        onBlur={() => onHover(null)}
        onClick={() => onSelect(isSelected ? null : "02")}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onSelect(isSelected ? null : "02");
          }
        }}
      />
      <text
        x={boxX + size + 6}
        y={boxY + size / 2 + 4}
        className="fill-tinta-media text-[13px]"
        aria-hidden
      >
        CABA
      </text>
    </g>
  );
}

/** Lectura rápida al pasar el cursor. El detalle completo vive en el panel. */
function HoverCard({
  record,
  metric,
}: {
  record: ProvinceRecord | undefined;
  metric: MetricDefinition;
}) {
  if (!record) return null;
  return (
    <div
      aria-hidden
      className="border-linea-fuerte bg-papel pointer-events-none absolute top-3 left-3 max-w-[15rem] border px-3 py-2"
    >
      <p className="text-tinta text-sm font-medium">{record.shortName}</p>
      <p className="cifra text-tinta text-lg leading-tight font-semibold">
        {formatMetricValue(record.value, metric)}
      </p>
      <p className="text-tinta-suave text-xs">{metric.label}</p>
    </div>
  );
}

export function formatMetricValue(value: number | null, metric: MetricDefinition): string {
  if (value === null || !Number.isFinite(value)) return "Sin datos";
  if (metric.unit === "porcentaje") return formatPercent(value);
  if (metric.unit === "puntos") return formatPointsShort(value);
  return formatDecimal(value);
}

function describeProvince(
  record: ProvinceRecord | undefined,
  name: string,
  metric: MetricDefinition,
): string {
  if (!record || record.value === null) {
    return `${name}: sin observaciones suficientes para publicar un valor.`;
  }
  return `${name}: ${formatMetricValue(record.value, metric)} de ${metric.label.toLowerCase()}. Enter para ver el detalle.`;
}
