import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// La suite verifica el escenario simulado; si el entorno local apunta a los
// datos reales de SEPA (.env.local), acá se vuelve a la fuente de referencia.
delete process.env.RADAR_FUENTE;

afterEach(cleanup);
