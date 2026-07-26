import type { GlossaryTerm, GlossaryTermId } from "./types";

/**
 * Glosario del producto.
 *
 * Cada término que aparece en un titular tiene que poder explicarse en el
 * lugar donde aparece. La versión `short` alimenta los tooltips «¿Qué
 * significa?»; la versión `long`, la página de metodología.
 */
export const GLOSSARY: GlossaryTerm[] = [
  {
    id: "dispersion",
    term: "Dispersión de precios",
    short:
      "Cuánto varía el precio de un mismo producto entre distintos comercios. Cuanto más alta, más diferencias hay.",
    long: "La dispersión mide qué tan distintos son los precios de un mismo producto en los comercios relevados durante un mes. Se expresa en porcentaje: un valor de 3,8% indica que los precios de esa categoría se apartan, en promedio, un 3,8% del precio típico. No indica cuánto puede ahorrar una persona: para eso haría falta conocer qué compra, dónde compra y a qué comercios puede llegar.",
  },
  {
    id: "promedio-nacional",
    term: "Promedio nacional",
    short:
      "El valor del índice para todo el país, calculado como promedio de las jurisdicciones ponderado por su población.",
    long: "El promedio nacional no es el promedio simple de las 24 jurisdicciones: cada una pesa según su población, para que el resultado represente a las personas y no a las divisiones administrativas. Buenos Aires, con casi el 40% de la población del país, pesa mucho más que Tierra del Fuego.",
  },
  {
    id: "puntos-porcentuales",
    term: "Puntos porcentuales",
    short:
      "La unidad que se usa para comparar dos porcentajes entre sí. De 3,8% a 2,5% hay 1,3 puntos porcentuales.",
    long: "Cuando se compara un porcentaje con otro, la diferencia se expresa en puntos porcentuales y no en por ciento. Pasar de 2,5% a 3,8% es un aumento de 1,3 puntos porcentuales, no de 1,3%. La distinción importa porque «1,3%» de 2,5% serían apenas 0,03 puntos.",
  },
  {
    id: "percentil",
    term: "Percentil",
    short:
      "La posición de un valor dentro de todos los valores históricos. El percentil 80 significa que supera al 80% de ellos.",
    long: "Los tres niveles de oportunidad («mayor oportunidad de comparación», «oportunidad media» y «precios más similares») no usan umbrales elegidos a mano: se calculan como tercios de la distribución histórica del índice. Así, la etiqueta significa «alto respecto de lo que este indicador suele valer», y se recalcula sola cuando la serie crece.",
  },
  {
    id: "cobertura",
    term: "Cobertura",
    short:
      "Cuántas sucursales, productos y observaciones respaldan un valor. Menos cobertura, menos confiable el número.",
    long: "Cada valor del índice se calcula sobre una cantidad determinada de observaciones de precios. Cuando esa cantidad es baja, el valor se mueve mucho de un mes a otro por razones que no tienen que ver con el mercado sino con el muestreo. Por eso el producto informa la cobertura junto a cada cifra y directamente no publica un valor cuando no alcanza el mínimo.",
  },
  {
    id: "sepa",
    term: "SEPA",
    short:
      "Sistema Electrónico de Publicidad de Precios Argentinos: la fuente pública de precios de supermercados.",
    long: "SEPA es el sistema por el cual los comercios alcanzados por la normativa publican los precios de sus productos. Es información pública y es la fuente original de este índice. El Centro no releva precios por cuenta propia: procesa lo que SEPA publica.",
  },
];

export const GLOSSARY_BY_ID = new Map<GlossaryTermId, GlossaryTerm>(
  GLOSSARY.map((t) => [t.id, t]),
);
