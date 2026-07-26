import Link from "next/link";
import { ArrowRight, MousePointerClick } from "lucide-react";
import type { ProvinceRecord } from "@/data/types";
import {
  formatDate,
  formatInteger,
  formatPercent,
  formatPointsShort,
} from "@/lib/format";
import { CONFIDENCE_MEANING, LEVEL_MEANING } from "@/lib/stats";
import { ChangeIndicator, ConfidenceNote, LevelBadge } from "@/components/ui/badges";
import { cn } from "@/lib/utils";

/**
 * Detalle de una jurisdicción.
 *
 * En escritorio acompaña al mapa; en teléfono aparece debajo, porque el hover
 * no existe y la información importante no puede depender de él. Es el mismo
 * componente en los dos casos: una sola fuente de verdad para lo que se dice
 * de una provincia.
 */
export function ProvinceDetailPanel({
  record,
  className,
}: {
  record: ProvinceRecord | null;
  className?: string;
}) {
  if (!record) {
    return (
      <div
        className={cn(
          "border-linea text-tinta-media flex flex-col items-start gap-3 border p-6 text-sm",
          className,
        )}
      >
        <MousePointerClick aria-hidden className="text-tinta-suave size-5" strokeWidth={1.75} />
        <p className="text-tinta font-editorial text-lg leading-snug font-semibold">
          Elegí una jurisdicción
        </p>
        <p className="leading-relaxed">
          Tocá una provincia en el mapa —o recorrelas con la tecla Tab— para ver su valor, cómo se
          compara con el promedio nacional y con cuántos datos se calculó.
        </p>
      </div>
    );
  }

  const sinDatos = record.value === null || !Number.isFinite(record.dispersionIndex);

  return (
    <div
      className={cn("border-linea border p-6", className)}
      aria-live="polite"
      aria-atomic="true"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-editorial text-tinta text-xl leading-tight font-semibold text-balance">
            {record.provinceName}
          </h3>
          <p className="text-tinta-suave mt-1 text-xs">Región {record.regionName}</p>
        </div>
        {record.level ? <LevelBadge level={record.level} short /> : null}
      </div>

      {sinDatos ? (
        <p className="text-tinta-media border-linea mt-5 border-t pt-5 text-sm leading-relaxed">
          No hay suficientes observaciones para publicar un valor confiable en esta combinación de
          filtros.
        </p>
      ) : (
        <>
          <div className="border-linea mt-5 flex items-end gap-4 border-t pt-5">
            <p className="cifra font-editorial text-tinta text-[2.75rem] leading-none font-semibold tracking-[-0.02em]">
              {formatPercent(record.dispersionIndex)}
            </p>
            <div className="pb-1">
              <p className="text-tinta-suave text-xs">de dispersión de precios</p>
              <ChangeIndicator value={record.monthlyChange} label="vs. mes anterior" />
            </div>
          </div>

          {record.level ? (
            <p className="text-tinta-media mt-3 text-sm leading-relaxed text-pretty">
              {LEVEL_MEANING[record.level]}
            </p>
          ) : null}

          <dl className="border-linea mt-5 grid grid-cols-2 gap-x-6 gap-y-4 border-t pt-5 text-sm">
            <Field label="Frente al promedio nacional">
              <span className="tabular">
                {formatPointsShort(record.nationalDifference)}
                <span className="text-tinta-suave ml-1 text-xs">
                  {record.nationalDifference > 0
                    ? "por encima"
                    : record.nationalDifference < 0
                      ? "por debajo"
                      : "igual"}
                </span>
              </span>
            </Field>
            <Field label="Categoría con mayor dispersión">
              {record.topCategory ? (
                <>
                  {record.topCategory.categoryName}{" "}
                  <span className="tabular text-tinta-suave">
                    {formatPercent(record.topCategory.value)}
                  </span>
                </>
              ) : (
                "—"
              )}
            </Field>
            <Field label="Nivel promedio de precios">
              <span className="tabular">
                {Number.isFinite(record.averagePriceIndex)
                  ? `${record.averagePriceIndex.toLocaleString("es-AR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`
                  : "—"}
                <span className="text-tinta-suave ml-1 text-xs">base 100 = país</span>
              </span>
            </Field>
            <Field label="Sucursales observadas">
              <span className="tabular">{formatInteger(record.storesCount)}</span>
            </Field>
            <Field label="Productos utilizados">
              <span className="tabular">{formatInteger(record.productsCount)}</span>
            </Field>
            <Field label="Observaciones de precio">
              <span className="tabular">{formatInteger(record.observationsCount)}</span>
            </Field>
          </dl>

          <div className="border-linea mt-5 border-t pt-4">
            <ConfidenceNote level={record.confidenceLevel} />
            <p className="text-tinta-suave mt-1 text-xs leading-relaxed">
              {CONFIDENCE_MEANING[record.confidenceLevel]}
            </p>
          </div>
        </>
      )}

      <div className="border-linea mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <p className="text-tinta-suave tabular text-xs">
          Actualizado el {formatDate(record.updatedAt)}
        </p>
        <Link
          href={`/explorar?provincia=${record.provinceSlug}&vista=evolucion`}
          className="text-azul inline-flex items-center gap-1 text-sm font-medium hover:underline underline-offset-4"
        >
          Ver evolución
          <ArrowRight aria-hidden className="size-4" strokeWidth={2} />
        </Link>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-tinta-suave text-xs leading-snug">{label}</dt>
      <dd className="text-tinta mt-0.5 leading-snug">{children}</dd>
    </div>
  );
}
