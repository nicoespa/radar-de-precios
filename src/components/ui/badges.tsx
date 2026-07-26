import * as React from "react";
import { ArrowDownRight, ArrowRight, ArrowUpRight, FlaskConical } from "lucide-react";
import type { ConfidenceLevel, OpportunityLevel } from "@/data/types";
import { CONFIDENCE_LABELS, LEVEL_LABELS, LEVEL_LABELS_SHORT } from "@/lib/stats";
import { changeDirection, formatPointsShort } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Nivel interpretativo.
 *
 * El color va acompañado siempre de texto y de un indicador de forma (la
 * cantidad de barritas llenas), porque un chip que sólo cambia de tono no
 * comunica nada a quien no distingue esos tonos.
 */
const LEVEL_STYLE: Record<OpportunityLevel, { chip: string; marks: number }> = {
  alta: { chip: "bg-ambar-tenue text-ambar border-ambar-medio/40", marks: 3 },
  media: { chip: "bg-marfil-hondo text-tinta-media border-linea-fuerte", marks: 2 },
  baja: { chip: "bg-turquesa-tenue text-turquesa border-turquesa/30", marks: 1 },
};

export function LevelBadge({
  level,
  short = false,
  className,
}: {
  level: OpportunityLevel;
  short?: boolean;
  className?: string;
}) {
  const style = LEVEL_STYLE[level];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 border px-2 py-[3px] text-[0.6875rem] leading-tight font-medium",
        style.chip,
        className,
      )}
    >
      <span aria-hidden className="flex items-end gap-[2px]">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={cn(
              "w-[3px] rounded-[1px] bg-current",
              i === 0 ? "h-[5px]" : i === 1 ? "h-[8px]" : "h-[11px]",
              i < style.marks ? "opacity-100" : "opacity-25",
            )}
          />
        ))}
      </span>
      {short ? LEVEL_LABELS_SHORT[level] : LEVEL_LABELS[level]}
    </span>
  );
}

/**
 * Variación contra un período anterior.
 *
 * La flecha y el signo cargan el significado; el color sólo lo refuerza. No se
 * usa verde/rojo: que la dispersión suba no es ni bueno ni malo.
 */
export function ChangeIndicator({
  value,
  label,
  hideLabel = false,
  className,
}: {
  value: number;
  label?: string;
  /** Oculta el rótulo a la vista pero lo mantiene para lectores de pantalla. */
  hideLabel?: boolean;
  className?: string;
}) {
  const direction = changeDirection(value);
  const Icon =
    direction === "sube" ? ArrowUpRight : direction === "baja" ? ArrowDownRight : ArrowRight;
  const tone =
    direction === "sube"
      ? "text-ambar"
      : direction === "baja"
        ? "text-turquesa"
        : "text-tinta-suave";
  const spoken =
    direction === "sube" ? "aumentó" : direction === "baja" ? "bajó" : "sin cambios";

  return (
    <span className={cn("tabular inline-flex items-center gap-1 text-sm", tone, className)}>
      <Icon aria-hidden className="size-3.5" strokeWidth={2.25} />
      <span>{formatPointsShort(value)}</span>
      <span className="solo-lectores">
        {spoken}
        {label ? ` ${label}` : ""}
      </span>
      {label && !hideLabel ? (
        <span aria-hidden className="text-tinta-suave text-xs">
          {label}
        </span>
      ) : null}
    </span>
  );
}

/** Marca explícita de dato simulado. Nunca se omite ni se disimula. */
export function DemoBadge({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span
      className={cn(
        "border-ambar-medio/50 bg-ambar-tenue text-ambar inline-flex items-center gap-1.5 border px-2 py-[3px] text-[0.6875rem] font-medium",
        className,
      )}
    >
      <FlaskConical aria-hidden className="size-3" strokeWidth={2} />
      {compact ? "Demo" : "Datos de demostración"}
    </span>
  );
}

const CONFIDENCE_STYLE: Record<ConfidenceLevel, string> = {
  high: "text-tinta-suave",
  medium: "text-tinta-suave",
  low: "text-ambar",
  insufficient: "text-ambar",
};

/** Cobertura del dato. Se muestra siempre que se muestra una cifra. */
export function ConfidenceNote({
  level,
  className,
}: {
  level: ConfidenceLevel;
  className?: string;
}) {
  return (
    <span className={cn("text-xs", CONFIDENCE_STYLE[level], className)}>
      {CONFIDENCE_LABELS[level]}
    </span>
  );
}
