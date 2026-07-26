import { AlertTriangle, Info } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Aviso dentro del cuerpo metodológico.
 *
 * `pendiente` es el que importa: marca lo que el Centro todavía no confirmó.
 * Es preferible una caja que diga «falta esto» a una fórmula inventada que
 * después haya que desmentir.
 */
export function MethodologyCallout({
  kind = "nota",
  title,
  children,
  className,
}: {
  kind?: "nota" | "pendiente";
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  const Icon = kind === "pendiente" ? AlertTriangle : Info;
  return (
    <aside
      className={cn(
        "my-8 flex gap-4 border p-6",
        kind === "pendiente"
          ? "border-ambar-medio/50 bg-ambar-tenue/40"
          : "border-linea bg-marfil-tenue",
        className,
      )}
    >
      <Icon
        aria-hidden
        className={cn(
          "mt-0.5 size-5 shrink-0",
          kind === "pendiente" ? "text-ambar" : "text-tinta-suave",
        )}
        strokeWidth={2}
      />
      <div className="min-w-0">
        <p className="text-tinta font-medium text-pretty">{title}</p>
        <div className="text-tinta-media mt-1.5 text-[0.9375rem] leading-relaxed text-pretty [&_code]:bg-marfil-hondo [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-[0.875em] [&_p]:mt-2 [&_p:first-child]:mt-0">
          {children}
        </div>
      </div>
    </aside>
  );
}

/**
 * Bloque «explicado fácil» / «detalle técnico».
 *
 * Los dos niveles conviven en la misma página en lugar de vivir en pestañas.
 * Quien quiere la versión corta la lee y sigue; quien quiere la larga la
 * despliega sin perder el lugar. Con pestañas, la mitad del contenido se
 * vuelve invisible para el buscador y para quien imprime.
 */
export function TwoLevelExplainer({
  id,
  title,
  simple,
  technical,
  className,
}: {
  id?: string;
  title: string;
  simple: React.ReactNode;
  technical?: React.ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={cn("border-linea scroll-mt-24 border-t py-9", className)}>
      <h3 className="font-editorial text-tinta text-[1.375rem] leading-snug font-semibold text-balance">
        {title}
      </h3>
      <div className="text-tinta-media mt-3 max-w-[42rem] text-[1.0625rem] leading-[1.7] text-pretty [&_p]:mt-3 [&_p:first-child]:mt-0">
        {simple}
      </div>
      {technical ? (
        <details className="group mt-5">
          <summary className="text-azul marker:content-none inline-flex cursor-pointer list-none items-center gap-1.5 text-sm font-medium">
            <span className="group-open:hidden">Ver el detalle técnico</span>
            <span className="hidden group-open:inline">Ocultar el detalle técnico</span>
          </summary>
          <div className="border-linea text-tinta-media mt-4 max-w-[42rem] border-l-2 pl-5 text-[0.9375rem] leading-[1.7] [&_code]:bg-marfil-hondo [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-[0.875em] [&_li]:mb-1.5 [&_p]:mt-3 [&_p:first-child]:mt-0 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
            {technical}
          </div>
        </details>
      ) : null}
    </section>
  );
}
