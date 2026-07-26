import { Container } from "@/components/ui/section";
import { LoadingRegion, Skeleton, SkeletonRows } from "@/components/ui/states";

/**
 * Carga inicial.
 *
 * El esqueleto reproduce la estructura real de la página —titular, bajada,
 * franja de datos, filas— para que cuando llegue el contenido nada se corra de
 * lugar. Un rectángulo genérico avisa que algo viene, pero garantiza el salto.
 */
export default function Loading() {
  return (
    <LoadingRegion label="Cargando los datos del índice">
      <Container width="ancho">
        <div className="py-14 sm:py-20">
          <div className="grid gap-x-14 gap-y-12 lg:grid-cols-[1.25fr_1fr]">
            <div>
              <Skeleton className="h-4 w-52" />
              <Skeleton className="mt-6 h-14 w-full max-w-2xl" />
              <Skeleton className="mt-3 h-14 w-3/4 max-w-xl" />
              <Skeleton className="mt-7 h-5 w-full max-w-lg" />
              <Skeleton className="mt-2 h-5 w-4/5 max-w-md" />
              <div className="mt-9 flex gap-3">
                <Skeleton className="h-12 w-40" />
                <Skeleton className="h-12 w-40" />
              </div>
            </div>
            <div className="border-linea border-t pt-7">
              <Skeleton className="h-4 w-56" />
              <div className="mt-6 space-y-3">
                {Array.from({ length: 7 }).map((_, i) => (
                  <Skeleton key={i} className="h-4 w-full" />
                ))}
              </div>
            </div>
          </div>

          <div className="border-linea mt-16 border-t pt-10">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="mt-5 h-9 w-96 max-w-full" />
            <SkeletonRows className="mt-8" />
          </div>
        </div>
      </Container>
    </LoadingRegion>
  );
}
