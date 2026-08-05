"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronDown, RotateCcw, SlidersHorizontal, X } from "lucide-react";
import type { FilterCatalog } from "@/data/types";
import {
  countActiveFilters,
  defaultExplorerState,
  hasActiveFilters,
  type ExplorerState,
} from "@/lib/filters";
import { WINDOW_LABEL } from "@/lib/repository/labels";
import { formatPeriodCapitalized } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/section";
import { cn } from "@/lib/utils";

/**
 * Barra de filtros del explorador.
 *
 * Pegajosa pero discreta: una fila de selectores sobre el fondo del sitio, sin
 * caja ni sombra. En teléfono se convierte en un botón que abre un cajón, con
 * un contador de filtros activos para que nadie se pregunte por qué ve pocos
 * datos.
 *
 * Los selectores son `<select>` nativos a propósito. En un teléfono el
 * selector del sistema es más rápido y más accesible que cualquier lista
 * personalizada, y acá no hay ningún requisito que lo justifique.
 */
export function FilterBar({
  catalog,
  state,
  onChange,
  pending = false,
}: {
  catalog: FilterCatalog;
  state: ExplorerState;
  onChange: (next: Partial<ExplorerState>) => void;
  pending?: boolean;
}) {
  const active = hasActiveFilters(state, catalog);
  const activeCount = countActiveFilters(state, catalog);
  const [drawerOpen, setDrawerOpen] = React.useState(false);

  const reset = () => onChange(defaultExplorerState(catalog));

  const fields = (
    <>
      <Field label="Período" id="filtro-periodo" width="lg:w-[8.5rem]">
        <select
          id="filtro-periodo"
          value={state.period}
          onChange={(event) => onChange({ period: event.target.value })}
        >
          {catalog.periods.map((period) => (
            <option key={period} value={period}>
              {formatPeriodCapitalized(period)}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Ventana" id="filtro-ventana" width="lg:w-[9.5rem]">
        <select
          id="filtro-ventana"
          value={state.window}
          onChange={(event) =>
            onChange({ window: event.target.value as ExplorerState["window"] })
          }
        >
          {(["mes", "6m", "12m"] as const).map((window) => (
            <option key={window} value={window}>
              {WINDOW_LABEL[window]}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Región" id="filtro-region" width="lg:w-[10rem]">
        <select
          id="filtro-region"
          value={state.regionId ?? ""}
          onChange={(event) =>
            onChange({
              regionId: (event.target.value || null) as ExplorerState["regionId"],
              // Región y provincia no se combinan: elegir una limpia la otra.
              provinceSlug: event.target.value ? null : state.provinceSlug,
            })
          }
        >
          <option value="">Todo el país</option>
          {catalog.regions.map((region) => (
            <option key={region.id} value={region.id}>
              {region.fullName}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Jurisdicción" id="filtro-provincia" width="lg:w-[11rem]">
        <select
          id="filtro-provincia"
          value={state.provinceSlug ?? ""}
          onChange={(event) =>
            onChange({
              provinceSlug: event.target.value || null,
              regionId: event.target.value ? null : state.regionId,
            })
          }
        >
          <option value="">Todas</option>
          {catalog.provinces.map((province) => (
            <option key={province.slug} value={province.slug}>
              {province.name}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Categoría" id="filtro-categoria" width="lg:w-[10rem]">
        <select
          id="filtro-categoria"
          value={state.categoryId ?? ""}
          onChange={(event) => onChange({ categoryId: event.target.value || null })}
        >
          <option value="">Todas</option>
          {catalog.categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Indicador" id="filtro-indicador" width="lg:w-[13rem]">
        <select
          id="filtro-indicador"
          value={state.metric}
          onChange={(event) =>
            onChange({ metric: event.target.value as ExplorerState["metric"] })
          }
        >
          {catalog.metrics.map((metric) => (
            <option key={metric.id} value={metric.id}>
              {metric.label}
              {metric.demoOnly ? " (demostrativo)" : ""}
            </option>
          ))}
        </select>
      </Field>
    </>
  );

  return (
    <div
      className={cn(
        "border-linea bg-marfil sticky top-16 z-30 border-b transition-opacity",
        pending && "opacity-60",
      )}
      aria-busy={pending}
    >
      <Container width="ancho">
        {/* Escritorio */}
        <div className="hidden items-end gap-x-5 gap-y-3 py-3.5 lg:flex lg:flex-wrap">
          {fields}
          <Button
            variant="ghost"
            size="sm"
            onClick={reset}
            disabled={!active}
            className="ml-auto shrink-0"
          >
            <RotateCcw aria-hidden className="size-3.5" strokeWidth={2} />
            Restablecer filtros
          </Button>
        </div>

        {/* Teléfono y tablet */}
        <div className="flex items-center justify-between gap-3 py-3 lg:hidden">
          <Dialog.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
            <Dialog.Trigger asChild>
              <Button variant="secondary" size="sm">
                <SlidersHorizontal aria-hidden className="size-4" strokeWidth={2} />
                Filtros
                {activeCount > 0 ? (
                  <span className="bg-azul text-papel tabular ml-1 inline-flex size-5 items-center justify-center rounded-full text-[0.6875rem] font-semibold">
                    {activeCount}
                    <span className="solo-lectores"> filtros activos</span>
                  </span>
                ) : null}
              </Button>
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="bg-tinta/30 fixed inset-0 z-50" />
              <Dialog.Content className="bg-marfil border-linea fixed inset-x-0 bottom-0 z-50 max-h-[85dvh] overflow-y-auto rounded-t-lg border-t px-5 pt-5 pb-8">
                <div className="mb-5 flex items-center justify-between">
                  <Dialog.Title className="font-editorial text-tinta text-xl font-semibold">
                    Filtros
                  </Dialog.Title>
                  <Dialog.Close
                    className="text-tinta -mr-2 inline-flex size-11 items-center justify-center"
                    aria-label="Cerrar filtros"
                  >
                    <X aria-hidden className="size-5" strokeWidth={2} />
                  </Dialog.Close>
                </div>
                <div className="flex flex-col gap-4">{fields}</div>
                <div className="mt-7 flex gap-3">
                  <Button
                    variant="secondary"
                    size="lg"
                    onClick={reset}
                    disabled={!active}
                    className="flex-1"
                  >
                    Restablecer
                  </Button>
                  <Button size="lg" onClick={() => setDrawerOpen(false)} className="flex-1">
                    Ver resultados
                  </Button>
                </div>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>

          <p className="text-tinta-suave truncate text-xs">
            {formatPeriodCapitalized(state.period)}
            {state.categoryId
              ? ` · ${catalog.categories.find((c) => c.id === state.categoryId)?.name}`
              : ""}
          </p>
        </div>
      </Container>
    </div>
  );
}

/**
 * Campo con etiqueta visible.
 *
 * La etiqueta va arriba y no como placeholder: un placeholder desaparece
 * cuando hay un valor elegido, que es justo cuando alguien vuelve a mirar el
 * control para recordar qué era.
 */
function Field({
  label,
  id,
  width = "lg:w-[9rem]",
  children,
}: {
  label: string;
  id: string;
  /**
   * Ancho fijo en escritorio, como clase completa para que Tailwind la
   * encuentre al escanear. Sin ancho fijo cada campo se estira hasta su
   * opción más larga y la fila queda desbalanceada.
   */
  width?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1 lg:shrink-0", width)}>
      <label htmlFor={id} className="text-tinta-suave text-[0.6875rem] leading-none font-medium">
        {label}
      </label>
      <div className="relative">
        <div
          className={cn(
            "[&>select]:border-linea-fuerte [&>select]:text-tinta [&>select]:hover:border-azul [&>select]:min-h-11 [&>select]:w-full [&>select]:cursor-pointer [&>select]:appearance-none [&>select]:border [&>select]:bg-transparent [&>select]:py-2 [&>select]:pr-8 [&>select]:pl-2.5 [&>select]:text-sm [&>select]:truncate [&>select]:transition-colors lg:[&>select]:min-h-9",
          )}
        >
          {children}
        </div>
        <ChevronDown
          aria-hidden
          className="text-tinta-suave pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2"
          strokeWidth={2}
        />
      </div>
    </div>
  );
}
