import Link from "next/link";
import { AlertCircle, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Cómo se interpreta el índice.
 *
 * Dos ejemplos concretos, con la misma estructura y distinta lectura, más la
 * advertencia que el producto no puede omitir: esto mide dispersión, no
 * ahorro. Es la sección que evita que alguien salga de acá creyendo que
 * «3,8%» es lo que va a ahorrar en el supermercado.
 */
export function MetricExplanation({ className }: { className?: string }) {
  return (
    <div className={className}>
      <div className="grid gap-x-12 gap-y-10 md:grid-cols-2">
        <Example
          tone="alto"
          label="Valor alto"
          sample="3,8%"
          title="Los precios varían más entre supermercados"
          body="Un mismo producto puede costar bastante distinto según dónde se compre. Comparar antes de comprar puede ser más relevante."
        />
        <Example
          tone="bajo"
          label="Valor bajo"
          sample="2,5%"
          title="Los precios son más parecidos"
          body="Los comercios relevados cobran valores similares. Cambiar de supermercado podría producir una diferencia menor."
        />
      </div>

      <div className="border-ambar-medio/40 bg-ambar-tenue/40 mt-10 flex gap-4 border p-6">
        <AlertCircle
          aria-hidden
          className="text-ambar mt-0.5 size-5 shrink-0"
          strokeWidth={2}
        />
        <div>
          <p className="text-tinta text-[1.0625rem] leading-relaxed font-medium text-pretty">
            El índice mide dispersión de precios. No representa directamente el porcentaje que una
            persona puede ahorrar.
          </p>
          <p className="text-tinta-media mt-2 text-sm leading-relaxed text-pretty">
            El ahorro real de alguien depende de qué compra, a qué comercios puede llegar y cuánto
            le cuesta moverse entre ellos. Nada de eso está en estos datos, y por eso no lo
            afirmamos.
          </p>
          <Link
            href="/metodologia"
            className="text-azul mt-4 inline-flex items-center gap-1 text-[0.9375rem] font-medium hover:underline underline-offset-4"
          >
            Ver metodología completa
            <ArrowRight aria-hidden className="size-4" strokeWidth={2} />
          </Link>
        </div>
      </div>
    </div>
  );
}

function Example({
  tone,
  label,
  sample,
  title,
  body,
}: {
  tone: "alto" | "bajo";
  label: string;
  sample: string;
  title: string;
  body: string;
}) {
  return (
    <article className="border-linea border-t pt-7">
      <div className="flex items-baseline justify-between gap-4">
        <p className="versalita text-tinta-suave text-sm">{label}</p>
        <p
          className={cn(
            "cifra font-editorial text-[2rem] leading-none font-semibold tracking-[-0.02em]",
            tone === "alto" ? "text-ambar" : "text-turquesa",
          )}
        >
          {sample}
        </p>
      </div>

      {/* Los mismos cuatro precios, más y menos separados entre sí. */}
      <PriceSpread tone={tone} />

      <h3 className="font-editorial text-tinta mt-6 text-xl leading-snug font-semibold text-balance">
        {title}
      </h3>
      <p className="text-tinta-media mt-2 leading-relaxed text-pretty">{body}</p>
    </article>
  );
}

/**
 * Ilustración del concepto con cuatro puntos sobre un eje.
 * No es decorativa: muestra literalmente lo que la palabra «dispersión»
 * quiere decir, que es que los puntos estén más juntos o más separados.
 */
function PriceSpread({ tone }: { tone: "alto" | "bajo" }) {
  const positions = tone === "alto" ? [8, 34, 62, 92] : [40, 47, 55, 61];
  const color = tone === "alto" ? "var(--color-ambar)" : "var(--color-turquesa)";

  return (
    <div className="mt-6">
      <div className="bg-linea relative h-px w-full" aria-hidden>
        {positions.map((position) => (
          <span
            key={position}
            className="bg-marfil absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
            style={{ left: `${position}%`, borderColor: color }}
          />
        ))}
      </div>
      <p className="text-tinta-suave mt-2.5 text-xs">
        {tone === "alto"
          ? "Cada punto es un comercio: los precios del mismo producto quedan lejos entre sí."
          : "Cada punto es un comercio: los precios del mismo producto quedan cerca entre sí."}
      </p>
    </div>
  );
}
