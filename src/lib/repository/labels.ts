import type { TimeWindow } from "@/data/types";

/**
 * Etiquetas de la ventana temporal.
 *
 * Viven en su propio módulo —sin ninguna otra dependencia— porque las
 * importan componentes de cliente. El resto del repositorio usa APIs de
 * Node (sistema de archivos) y no puede entrar en un bundle de navegador.
 */
export const WINDOW_LABEL: Record<TimeWindow, string> = {
  mes: "Último mes",
  "6m": "Últimos seis meses",
  "12m": "Último año",
};

/** Etiqueta con la que se nombra la comparación según la ventana elegida. */
export const WINDOW_COMPARISON_LABEL: Record<TimeWindow, string> = {
  mes: "vs. mes anterior",
  "6m": "vs. semestre anterior",
  "12m": "vs. año anterior",
};
