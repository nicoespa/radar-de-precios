"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Share2, Check, MessageCircle } from "lucide-react";
import type {
  CategoryRecord,
  FilterCatalog,
  HistoricalSeries,
  MetricId,
  ProvinceComparisonRow,
  ProvinceRecord,
  TimeWindow,
} from "@/data/types";
import {
  buildExplorerHref,
  defaultExplorerState,
  hasActiveFilters,
  type ExplorerState,
  type ExplorerView,
} from "@/lib/filters";
import { buildScaleForMetric } from "@/lib/viz/scales";
import { describeMap } from "@/lib/insight";
import { resolveMetric } from "@/data/categories";
import { Container } from "@/components/ui/section";
import { Button } from "@/components/ui/button";
import { EmptyFiltersState } from "@/components/ui/states";
import { AccessibleDataTable, TableDisclosure } from "@/components/ui/data-table";
import { LevelBadge } from "@/components/ui/badges";
import { ArgentinaPriceMap, formatMetricValue } from "@/components/viz/argentina-price-map";
import { MapLegend } from "@/components/viz/map-legend";
import { ProvinceDetailPanel } from "@/components/viz/province-detail-panel";
import { CategoryRanking } from "@/components/viz/category-ranking";
import { HistoricalChart, DynamicInsight } from "@/components/viz/historical-chart";
import { ProvinceComparison } from "@/components/viz/province-comparison";
import { FilterBar } from "./filter-bar";
import { ViewSwitcher } from "./view-switcher";
import { formatInteger, formatPercent, formatPointsShort } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Explorador.
 *
 * Todo el estado vive en la URL y el servidor recalcula los datos. Eso hace
 * que las tres vistas compartan filtros sin sincronizar nada a mano: no hay
 * dos copias del estado que puedan divergir, hay una sola, y está en la barra
 * de direcciones.
 *
 * El costo es que cada cambio de filtro es una navegación. Se paga con
 * `useTransition`, que mantiene visible el resultado anterior y atenúa la
 * barra de filtros mientras llega el nuevo, en lugar de vaciar la pantalla.
 */
