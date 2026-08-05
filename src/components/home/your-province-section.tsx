"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, MapPin } from "lucide-react";
import type { Period, Province, ProvinceComparisonRow } from "@/data/types";
import { describeYourProvince } from "@/lib/insight";
import { storeMyProvinceSlug, useMyProvinceSlug } from "@/lib/preferences";
import { formatInteger, formatPercent } from "@/lib/format";
import { CONFIDENCE_LABELS, LEVEL_MEANING } from "@/lib/stats";
import { ChangeIndicator, LevelBadge } from "@/components/ui/badges";
import { Button } from "@/components/ui/button";
import { Sparkline } from "@/components/viz/province-comparison";

/**
 * «¿Y en tu provincia?»
 *
 * La única pieza personalizada del sitio. La portada cuenta la historia
 * nacional; este bloque responde la pregunta que trae la mayoría de la gente:
 * cómo está el lugar donde compro yo. La elección se guarda en el dispositivo
 * —ver `src/lib/preferences.ts`— y en la próxima visita el bloque ya viene
 * armado, sin cuentas ni seguimiento.
 *
 * Los datos llegan precalculados para las 24 jurisdicciones, igual que en el
 * mapa: cambiar de provincia no dispara ninguna petición.
 */
export function YourProvinceSection({
  provinces,
  rows,
  period,
}: {
  provinces: Province[];
  rows: ProvinceComparisonRow[];
  period: Period;
}) {
  const storedSlug = useMyProvinceSlug();
  const slug = storedSlug && provinces.some((p) => p.slug === storedSlug) ? storedSlug : null;
  const selectId = React.useId();

  const choose = (next: string | null) => storeMyProvinceSlug(next);

  const province = provinces.find((p) => p.slug === slug) ?? null;
  const row = province ? (rows.find((r) => r.provinceId === province.id) ?? null) : null;

  return (
    <div>
      <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
        <div className="flex w-full max-w-[19rem] flex-col gap-1">
          <label
            htmlFor={selectId}
            className="text-tinta-suave text-[0.6875rem] leading-none font-medium"
          >
            Tu jurisdicción
          </label>
          <div className="relative">
            <select
              id={selectId}
              value={slug ?? ""}
              onChange={(event) => choose(event.target.value || null)}
              className="border-linea-fuerte text-tinta hover:border-azul min-h-11 w-full cursor-pointer appearance-none border bg-transparent py-2 pr-8 pl-2.5 text-sm transition-colors"
            >
              <option value="">Elegí tu jurisdicción</option>
              {provinces.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.name}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden
              className="text-tinta-suave pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2"
              strokeWidth={2}
            />
          </div>
        </div>

        {slug ? (
          <Button variant="ghost" size="sm" onClick={() => choose(null)}>
            Olvidar mi elección
          </Button>
        ) : (
          <p className="text-tinta-suave pb-2.5 text-xs leading-relaxed">
            Queda guardada sólo en este dispositivo.
          </p>
        )}
      </div>

      <div aria-live="polite" className="mt-8">
        {!row || !province ? (
          <div className="border-linea text-tinta-media flex max-w-2xl flex-col items-start gap-3 border p-6 text-sm">
            <MapPin aria-hidden className="text-tinta-suave size-5" strokeWidth={1.75} />
            <p className="text-tinta font-editorial text-lg leading-snug font-semibold">
              Todavía no elegiste una jurisdicción
            </p>
            <p className="leading-relaxed">
              Elegila arriba y este bloque te va a mostrar cómo está, en qué categorías conviene
              comparar ahí y cómo evolucionó en el último año. La próxima vez que entres ya va a
              estar armado.
            </p>
          </div>
        ) : (
          <ProvinceSummary row={row} province={province} period={period} />
        )}
      </div>
    </div>
  );
}

function ProvinceSummary({
  row,
  province,
  period,
}: {
  row: ProvinceComparisonRow;
  province: Province;
  period: Period;
}) {
  const sinDatos = !Number.isFinite(row.dispersionIndex);
  const topCategories = row.categories
    .filter((c) => Number.isFinite(c.value))
    .sort((a, b) => b.value - a.value)
    .slice(0, 3);

  return (
    <div>
      <p className="font-editorial text-tinta max-w-3xl text-[1.375rem] leading-[1.3] font-semibold text-balance sm:text-[1.75rem]">
        {describeYourProvince(row, period)}
      </p>

      {sinDatos ? null : (
        <div className="mt-9 grid gap-x-16 gap-y-9 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <div>
            <div className="flex items-end gap-4">
              <p className="cifra font-editorial text-tinta text-[3.25rem] leading-[0.92] font-semibold tracking-[-0.03em] sm:text-[4rem]">
                {formatPercent(row.dispersionIndex)}
              </p>
              <div className="pb-1.5">
                <p className="text-tinta-suave text-xs">de dispersión de precios</p>
                <ChangeIndicator value={row.monthlyChange} label="vs. mes anterior" />
              </div>
            </div>

            <div className="mt-4">
              <LevelBadge level={row.level} />
            </div>
            <p className="text-tinta-media mt-3 max-w-xl text-sm leading-relaxed text-pretty">
              {LEVEL_MEANING[row.level]}
            </p>

            <Sparkline
              points={row.series}
              color="var(--color-azul)"
              width={460}
              label={`Evolución de ${row.shortName} en los últimos doce meses`}
            />
            <p className="text-tinta-suave mt-1 text-xs">Últimos doce meses</p>
          </div>

          <div>
            <h3 className="font-editorial text-tinta text-lg leading-tight font-semibold">
              Dónde conviene comparar en {row.shortName}
            </h3>
            <ol className="border-linea divide-linea mt-4 divide-y border-t">
              {topCategories.map((category, index) => (
                <li key={category.categoryId}>
                  <Link
                    href={`/explorar?provincia=${province.slug}&categoria=${category.categoryId}`}
                    className="group hover:bg-marfil-tenue -mx-2 flex items-baseline gap-3 px-2 py-3 transition-colors"
                  >
                    <span
                      aria-hidden
                      className="cifra font-editorial text-tinta-suave text-lg leading-none font-semibold"
                    >
                      {index + 1}
                    </span>
                    <span className="text-tinta group-hover:text-azul min-w-0 flex-1 truncate font-medium transition-colors">
                      <span className="solo-lectores">Puesto {index + 1}: </span>
                      {category.categoryName}
                    </span>
                    <span className="cifra text-tinta shrink-0 font-semibold">
                      {formatPercent(category.value)}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>

            <p className="text-tinta-suave tabular mt-4 text-xs">
              {formatInteger(row.storesCount)} sucursales ·{" "}
              {formatInteger(row.observationsCount)} observaciones de precio ·{" "}
              {CONFIDENCE_LABELS[row.confidenceLevel]}
            </p>
          </div>
        </div>
      )}

      <div className="mt-9 flex flex-wrap gap-3">
        <Button asChild variant="primary" size="md">
          <Link href={`/explorar?provincia=${province.slug}`}>
            Explorar {row.shortName} en detalle
            <ArrowRight aria-hidden className="size-4" strokeWidth={2} />
          </Link>
        </Button>
        <Button asChild variant="secondary" size="md">
          <Link href={`/explorar?comparar=${province.slug}`}>
            Comparar con otras jurisdicciones
          </Link>
        </Button>
      </div>
    </div>
  );
}
