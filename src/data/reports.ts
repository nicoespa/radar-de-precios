import type { Report } from "./types";

/**
 * Archivo de informes mensuales.
 *
 * ⚠️ TEXTOS DE DEMOSTRACIÓN. Están escritos contra la serie simulada de
 * `series.ts`: cada afirmación es verificable en esos datos, pero ninguno de
 * estos informes fue publicado por el Centro. Al conectar la fuente real, este
 * archivo se reemplaza por el CMS o el repositorio de informes que use el
 * Centro. Ver `docs/CONECTAR-DATOS.md`.
 */
export const REPORTS: Report[] = [
  {
    slug: "2026-07",
    period: "2026-07",
    title: "Panificados marca la mayor diferencia de precios de la serie",
    finding:
      "Panificados alcanzó 3,8% de dispersión: el valor más alto que registró cualquier categoría desde que se publica el índice.",
    summary:
      "La distancia entre la categoría con mayor y menor dispersión llegó a 1,3 puntos porcentuales, la más amplia de los últimos dos años. El promedio nacional se mantuvo en 3,0%. Las jurisdicciones del área metropolitana quedaron por encima de ese promedio y las patagónicas por debajo.",
    publishedAt: "2026-07-18",
    keyPoints: [
      "Panificados lleva diez meses consecutivos al frente del ranking.",
      "Higiene y limpieza se sostiene por encima del promedio nacional, en 3,4%.",
      "Frutas y verduras vuelve a ser la categoría con precios más parecidos entre comercios, en 2,5%.",
      "Dos combinaciones de provincia y categoría quedaron sin publicar por observaciones insuficientes.",
    ],
    isDemoData: true,
  },
  {
    slug: "2026-06",
    period: "2026-06",
    title: "El promedio nacional llega a 3,0%",
    finding:
      "El promedio nacional de dispersión tocó 3,0% por primera vez en 2026, empujado por Panificados y Carnes.",
    summary:
      "Después de cinco meses entre 2,8% y 2,9%, el promedio del país subió una décima. El movimiento no fue generalizado: lo explican dos categorías, mientras Almacén y Lácteos se mantuvieron estables.",
    publishedAt: "2026-06-17",
    keyPoints: [
      "Panificados llegó a 3,7%, su tercer aumento mensual seguido.",
      "Carnes trepó a 2,4% y se acercó al promedio del país.",
      "Almacén no se movió del rango en el que viene desde hace un año.",
    ],
    isDemoData: true,
  },
  {
    slug: "2026-05",
    period: "2026-05",
    title: "Carnes se aleja de su piso histórico",
    finding:
      "Carnes llegó a 2,4%: seis décimas por encima del mínimo que había marcado a principios de 2025.",
    summary:
      "La categoría con los precios más parecidos entre comercios durante casi toda la serie empezó a mostrar diferencias mayores. Sigue por debajo del promedio nacional, pero la brecha se achicó.",
    publishedAt: "2026-05-18",
    keyPoints: [
      "Carnes pasó de 1,8% a 2,4% en dieciséis meses.",
      "Panificados aceleró a 3,6%.",
      "El promedio nacional se sostuvo en 2,9%.",
    ],
    isDemoData: true,
  },
  {
    slug: "2026-04",
    period: "2026-04",
    title: "Frutas y verduras toca el piso de la serie",
    finding:
      "Frutas y verduras se estabilizó en 2,4%, el valor más bajo que registró la categoría en dos años.",
    summary:
      "Los precios de frescos son hoy los más parecidos entre comercios de toda la canasta analizada. Es un cambio marcado: al comienzo de la serie, en 2024, la categoría estaba entre las de mayor dispersión.",
    publishedAt: "2026-04-16",
    keyPoints: [
      "Frutas y verduras cayó desde 3,2% en agosto de 2024 hasta 2,4%.",
      "El promedio nacional subió una décima, a 2,9%.",
      "Panificados y Almacén se mantuvieron sin cambios relevantes.",
    ],
    isDemoData: true,
  },
  {
    slug: "2026-03",
    period: "2026-03",
    title: "Almacén cierra un año sin cambios relevantes",
    finding:
      "Almacén marcó 3,1%: lleva doce meses moviéndose dentro de un rango de dos décimas.",
    summary:
      "Es la categoría más estable del índice. Su comportamiento contrasta con Panificados y Carnes, que vienen subiendo, y con Frutas y verduras, que viene bajando.",
    publishedAt: "2026-03-17",
    keyPoints: [
      "Almacén osciló entre 3,0% y 3,2% durante todo el período.",
      "Panificados se ubicó en 3,3%.",
      "El promedio nacional cerró el trimestre en 2,8%.",
    ],
    isDemoData: true,
  },
  {
    slug: "2026-02",
    period: "2026-02",
    title: "Lácteos sostiene su descenso",
    finding: "Lácteos marcó 2,8% y encadenó cinco meses sin subir.",
    summary:
      "La categoría viene achicando diferencias entre comercios desde el cierre de 2025. Es el descenso más sostenido de la serie después del de Frutas y verduras.",
    publishedAt: "2026-02-17",
    keyPoints: [
      "Lácteos bajó desde 3,1% al inicio de la serie hasta 2,8%.",
      "Panificados llegó a 3,4% y amplió la brecha con el resto.",
      "La distancia entre la categoría más alta y la más baja fue de 1,1 puntos porcentuales.",
    ],
    isDemoData: true,
  },
  {
    slug: "2026-01",
    period: "2026-01",
    title: "El verano no cambió el patrón",
    finding: "Panificados encabezó el ranking por cuarto mes consecutivo, con 3,3%.",
    summary:
      "El primer informe del año no muestra el reacomodamiento estacional que suele esperarse en enero. El orden de las categorías se mantuvo casi idéntico al del trimestre anterior.",
    publishedAt: "2026-01-20",
    keyPoints: [
      "Panificados, Higiene y limpieza y Almacén ocuparon los tres primeros puestos.",
      "Carnes siguió siendo la categoría con precios más parecidos entre comercios.",
      "El promedio nacional quedó en 2,8%.",
    ],
    isDemoData: true,
  },
  {
    slug: "2025-12",
    period: "2025-12",
    title: "Panificados consolida el primer puesto",
    finding:
      "Panificados llegó a 3,3% y consolidó el liderazgo que le había quitado a Almacén en octubre.",
    summary:
      "El cambio en la cabeza del ranking se sostuvo durante todo el trimestre. Panificados venía subiendo desde el inicio de la serie, mientras Almacén se mantenía plano.",
    publishedAt: "2025-12-16",
    keyPoints: [
      "Panificados subió siete décimas desde agosto de 2024.",
      "Almacén cerró el año en 3,1%, prácticamente donde había empezado.",
      "El promedio nacional cerró 2025 en 2,8%.",
    ],
    isDemoData: true,
  },
];

export const REPORTS_BY_SLUG = new Map(REPORTS.map((r) => [r.slug, r]));
