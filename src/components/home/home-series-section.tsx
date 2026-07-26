"use client";

import * as React from "react";
import type { Category, HistoricalSeries } from "@/data/types";
import { HistoricalChart, DynamicInsight } from "@/components/viz/historical-chart";
import { cn } from "@/lib/utils";

/**
 * Serie histórica de la portada.
 *
 * Las ocho series —la nacional sola y la nacional con cada categoría— llegan
 * calculadas. El selector es un grupo de radios y no un desplegable porque son
 * pocas opciones y verlas todas a la vez es parte de la información: se lee de
 * un vistazo cuáles son las categorías del índice.
 */
export function HomeSeriesSection({
  categories,
  seriesByCategory,
  nationalSeries,
}: {
  categories: Category[];
  seriesByCategory: Record<string, HistoricalSeries>;
  nationalSeries: HistoricalSeries;
}) {
  const [categoryId, setCategoryId] = React.useState<string | null>(null);
  const series = categoryId ? (seriesByCategory[categoryId] ?? nationalSeries) : nationalSeries;

  return (
    <div>
      <fieldset className="border-linea mb-9 border-t pt-5">
        <legend className="text-tinta-suave mb-3 text-[0.6875rem] font-medium">
          Sumar una categoría a la serie nacional
        </legend>
        <div className="flex flex-wrap gap-2">
          <Chip active={categoryId === null} onClick={() => setCategoryId(null)}>
            Sólo el promedio nacional
          </Chip>
          {categories.map((category) => (
            <Chip
              key={category.id}
              active={categoryId === category.id}
              onClick={() => setCategoryId(category.id)}
            >
              {category.name}
            </Chip>
          ))}
        </div>
      </fieldset>

      <HistoricalChart series={series} height={360} />
      <DynamicInsight className="mt-8">{series.insight}</DynamicInsight>
    </div>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "min-h-9 border px-3 text-sm transition-colors",
        active
          ? "border-azul bg-azul text-papel font-medium"
          : "border-linea-fuerte text-tinta-media hover:border-azul hover:text-azul",
      )}
    >
      {children}
    </button>
  );
}
