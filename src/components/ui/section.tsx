import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Ancho de lectura del sitio.
 *
 * Un solo contenedor para todo. La variación de ritmo la dan el espacio y la
 * escala tipográfica, no anchos distintos por sección.
 */
export function Container({
  children,
  className,
  width = "normal",
}: {
  children: React.ReactNode;
  className?: string;
  width?: "normal" | "ancho" | "texto";
}) {
  return (
    <div
      className={cn(
        "mx-auto w-full px-5 sm:px-8",
        width === "ancho" && "max-w-[85rem]",
        width === "normal" && "max-w-[72rem]",
        width === "texto" && "max-w-[42rem]",
        className,
      )}
    >
      {children}
    </div>
  );
}

/**
 * Sección editorial: un filete arriba, un rótulo en versalitas y un titular.
 * El filete es el recurso de separación del sitio; no hay tarjetas.
 */
export function Section({
  id,
  eyebrow,
  title,
  lead,
  aside,
  children,
  className,
  width = "normal",
  divider = true,
}: {
  id?: string;
  eyebrow?: string;
  title?: React.ReactNode;
  lead?: React.ReactNode;
  aside?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  width?: "normal" | "ancho" | "texto";
  divider?: boolean;
}) {
  return (
    <section
      id={id}
      className={cn("scroll-mt-24 py-14 sm:py-20", divider && "border-linea border-t", className)}
    >
      <Container width={width}>
        {(eyebrow || title || lead || aside) && (
          <header className="mb-9 flex flex-col gap-5 sm:mb-12 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              {eyebrow ? (
                <p className="versalita text-tinta-suave mb-3 text-sm">{eyebrow}</p>
              ) : null}
              {title ? (
                <h2 className="font-editorial text-tinta text-[1.75rem] leading-[1.12] font-semibold tracking-[-0.015em] text-balance sm:text-[2.25rem]">
                  {title}
                </h2>
              ) : null}
              {lead ? (
                <div className="text-tinta-media mt-4 text-[1.0625rem] leading-relaxed text-pretty">
                  {lead}
                </div>
              ) : null}
            </div>
            {aside ? <div className="shrink-0">{aside}</div> : null}
          </header>
        )}
        {children}
      </Container>
    </section>
  );
}

/** Rótulo en versalitas, reutilizable fuera de `Section`. */
export function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn("versalita text-tinta-suave text-sm", className)}>{children}</p>;
}

/** Cifra destacada. Alegreya, tamaño grande, cifras alineadas. */
export function BigNumber({
  value,
  unit,
  className,
}: {
  value: string;
  unit?: string;
  className?: string;
}) {
  return (
    <p
      className={cn(
        "cifra font-editorial text-tinta text-[3.25rem] leading-[0.92] font-semibold tracking-[-0.03em] sm:text-[4rem]",
        className,
      )}
    >
      {value}
      {unit ? (
        <span className="text-tinta-suave ml-1 text-[0.4em] font-normal tracking-normal">
          {unit}
        </span>
      ) : null}
    </p>
  );
}

/** Texto largo con ritmo de lectura editorial. */
export function Prose({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "text-tinta-media [&_h3]:font-editorial [&_a]:text-azul [&_a]:decoration-azul/35 hover:[&_a]:decoration-azul [&_li]:marker:text-linea-fuerte max-w-[42rem] text-[1.0625rem] leading-[1.7] [&_a]:underline [&_a]:underline-offset-[3px] [&_h3]:mt-9 [&_h3]:mb-2 [&_h3]:text-[1.375rem] [&_h3]:leading-snug [&_h3]:font-semibold [&_h3]:text-tinta [&_li]:mb-1.5 [&_ol]:my-4 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-4 [&_strong]:font-semibold [&_strong]:text-tinta [&_ul]:my-4 [&_ul]:list-disc [&_ul]:pl-5",
        className,
      )}
    >
      {children}
    </div>
  );
}