export function Explorer({
  catalog,
  state,
  ranking,
  provinces,
  series,
  comparison,
  insight,
}: {
  catalog: FilterCatalog;
  state: ExplorerState;
  ranking: CategoryRecord[];
  provinces: ProvinceRecord[];
  series: HistoricalSeries;
  comparison: ProvinceComparisonRow[];
  insight: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();
  const [copied, setCopied] = React.useState(false);

  const update = React.useCallback(
    (patch: Partial<ExplorerState>) => {
      const next = { ...state, ...patch };
      startTransition(() => {
        router.replace(buildExplorerHref(next, catalog), { scroll: false });
      });
    },
    [catalog, router, state],
  );

  const metric = resolveMetric(state.metric);
  const values = provinces
    .map((p) => p.value)
    .filter((v): v is number => v !== null && Number.isFinite(v));
  const scale = React.useMemo(() => buildScaleForMetric(metric, values), [metric, values]);

  const selectedProvince =
    provinces.find((p) => p.provinceSlug === state.provinceSlug) ?? null;
  const missingCount = provinces.filter((p) => p.value === null).length;
  const compareRows = comparison.filter((row) =>
    state.compare.includes(catalog.provinces.find((p) => p.id === row.provinceId)?.slug ?? ""),
  );

  const share = async () => {
    const url = `${window.location.origin}${buildExplorerHref(state, catalog)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copiá este enlace para compartir la vista:", url);
    }
  };

  /**
   * WhatsApp es el canal por el que esta audiencia comparte de verdad. El
   * mensaje lleva la oración generada —la conclusión, no sólo un enlace— y
   * la persona lo revisa y lo manda desde su propia aplicación.
   */
  const shareWhatsApp = () => {
    const url = `${window.location.origin}${buildExplorerHref(state, catalog)}`;
    const text = `${insight}\n${url}`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer",
    );
  };

  /**
   * Atajos con forma de pregunta. Cada uno resuelve vista, ventana, categoría
   * e indicador de una vez, y conserva el recorte geográfico y el período que
   * la persona ya eligió: la pregunta «¿qué categoría conviene comparar?» vale
   * igual para todo el país que para Córdoba.
   */
  const quickQuestions = React.useMemo(() => {
    const base = {
      window: "mes" as TimeWindow,
      categoryId: null as string | null,
      metric: "dispersion" as MetricId,
    };
    const questions = [
      {
        id: "diferencias",
        label: "¿Dónde hay más diferencias de precios?",
        patch: { ...base, view: "mapa" as ExplorerView },
      },
      {
        id: "categorias",
        label: "¿Qué categoría conviene comparar?",
        patch: { ...base, view: "ranking" as ExplorerView },
      },
      {
        id: "tendencia",
        label: "¿La dispersión sube o baja?",
        patch: { ...base, view: "evolucion" as ExplorerView, window: "12m" as TimeWindow },
      },
      {
        id: "promedio",
        label: "¿Qué jurisdicciones se apartan del promedio?",
        patch: { ...base, view: "mapa" as ExplorerView, metric: "diferenciaNacional" as MetricId },
      },
    ];
    const top = ranking[0];
    if (top) {
      questions.push({
        id: "top-categoria",
        label: `¿Dónde comparo ${top.categoryName.toLocaleLowerCase("es-AR")}?`,
        patch: { ...base, view: "mapa" as ExplorerView, categoryId: top.categoryId },
      });
    }
    return questions;
  }, [ranking]);

  const isQuestionActive = (patch: (typeof quickQuestions)[number]["patch"]) =>
    state.view === patch.view &&
    state.window === patch.window &&
    (state.categoryId ?? null) === patch.categoryId &&
    state.metric === patch.metric;

  const noResults = ranking.length === 0 && values.length === 0;

  return (
    <>
      <FilterBar catalog={catalog} state={state} onChange={update} pending={pending} />

      <Container width="ancho">
        <div className="py-8 sm:py-10">
          <div className="mb-7">
            <p className="versalita text-tinta-suave text-sm">Preguntas rápidas</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {quickQuestions.map((question) => {
                const active = isQuestionActive(question.patch);
                return (
                  <button
                    key={question.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => update(question.patch)}
                    className={cn(
                      "min-h-11 border px-3 text-sm transition-colors sm:min-h-9",
                      active
                        ? "border-azul bg-azul text-papel"
                        : "border-linea-fuerte text-tinta-media hover:border-azul hover:text-azul",
                    )}
                  >
                    {question.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* La oración se actualiza con los filtros y encabeza las tres vistas. */}
          <p
            aria-live="polite"
            className="font-editorial text-tinta max-w-3xl text-[1.375rem] leading-[1.3] font-semibold text-balance sm:text-[1.75rem]"
          >
            {insight}
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
            <ViewSwitcher value={state.view} onChange={(view) => update({ view })} />
            <div className="flex items-center gap-2">
              {hasActiveFilters(state, catalog) ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => update(defaultExplorerState(catalog))}
                >
                  Restablecer filtros
                </Button>
              ) : null}
              <Button variant="secondary" size="sm" onClick={shareWhatsApp}>
                <MessageCircle aria-hidden className="size-4" strokeWidth={2} />
                Enviar por WhatsApp
              </Button>
              <Button variant="secondary" size="sm" onClick={share}>
                {copied ? (
                  <Check aria-hidden className="size-4" strokeWidth={2} />
                ) : (
                  <Share2 aria-hidden className="size-4" strokeWidth={2} />
                )}
                {copied ? "Enlace copiado" : "Copiar enlace"}
              </Button>
            </div>
          </div>
        </div>

        {noResults ? (
          <EmptyFiltersState
            className="mb-16"
            onReset={() => update(defaultExplorerState(catalog))}
          />
        ) : (
          <div className="pb-16 sm:pb-20">
            {state.view === "mapa" ? (
              <MapView
                provinces={provinces}
                metric={metric}
                scale={scale}
                selectedProvince={selectedProvince}
                missingCount={missingCount}
                onSelect={(id) => {
                  const slug = catalog.provinces.find((p) => p.id === id)?.slug ?? null;
                  update({ provinceSlug: slug, regionId: slug ? null : state.regionId });
                }}
              />
            ) : null}

            {state.view === "ranking" ? (
              ranking.length ? (
                <CategoryRanking categories={ranking} window={state.window} />
              ) : (
                <EmptyFiltersState onReset={() => update(defaultExplorerState(catalog))} />
              )
            ) : null}

            {state.view === "evolucion" ? (
              <div>
                <HistoricalChart series={series} height={380} />
                <DynamicInsight className="mt-8">{series.insight}</DynamicInsight>
              </div>
            ) : null}

            <section className="border-linea mt-16 border-t pt-10">
              <h2 className="font-editorial text-tinta text-[1.5rem] leading-tight font-semibold sm:text-[1.875rem]">
                Comparar jurisdicciones
              </h2>
              <p className="text-tinta-media mt-2 max-w-2xl leading-relaxed text-pretty">
                Elegí hasta tres para verlas lado a lado con el mismo período y la misma
                categoría que tenés seleccionados arriba.
              </p>
              <ProvinceComparison
                className="mt-7"
                provinces={catalog.provinces}
                rows={compareRows}
                selectedIds={compareRows.map((r) => r.provinceId)}
                onChange={(ids) =>
                  update({
                    compare: ids
                      .map((id) => catalog.provinces.find((p) => p.id === id)?.slug)
                      .filter((slug): slug is string => Boolean(slug)),
                  })
                }
              />
            </section>
          </div>
        )}
      </Container>
    </>
  );
}

function MapView({
  provinces,
  metric,
  scale,
  selectedProvince,
  missingCount,
  onSelect,
}: {
  provinces: ProvinceRecord[];
  metric: ReturnType<typeof resolveMetric>;
  scale: ReturnType<typeof buildScaleForMetric>;
  selectedProvince: ProvinceRecord | null;
  missingCount: number;
  onSelect: (id: string | null) => void;
}) {
  return (
    <div>
      <p className="solo-lectores">{describeMap(provinces, metric.label)}</p>

      <div className="grid justify-center gap-10 lg:grid-cols-[23rem_minmax(0,30rem)] lg:justify-start lg:gap-16 xl:gap-24">
        {/* Argentina tiene una relación de 1:1,85; sin un ancho máximo el
            mapa se vuelve una tira de mil píxeles de alto y hay que
            scrollear el país entero para leerlo. */}
        <div className="mx-auto w-full max-w-[21rem] sm:max-w-[23rem]">
          <ArgentinaPriceMap
            provinces={provinces}
            metric={metric}
            scale={scale}
            selectedId={selectedProvince?.provinceId ?? null}
            onSelect={onSelect}
          />
        </div>

        <div className="lg:sticky lg:top-40 lg:self-start">
          <MapLegend
            scale={scale}
            metric={metric}
            hasMissing={missingCount > 0}
            className="border-linea border-t pt-6"
          />
          <ProvinceDetailPanel record={selectedProvince} className="mt-8" />
        </div>
      </div>

      <TableDisclosure label="Ver el mapa en una tabla" className="mt-10">
        <AccessibleDataTable
          caption={`${metric.label} por jurisdicción.`}
          rows={[...provinces].sort((a, b) => (b.value ?? -Infinity) - (a.value ?? -Infinity))}
          rowKey={(row) => row.provinceId}
          highlightRow={(row) => row.provinceId === selectedProvince?.provinceId}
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
              key: "disp",
              header: "Dispersión",
              align: "right",
              render: (r) => (
                <span className="tabular">
                  {Number.isFinite(r.dispersionIndex) ? formatPercent(r.dispersionIndex) : "—"}
                </span>
              ),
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
              key: "obs",
              header: "Observaciones",
              align: "right",
              render: (r) => <span className="tabular">{formatInteger(r.observationsCount)}</span>,
            },
          ]}
        />
      </TableDisclosure>
    </div>
  );
}
