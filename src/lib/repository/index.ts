import { MockPriceDataRepository } from "./mock";
import { SepaPriceDataRepository } from "./sepa";
import type { PriceDataRepository } from "./types";

export type { PriceDataRepository } from "./types";
export { WINDOW_LABEL, WINDOW_COMPARISON_LABEL } from "./labels";

let instance: PriceDataRepository | null = null;

/**
 * Punto único de acceso a los datos. Nada más en la aplicación sabe de dónde
 * vienen.
 *
 * La fuente se elige con la variable de entorno `RADAR_FUENTE`:
 *
 * - `sepa` — datos reales del dataset «Precios Claros - Base SEPA»,
 *   procesados por `npm run sepa` en `data/procesado/mensual.json`.
 *   Ver docs/FUENTE-SEPA.md.
 * - cualquier otro valor (o ausente) — datos simulados de demostración.
 *
 * Si se pide `sepa` y el archivo procesado no existe, se cae a los datos
 * simulados con un aviso: un sitio con datos de demostración correctamente
 * rotulados es mejor que un sitio caído.
 *
 * Este módulo usa el sistema de archivos, así que es sólo de servidor; los
 * componentes de cliente que necesitan etiquetas importan `./labels`.
 */
export function getPriceDataRepository(): PriceDataRepository {
  if (instance) return instance;

  if (process.env.RADAR_FUENTE === "sepa") {
    try {
      instance = new SepaPriceDataRepository();
      return instance;
    } catch (error) {
      console.warn(
        `RADAR_FUENTE=sepa pero no se pudieron cargar los datos procesados (${
          error instanceof Error ? error.message : error
        }). Corré «npm run sepa» y volvé a intentar. Mientras tanto, datos de demostración.`,
      );
    }
  }

  instance = new MockPriceDataRepository();
  return instance;
}

/** Sólo para tests: fuerza una implementación distinta. */
export function setPriceDataRepository(repository: PriceDataRepository | null): void {
  instance = repository;
}
