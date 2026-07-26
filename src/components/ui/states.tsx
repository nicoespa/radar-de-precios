import * as React from "react";
import { AlertTriangle, Clock, Filter, MapPinOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

/**
 * Estados del producto.
 *
 * Cada uno dice qué pasó, por qué, y qué puede hacer la persona. Ninguno se
 * resuelve con un ícono y la palabra «Error»: si un filtro no devuelve datos,
 * el mensaje nombra el filtro; si falta cobertura, explica que faltan
 * observaciones y no que el sitio se rompió.
 */

function StateShell({
  icon,
  title,
  children,
  action,
  className,
  tone = "neutro",
}: {
  icon: React.ReactNode;
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  tone?: "neutro" | "aviso";
}) {
  return (
    <div
      role="status"
      className={cn(
        "flex flex-col items-start gap-3 border px-6 py-10 text-left sm:items-center sm:text-center",
        tone === "aviso"
          ? "border-ambar-medio/40 bg-ambar-tenue/40"
          : "border-linea bg-marfil-tenue",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "flex size-9 items-center justify-center rounded-full",
          tone === "aviso" ? "text-ambar bg-ambar-tenue" : "text-tinta-suave bg-marfil-hondo",
        )}
      >
        {icon}
      </span>
      <p className="font-editorial text-tinta text-lg leading-snug font-semibold text-balance">
        {title}
      </p>
      {children ? (
        <div className="text-tinta-media max-w-md text-sm leading-relaxed text-pretty">
          {children}
        </div>
      ) : null}
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}

/** No hay resultados para la combinación de filtros elegida. */
export function EmptyFiltersState({
  onReset,
  description,
  className,
}: {
  onReset?: () => void;
  description?: string;
  className?: string;
}) {
  return (
    <StateShell
      icon={<Filter className="size-4" strokeWidth={2} />}
      title="No hay datos para esta combinación de filtros"
      className={className}
      action={
        onReset ? (
          <Button variant="secondary" size="sm" onClick={onReset}>
            Restablecer filtros
          </Button>
        ) : null
      }
    >
      {description ??
        "Probá ampliar el período o quitar alguno de los filtros para volver a ver resultados."}
    </StateShell>
  );
}

/** La celda existe pero no llega al mínimo de observaciones para publicarse. */
export function InsufficientDataState({
  scope,
  className,
}: {
  scope?: string;
  className?: string;
}) {
  return (
    <StateShell
      icon={<MapPinOff className="size-4" strokeWidth={2} />}
      title="No hay suficientes observaciones para mostrar un resultado confiable"
      className={className}
      tone="aviso"
    >
      {scope ? `${scope}. ` : ""}
      Cuando el volumen de datos es bajo, el valor se mueve por razones de muestreo y no por lo
      que pasa en los comercios. Preferimos no publicarlo antes que publicar un número que
      confunda.
    </StateShell>
  );
}

/** Falla al obtener los datos. */
export function DataErrorState({
  onRetry,
  className,
}: {
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <StateShell
      icon={<AlertTriangle className="size-4" strokeWidth={2} />}
      title="No pudimos cargar los datos"
      className={className}
      tone="aviso"
      action={
        onRetry ? (
          <Button variant="secondary" size="sm" onClick={onRetry}>
            Reintentar
          </Button>
        ) : null
      }
    >
      Puede ser un problema momentáneo de conexión. Si vuelve a pasar, escribinos y lo revisamos.
    </StateShell>
  );
}

/** El período está en proceso de actualización. */
export function PendingUpdateState({
  period,
  className,
}: {
  period: string;
  className?: string;
}) {
  return (
    <StateShell
      icon={<Clock className="size-4" strokeWidth={2} />}
      title={`Todavía no publicamos ${period}`}
      className={className}
    >
      El índice se actualiza dentro de los primeros veinte días de cada mes, una vez que la fuente
      publica el período completo.
    </StateShell>
  );
}

/**
 * Esqueleto de carga.
 *
 * Discreto y del tamaño real del contenido que va a reemplazar, para que la
 * página no salte cuando llega el dato.
 */
export function Skeleton({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <div
      aria-hidden
      style={style}
      className={cn("bg-marfil-hondo motion-safe:animate-pulse", className)}
    />
  );
}

/** Esqueleto de una lista de filas, como el ranking. */
export function SkeletonRows({ rows = 7, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn("divide-linea divide-y", className)} aria-hidden>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 py-4">
          <Skeleton className="size-6 shrink-0" />
          <Skeleton className="h-4 w-32 shrink-0" />
          <Skeleton className="h-3 flex-1" style={{ maxWidth: `${75 - i * 7}%` }} />
          <Skeleton className="h-4 w-12 shrink-0" />
        </div>
      ))}
    </div>
  );
}

/** Aviso accesible mientras carga una región de la página. */
export function LoadingRegion({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="status" aria-busy="true" aria-live="polite">
      <span className="solo-lectores">{label}</span>
      {children}
    </div>
  );
}
