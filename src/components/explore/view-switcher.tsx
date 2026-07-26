"use client";

import * as ToggleGroup from "@radix-ui/react-toggle-group";
import { BarChart3, LineChart, Map } from "lucide-react";
import { VIEW_LABELS, type ExplorerView } from "@/lib/filters";
import { cn } from "@/lib/utils";

const ICONS: Record<ExplorerView, typeof Map> = {
  mapa: Map,
  ranking: BarChart3,
  evolucion: LineChart,
};

/**
 * Conmutador de vistas.
 *
 * Es un grupo de radios, no tres botones sueltos: las flechas del teclado se
 * mueven entre las opciones y sólo una entra en el orden de tabulación, que es
 * el comportamiento que un lector de pantalla anuncia como «1 de 3».
 */
export function ViewSwitcher({
  value,
  onChange,
  className,
}: {
  value: ExplorerView;
  onChange: (view: ExplorerView) => void;
  className?: string;
}) {
  return (
    <ToggleGroup.Root
      type="single"
      value={value}
      onValueChange={(next) => next && onChange(next as ExplorerView)}
      aria-label="Elegir vista"
      className={cn("border-linea-fuerte inline-flex border", className)}
    >
      {(Object.keys(VIEW_LABELS) as ExplorerView[]).map((view) => {
        const Icon = ICONS[view];
        return (
          <ToggleGroup.Item
            key={view}
            value={view}
            className={cn(
              "border-linea-fuerte inline-flex min-h-10 items-center gap-2 border-r px-3.5 text-sm transition-colors last:border-r-0 sm:px-4",
              "text-tinta-media hover:bg-marfil-hondo",
              "data-[state=on]:bg-azul data-[state=on]:text-papel data-[state=on]:font-medium",
            )}
          >
            <Icon aria-hidden className="size-4" strokeWidth={2} />
            {VIEW_LABELS[view]}
          </ToggleGroup.Item>
        );
      })}
    </ToggleGroup.Root>
  );
}
