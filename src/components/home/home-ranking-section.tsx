"use client";

import * as React from "react";
import type { CategoryRecord, TimeWindow } from "@/data/types";
import { WINDOW_LABEL } from "@/lib/repository/labels";
import { CategoryRanking } from "@/components/viz/category-ranking";
import { cn } from "@/lib/utils";

const WINDOWS: TimeWindow[] = ["mes", "6m", "12m"];

/**
 * Ranking de la portada con selector de ventana temporal.
 *
 * Las tres ventanas llegan calculadas desde el servidor. Cambiar de ventana no
 * pide nada: es una comparación, y una comparación que tarda deja de ser una
 * comparación.
 */
export function HomeRankingSection({
  byWindow,
}: {
  byWindow: Record<TimeWindow, CategoryRecord[]>;
}) {
  const [window, setWindow] = React.useState<TimeWindow>("mes");

  return (
    <div>
      <div
        role="radiogroup"
        aria-label="Elegir período de comparación"
        className="border-linea-fuerte mb-8 inline-flex border"
      >
        {WINDOWS.map((option) => (
          <button
            key={option}
            role="radio"
            aria-checked={window === option}
            onClick={() => setWindow(option)}
            className={cn(
              "border-linea-fuerte min-h-10 border-r px-3.5 text-sm transition-colors last:border-r-0 sm:px-4",
              window === option
                ? "bg-azul text-papel font-medium"
                : "text-tinta-media hover:bg-marfil-hondo",
            )}
          >
            {WINDOW_LABEL[option]}
          </button>
        ))}
      </div>

      <CategoryRanking categories={byWindow[window]} window={window} />
    </div>
  );
}
