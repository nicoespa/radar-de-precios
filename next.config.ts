import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // El repositorio de datos reales lee data/procesado/mensual.json con fs en
  // tiempo de ejecución (rutas dinámicas como /explorar). En un despliegue
  // serverless ese archivo tiene que viajar con la función; sin esto, el
  // trazado estático no lo detecta y el sitio caería a los datos de
  // demostración sólo en producción.
  outputFileTracingIncludes: {
    "/**": ["./data/procesado/**"],
  },
};

export default nextConfig;
