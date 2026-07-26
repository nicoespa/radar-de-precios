import Link from "next/link";
import { ArrowRight, Download } from "lucide-react";
import type { Report } from "@/data/types";
import { formatDate, formatPeriodCapitalized } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Entrada del archivo de informes.
 *
 * El hallazgo del mes es lo primero que se lee, no el mes: nadie busca «julio»,
 * busca qué pasó. El mes queda como rótulo al costado.
 */
export function ReportCard({
  report,
  featured = false,
  className,
}: {
  report: Report;
  featured?: boolean;
  className?: string;
}) {
  return (
    <article className={cn("group border-linea border-t py-7", className)}>
      <div className="grid gap-x-8 gap-y-3 md:grid-cols-[9rem_1fr_auto] md:items-start">
        <p className="versalita text-tinta-suave text-sm md:pt-1">
          {formatPeriodCapitalized(report.period)}
        </p>

        <div>
          <h3
            className={cn(
              "font-editorial text-tinta leading-[1.2] font-semibold text-balance",
              featured ? "text-[1.625rem] sm:text-[2rem]" : "text-xl",
            )}
          >
            <Link
              href={`/informes/${report.slug}`}
              className="group-hover:text-azul transition-colors"
            >
              {report.title}
            </Link>
          </h3>
          <p className="text-tinta-media mt-2.5 leading-relaxed text-pretty">{report.finding}</p>
          {featured ? (
            <p className="text-tinta-media mt-3 text-[0.9375rem] leading-relaxed text-pretty">
              {report.summary}
            </p>
          ) : null}
          <p className="text-tinta-suave tabular mt-3 text-xs">
            Publicado el {formatDate(report.publishedAt)}
          </p>
        </div>

        <div className="flex items-center gap-4 md:flex-col md:items-end md:gap-2 md:pt-1">
          <Link
            href={`/informes/${report.slug}`}
            className="text-azul inline-flex items-center gap-1 text-sm font-medium hover:underline underline-offset-4"
          >
            Leer
            <ArrowRight aria-hidden className="size-4" strokeWidth={2} />
          </Link>
          <Link
            href={`/datos#descargas`}
            className="text-tinta-media hover:text-azul inline-flex items-center gap-1 text-sm"
          >
            <Download aria-hidden className="size-3.5" strokeWidth={2} />
            Descargar
          </Link>
        </div>
      </div>
    </article>
  );
}
