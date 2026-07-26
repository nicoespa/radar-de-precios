import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Highlight } from "@/data/types";
import { Explica } from "@/components/ui/glossary";
import { cn } from "@/lib/utils";

/**
 * Los tres hallazgos del mes.
 *
 * Deliberadamente no son tres tarjetas iguales. El primero se lleva el ancho,
 * la cifra grande y el aire; los otros dos van en columna, separados por un
 * filete. Tres cajas idénticas le dicen al lector que las tres cosas importan
 * lo mismo, y no es cierto: hay un hallazgo principal.
 *
 * Ninguna cifra aparece sola. Debajo de cada número va siempre la oración que
 * explica qué significa, porque «3,8%» sin contexto no informa nada.
 */
export function MonthlyHighlights({
  highlights,
  className,
}: {
  highlights: Highlight[];
  className?: string;
}) {
  const [lead, ...rest] = highlights;
  if (!lead) return null;

  return (
    <div className={cn("grid gap-x-12 gap-y-10 lg:grid-cols-[1.15fr_1fr]", className)}>
      <article className="border-linea border-t pt-7">
        <p className="cifra font-editorial text-tinta text-[3.5rem] leading-[0.9] font-semibold tracking-[-0.03em] sm:text-[4.5rem]">
          {lead.value}
        </p>
        <h3 className="font-editorial text-tinta mt-5 text-[1.5rem] leading-[1.2] font-semibold text-balance sm:text-[1.75rem]">
          {lead.headline}
        </h3>
        <p className="text-tinta-media mt-3 text-[1.0625rem] leading-relaxed text-pretty">
          <HighlightText highlight={lead} />
        </p>
        {lead.href ? <HighlightLink href={lead.href} /> : null}
      </article>

      <div className="divide-linea border-linea divide-y border-t">
        {rest.map((highlight) => (
          <article key={highlight.id} className="py-7 first:pt-7">
            <p className="cifra font-editorial text-tinta text-[1.875rem] leading-none font-semibold tracking-[-0.02em]">
              {highlight.value}
            </p>
            <h3 className="text-tinta mt-3 text-[1.0625rem] leading-snug font-medium text-balance">
              {highlight.headline}
            </h3>
            <p className="text-tinta-media mt-2 text-sm leading-relaxed text-pretty">
              <HighlightText highlight={highlight} />
            </p>
            {highlight.href ? <HighlightLink href={highlight.href} small /> : null}
          </article>
        ))}
      </div>
    </div>
  );
}

/**
 * Etiqueta de cada enlace del glosario.
 *
 * Cada uno nombra su propio término en lugar de repetir «¿Qué significa?».
 * Dos enlaces seguidos con el mismo texto y destinos distintos son
 * indistinguibles para quien navega saltando de enlace en enlace.
 */
const GLOSSARY_LINK_LABEL: Record<string, string> = {
  dispersion: "Qué es la dispersión",
  "promedio-nacional": "Qué es el promedio nacional",
  "puntos-porcentuales": "Qué son los puntos porcentuales",
  percentil: "Qué es un percentil",
  cobertura: "Qué es la cobertura",
  sepa: "Qué es SEPA",
};

/**
 * Inserta las explicaciones de los términos que este hallazgo usa.
 * El glosario llega por contexto, así el texto no queda acoplado a los datos.
 */
function HighlightText({ highlight }: { highlight: Highlight }) {
  return (
    <>
      {highlight.interpretation}
      {highlight.glossary.length ? (
        <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {highlight.glossary.map((id) => (
            <Explica key={id} id={id}>
              {GLOSSARY_LINK_LABEL[id] ?? "Qué significa"}
            </Explica>
          ))}
        </span>
      ) : null}
    </>
  );
}

function HighlightLink({ href, small = false }: { href: string; small?: boolean }) {
  return (
    <Link
      href={href}
      className={cn(
        "text-azul mt-4 inline-flex items-center gap-1 font-medium hover:underline underline-offset-4",
        small ? "text-sm" : "text-[0.9375rem]",
      )}
    >
      Ver en el explorador
      <ArrowUpRight aria-hidden className="size-4" strokeWidth={2} />
    </Link>
  );
}
