import Link from "next/link";
import type { CategoryRecord, TimeWindow } from "@/data/types";
import { WINDOW_COMPARISON_LABEL } from "@/lib/repository/labels";
import { formatInteger, formatPercent } from "@/lib/format";
import { SEQUENTIAL_RAMP_HEX } from "@/lib/viz/scales";
import { ChangeIndicator, LevelBadge } from "@/components/ui/badges";
import { AccessibleDataTable, TableDisclosure } from "@/components/ui/data-table";
import { cn } from "@/lib/utils";

/**
 * Ranking de categorías.
 *
 * Barras horizontales con el valor impreso al final de cada una: nadie tiene
 * que pasar el cursor para leer un número. El color de la barra sale de la
 * misma rampa que el mapa, así una categoría intensa acá y una provincia
 * intensa allá significan lo mismo.
 *
 * La escala arranca en cero. Con valores entre 2,5% y 3,8%, recortar el eje
 * haría que Panificados se viera cinco veces más disperso que Frutas y
 * verduras, cuando la diferencia real es de 1,3 puntos porcentuales.
 */
export function CategoryRanking({
  categories,
  window,
  className,
  showTable = true,
  linkPrefix = "/explorar",
}: {
  categories: CategoryRecord[];
  window: TimeWindow;
  className?: string;
  showTable?: boolean;
  linkPrefix?: string;
}) {
  const max = Math.max(...categories.map((c) => c.value), 0);
  const axisMax = Math.ceil(max * 1.15 * 2) / 2;

  return (
    <div className={className}>
      <ol className="border-linea divide-linea divide-y border-t">
        {categories.map((category) => (
          <li key={category.categoryId}>
            <Link
              href={`${linkPrefix}?categoria=${category.categoryId}&vista=evolucion`}
              className="group hover:bg-marfil-tenue -mx-3 block px-3 py-4 transition-colors sm:py-5"
            >
              <div className="grid grid-cols-[1.75rem_1fr] gap-x-3 gap-y-2 sm:grid-cols-[2rem_11.5rem_minmax(0,1fr)_8.5rem] sm:items-center sm:gap-x-5">
                <span
                  aria-hidden
                  className="cifra font-editorial text-tinta-suave text-lg leading-none font-semibold sm:text-xl"
                >
                  {category.rank}
                </span>

                <div className="min-w-0">
                  <p className="text-tinta group-hover:text-azul font-medium transition-colors">
                    <span className="solo-lectores">Puesto {category.rank}: </span>
                    {category.categoryName}
                  </p>
                  <p className="text-tinta-suave mt-0.5 truncate text-xs">
                    {category.examples.slice(0, 3).join(" · ")}
                  </p>
                </div>

                {/* Barra: en teléfono ocupa el ancho completo debajo del nombre. */}
                <div className="col-span-2 sm:col-span-1">
                  <div className="bg-marfil-hondo relative h-6 w-full" aria-hidden>
                    <div
                      className="h-full transition-[width] duration-500 ease-out motion-reduce:transition-none"
                      style={{
                        width: `${(category.value / axisMax) * 100}%`,
                        backgroundColor: barColor(category.percentile),
                      }}
                    />
                  </div>
                </div>

                <div className="col-start-2 flex items-center justify-between gap-3 sm:col-start-4 sm:block sm:text-right">
                  <p className="cifra text-tinta text-lg leading-none font-semibold">
                    {formatPercent(category.value)}
                  </p>
                  <div className="sm:mt-1.5">
                    <ChangeIndicator
                      value={category.monthlyChange}
                      label={WINDOW_COMPARISON_LABEL[window]}
                      hideLabel
                      className="text-xs"
                    />
                    <span className="text-tinta-suave hidden text-[0.6875rem] leading-tight sm:block">
                      {WINDOW_COMPARISON_LABEL[window]}
                    </span>
                  </div>
                </div>

                <div className="col-start-2 sm:col-start-2 sm:row-start-2 sm:-mt-2">
                  <LevelBadge level={category.level} short />
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ol>

      {showTable ? (
        <TableDisclosure label="Ver el ranking en una tabla">
          <AccessibleDataTable
            caption={`Ranking de categorías por dispersión de precios. Comparación ${WINDOW_COMPARISON_LABEL[window]}.`}
            rows={categories}
            rowKey={(row) => row.categoryId}
            columns={[
              {
                key: "rank",
                header: "#",
                width: "2.5rem",
                render: (row) => <span className="tabular">{row.rank}</span>,
              },
              { key: "cat", header: "Categoría", width: "10rem", render: (row) => row.categoryName },
              {
                key: "value",
                header: "Dispersión",
                align: "right",
                render: (row) => <span className="tabular">{formatPercent(row.value)}</span>,
              },
              {
                key: "level",
                header: "Nivel",
                render: (row) => <LevelBadge level={row.level} short />,
              },
              {
                key: "change",
                header: WINDOW_COMPARISON_LABEL[window],
                align: "right",
                render: (row) => <ChangeIndicator value={row.monthlyChange} />,
              },
              {
                key: "obs",
                header: "Observaciones",
                align: "right",
                render: (row) => (
                  <span className="tabular">{formatInteger(row.observationsCount)}</span>
                ),
              },
            ]}
          />
        </TableDisclosure>
      ) : null}
    </div>
  );
}

/** El tono de la barra sale del percentil, igual que el nivel interpretativo. */
function barColor(percentile: number): string {
  const index = Math.min(
    SEQUENTIAL_RAMP_HEX.length - 1,
    Math.max(1, Math.round(percentile * (SEQUENTIAL_RAMP_HEX.length - 1))),
  );
  return SEQUENTIAL_RAMP_HEX[index];
}

/** Franja compacta para el hero: sólo posición relativa, sin controles. */
export function CategoryStrip({
  categories,
  className,
}: {
  categories: CategoryRecord[];
  className?: string;
}) {
  const values = categories.map((c) => c.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;

  return (
    <div className={cn("select-none", className)}>
      <ul className="space-y-2.5">
        {categories.map((category) => {
          const position = ((category.value - min) / span) * 100;
          return (
            <li key={category.categoryId} className="grid grid-cols-[7.5rem_1fr_2.75rem] items-center gap-3">
              <span className="text-tinta-media truncate text-[0.8125rem] leading-tight">
                {category.categoryName}
              </span>
              <span className="bg-linea relative block h-px" aria-hidden>
                <span
                  className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
                  style={{
                    left: `${position}%`,
                    backgroundColor: barColor(category.percentile),
                    outline: "2px solid var(--color-marfil)",
                  }}
                />
              </span>
              <span className="cifra text-tinta text-[0.8125rem] font-medium tabular-nums">
                {formatPercent(category.value)}
              </span>
            </li>
          );
        })}
      </ul>
      <div className="text-tinta-suave mt-3 flex justify-between text-[0.6875rem]">
        <span>Precios más similares</span>
        <span>Mayores diferencias</span>
      </div>
    </div>
  );
}
