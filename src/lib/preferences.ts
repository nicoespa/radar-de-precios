/**
 * Preferencias locales del lector.
 *
 * La única personalización del sitio —la jurisdicción propia— se guarda en
 * `localStorage`, en este dispositivo y en ningún otro lado. No hay cuentas,
 * no hay cookies de seguimiento y el dato nunca viaja al servidor: un sitio
 * que publica datos públicos no necesita saber quién lo lee.
 *
 * Está implementado como un pequeño store externo para `useSyncExternalStore`:
 * así el primer render coincide con el HTML servido (que no conoce la
 * elección), y todos los componentes que la usan se enteran del cambio en el
 * momento, sin efectos ni estado duplicado.
 *
 * Si el almacenamiento está bloqueado (modo incógnito estricto, políticas
 * corporativas), la elección vive en memoria durante la visita: la
 * personalización funciona igual, sólo que no sobrevive a la pestaña.
 */
import * as React from "react";

const MY_PROVINCE_KEY = "radar-de-precios:mi-jurisdiccion";

const listeners = new Set<() => void>();
let memoryFallback: string | null = null;

/** Slug de la jurisdicción elegida, o `null` si no hay ninguna. */
export function readMyProvinceSlug(): string | null {
  try {
    return window.localStorage.getItem(MY_PROVINCE_KEY) ?? memoryFallback;
  } catch {
    return memoryFallback;
  }
}

/** Guarda la elección y avisa a quien la esté mostrando; con `null` la olvida. */
export function storeMyProvinceSlug(slug: string | null): void {
  memoryFallback = slug;
  try {
    if (slug) window.localStorage.setItem(MY_PROVINCE_KEY, slug);
    else window.localStorage.removeItem(MY_PROVINCE_KEY);
  } catch {
    // Sin almacenamiento persistente alcanza con la copia en memoria.
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  // El evento `storage` cubre el cambio hecho desde otra pestaña.
  const onStorage = (event: StorageEvent) => {
    if (event.key === MY_PROVINCE_KEY || event.key === null) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** La jurisdicción elegida, siempre al día. En el servidor es `null`. */
export function useMyProvinceSlug(): string | null {
  return React.useSyncExternalStore(subscribe, readMyProvinceSlug, () => null);
}
