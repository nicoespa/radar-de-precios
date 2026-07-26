"use client";

import * as React from "react";
import * as Popover from "@radix-ui/react-popover";
import { HelpCircle } from "lucide-react";
import type { GlossaryTerm, GlossaryTermId } from "@/data/types";
import { cn } from "@/lib/utils";

/**
 * Explicación en contexto de un término del índice.
 *
 * Es un popover y no un tooltip a propósito: un tooltip por hover no se abre
 * con teclado ni con toque, y esta explicación es justamente la que necesita
 * quien no conoce el término. Se abre con clic o con Enter, se cierra con
 * Escape y el contenido queda dentro del orden de foco.
 */
export function GlossaryTermButton({
  term,
  children,
  className,
}: {
  term: GlossaryTerm;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <Popover.Root>
      <Popover.Trigger
        className={cn(
          "text-azul decoration-azul/35 hover:decoration-azul inline-flex items-baseline gap-1 underline decoration-dotted underline-offset-[3px]",
          className,
        )}
      >
        {children ?? term.term}
        <HelpCircle aria-hidden className="size-3.5 shrink-0 self-center" strokeWidth={2} />
        <span className="solo-lectores">— ¿qué significa?</span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          sideOffset={8}
          collisionPadding={16}
          className="border-linea-fuerte bg-papel z-50 max-w-[min(22rem,calc(100vw-2rem))] border p-4 text-sm"
        >
          <p className="font-editorial text-tinta mb-1.5 text-base leading-tight font-semibold">
            {term.term}
          </p>
          <p className="text-tinta-media leading-relaxed">{term.short}</p>
          <Popover.Arrow className="fill-linea-fuerte" width={12} height={6} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

/**
 * Envuelve un fragmento de texto y le agrega la explicación de un término.
 * Recibe el glosario ya resuelto por el repositorio para no acoplar los
 * componentes a los datos.
 */
export function GlossaryProvider({
  terms,
  children,
}: {
  terms: GlossaryTerm[];
  children: React.ReactNode;
}) {
  const map = React.useMemo(
    () => new Map(terms.map((t) => [t.id, t] as const)),
    [terms],
  );
  return <GlossaryContext.Provider value={map}>{children}</GlossaryContext.Provider>;
}

const GlossaryContext = React.createContext<Map<GlossaryTermId, GlossaryTerm>>(new Map());

/** Uso: `<Explica id="dispersion">dispersión</Explica>`. */
export function Explica({
  id,
  children,
  className,
}: {
  id: GlossaryTermId;
  children?: React.ReactNode;
  className?: string;
}) {
  const term = React.useContext(GlossaryContext).get(id);
  if (!term) return <>{children}</>;
  return (
    <GlossaryTermButton term={term} className={className}>
      {children}
    </GlossaryTermButton>
  );
}
