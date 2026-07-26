import { MockPriceDataRepository } from "./mock";
import type { PriceDataRepository } from "./types";

export type { PriceDataRepository } from "./types";
export { WINDOW_LABEL, WINDOW_COMPARISON_LABEL } from "./mock";

let instance: PriceDataRepository | null = null;

/**
 * Punto único de acceso a los datos.
 *
 * **Para conectar la fuente real hay que cambiar exactamente esta función.**
 * Nada más en la aplicación sabe de dónde vienen los datos.
 *
 * ```ts
 * export function getPriceDataRepository(): PriceDataRepository {
 *   if (instance) return instance;
 *   instance = process.env.NEXT_PUBLIC_DATA_SOURCE === "api"
 *     ? new ApiPriceDataRepository(process.env.PRICE_API_URL!)
 *     : new MockPriceDataRepository();
 *   return instance;
 * }
 * ```
 *
 * Ver `docs/CONECTAR-DATOS.md` para las tres rutas previstas: API REST,
 * archivos CSV procesados y base de datos (Supabase o PostgreSQL).
 */
export function getPriceDataRepository(): PriceDataRepository {
  if (!instance) {
    instance = new MockPriceDataRepository();
  }
  return instance;
}

/** Sólo para tests: fuerza una implementación distinta. */
export function setPriceDataRepository(repository: PriceDataRepository | null): void {
  instance = repository;
}
