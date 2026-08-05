import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getPriceDataRepository } from "@/lib/repository";
import { DATASET_METADATA, METHODOLOGY_STATUS, SITE } from "@/data/metadata";
import { Container, Section } from "@/components/ui/section";
import { Button } from "@/components/ui/button";
import { DemoBadge } from "@/components/ui/badges";
import {
  MethodologyCallout,
  TwoLevelExplainer,
} from "@/components/methodology/methodology-callout";
import { AccessibleDataTable } from "@/components/ui/data-table";
import { formatDate } from "@/lib/format";
import { LEVEL_BREAKS } from "@/lib/stats";

export const metadata: Metadata = {
  title: "Metodología",
  description:
    "Qué mide y qué no mide el Índice de Competencia de Precios: unidad de análisis, selección de productos, normalización, tratamiento de promociones y faltantes, ponderación regional y limitaciones.",
  alternates: { canonical: "/metodologia" },
};

const SECCIONES = [
  { id: "que-mide", label: "Qué mide" },
  { id: "que-no-mide", label: "Qué no mide" },
  { id: "formula", label: "Fórmula" },
  { id: "unidad", label: "Unidad de análisis" },
  { id: "productos", label: "Selección de productos" },
  { id: "marcas", label: "Marcas y presentaciones" },
  { id: "normalizacion", label: "Normalización" },
  { id: "promociones", label: "Promociones" },
  { id: "faltantes", label: "Faltantes" },
  { id: "extremos", label: "Valores extremos" },
  { id: "ponderacion", label: "Ponderación regional" },
  { id: "niveles", label: "Niveles interpretativos" },
  { id: "frecuencia", label: "Frecuencia" },
  { id: "limitaciones", label: "Limitaciones" },
];

export default async function MetodologiaPage() {
  const repository = getPriceDataRepository();
  const [glossary, datasetMetadata] = await Promise.all([
    repository.getGlossary(),
    repository.getMetadata(),
  ]);

  return (
    <>
      <Container width="normal">
        <div className="pt-12 pb-4 sm:pt-16">
          <p className="versalita text-tinta-suave mb-4 text-sm">Metodología</p>
          <h1 className="font-editorial text-tinta max-w-3xl text-[2.25rem] leading-[1.06] font-semibold tracking-[-0.02em] text-balance sm:text-[3rem]">
            Cómo se construye el índice
          </h1>
          <p className="text-tinta-media mt-5 max-w-2xl text-[1.125rem] leading-relaxed text-pretty">
            Cada sección tiene una versión corta, en lenguaje corriente, y un detalle técnico que
            se despliega. La corta alcanza para leer bien las cifras del sitio; la larga es para
            quien quiera reproducir el cálculo.
          </p>
        </div>
      </Container>

      <Container width="normal">
        <nav aria-label="Secciones de la metodología" className="border-linea border-t py-6">
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {SECCIONES.map((seccion) => (
              <li key={seccion.id}>
                <a
                  href={`#${seccion.id}`}
                  className="text-tinta-media hover:text-azul text-sm hover:underline underline-offset-4"
                >
                  {seccion.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </Container>

      <Container width="normal">
        <div className="pb-16">
          <TwoLevelExplainer
            id="que-mide"
            title="Qué mide el índice"
            simple={
              <>
                <p>
                  Mide <strong>cuánto varían los precios de un mismo producto entre distintos
                  comercios</strong>, en un mes y en una jurisdicción determinados. Si el mismo
                  paquete de fideos cuesta casi lo mismo en todos lados, el índice da bajo. Si
                  cuesta muy distinto según dónde se compre, da alto.
                </p>
                <p>
                  Se expresa en porcentaje. Un valor de 3,8% quiere decir que los precios de esa
                  categoría se apartan, en promedio, un 3,8% del precio típico de esos productos.
                </p>
              </>
            }
            technical={
              <>
                <p>
                  Para cada producto comparable <code>i</code> dentro de una celda de período,
                  jurisdicción y categoría, se calcula un coeficiente de variación sobre los
                  precios observados en las distintas sucursales. La categoría se resuelve
                  agregando los coeficientes de sus productos, y la jurisdicción agregando sus
                  categorías.
                </p>
                <p>
                  El índice es una medida de <strong>dispersión relativa</strong>, no de nivel: dos
                  jurisdicciones con precios muy distintos entre sí pueden tener el mismo valor del
                  índice si en ambas los comercios locales cobran cosas parecidas entre ellos.
                </p>
              </>
            }
          />

          <TwoLevelExplainer
            id="que-no-mide"
            title="Qué no mide"
            simple={
              <>
                <p>
                  <strong>No mide cuánto se puede ahorrar.</strong> El ahorro de una persona
                  concreta depende de qué compra, a qué comercios puede llegar y cuánto le cuesta
                  moverse entre ellos. Nada de eso está en estos datos.
                </p>
                <p>
                  <strong>No mide inflación.</strong> Que la dispersión suba no significa que los
                  precios suban; significa que se separan más entre sí. Pueden estar bajando y
                  separándose al mismo tiempo.
                </p>
                <p>
                  <strong>No mide cuán competitivo es un mercado.</strong> Más dispersión suele
                  aparecer donde conviven formatos comerciales distintos —un mayorista, un
                  discount y un supermercado premium en la misma ciudad—, y eso no es lo mismo que
                  «más competencia». Una plaza con un solo actor puede tener dispersión bajísima.
                </p>
              </>
            }
          />

          <TwoLevelExplainer
            id="formula"
            title="Fórmula utilizada"
            simple={
              <>
                <p>
                  El cálculo tiene tres pasos: primero se mide la dispersión producto por producto,
                  después se promedian los productos dentro de cada categoría, y por último se
                  promedian las jurisdicciones ponderando por población.
                </p>
                {!METHODOLOGY_STATUS.formulaConfirmed ? (
                  <MethodologyCallout kind="pendiente" title={METHODOLOGY_STATUS.formulaPlaceholder}>
                    <p>
                      La especificación exacta —qué estadístico de dispersión se usa, cómo se
                      agregan los productos dentro de una categoría y qué ponderadores se aplican—
                      la define el {SITE.centerName}. Este bloque queda marcado como pendiente
                      hasta que esa especificación esté publicada.
                    </p>
                    <p>
                      Lo que aparece abajo es la estructura de cálculo que usa esta demostración,
                      no una fórmula oficial. Sirve para entender cómo se encadenan los pasos y
                      para revisar que el sitio muestre lo que la fórmula real diga.
                    </p>
                  </MethodologyCallout>
                ) : null}
              </>
            }
            technical={
              <>
                <p>Estructura de cálculo de la demostración, paso a paso:</p>
                <ul>
                  <li>
                    <strong>Producto:</strong> <code>cv(i) = σ(precios de i) / μ(precios de i)</code>,
                    sobre las sucursales con al menos una observación válida de <code>i</code> en el
                    mes.
                  </li>
                  <li>
                    <strong>Categoría dentro de una jurisdicción:</strong> media de los{" "}
                    <code>cv(i)</code> de sus productos.
                  </li>
                  <li>
                    <strong>Jurisdicción:</strong> media simple de sus categorías. Cada categoría
                    pesa igual, para que el valor se pueda explicar en una oración y no dependa de
                    cuántos productos entraron en cada una.
                  </li>
                  <li>
                    <strong>Nacional:</strong> media de las jurisdicciones ponderada por población.
                    Ver la sección de ponderación regional.
                  </li>
                </ul>
                <p>
                  El orden importa: promediar todas las celdas de golpe le daría más peso a las
                  jurisdicciones con más categorías publicadas, en lugar de a las que tienen más
                  gente.
                </p>
              </>
            }
          />

          <TwoLevelExplainer
            id="unidad"
            title="Unidad de análisis"
            simple={
              <p>
                La unidad mínima es la combinación de <strong>mes, jurisdicción y categoría</strong>.
                Es el nivel al que se publica cada cifra del sitio y al que se puede descargar el
                dataset.
              </p>
            }
            technical={
              <p>
                Por debajo de esa unidad, el pipeline trabaja con observaciones de precio a nivel
                de producto y sucursal. Esas observaciones no se publican: son muchas, cambian de
                estructura entre períodos y su republicación tendría que resolverse con la fuente.
                El agregado publicado es reproducible a partir de SEPA siguiendo estos pasos.
              </p>
            }
          />

          <TwoLevelExplainer
            id="productos"
            title="Selección de productos"
            simple={
              <p>
                Entran los productos que aparecen en una cantidad suficiente de comercios durante
                el mes. Un producto que se vende en tres sucursales de todo el país no permite
                medir nada sobre diferencias de precios, y sumarlo agregaría ruido en lugar de
                información.
              </p>
            }
            technical={
              <ul>
                <li>Se exige presencia mínima en sucursales y continuidad respecto del mes anterior.</li>
                <li>
                  Se excluyen productos cuya identificación cambia entre períodos, porque una serie
                  que compara dos productos distintos no es una serie.
                </li>
                <li>
                  La canasta se revisa al inicio de cada período; los cambios quedan registrados en
                  el informe mensual correspondiente.
                </li>
              </ul>
            }
          />

          <TwoLevelExplainer
            id="marcas"
            title="Tratamiento de marcas y presentaciones"
            simple={
              <p>
                Se comparan productos equivalentes entre sí: la misma marca, la misma presentación
                y el mismo tamaño. Comparar una primera marca con una marca propia mezclaría dos
                cosas distintas —diferencias de precio entre comercios y diferencias entre
                productos— en un mismo número.
              </p>
            }
            technical={
              <p>
                La clave de comparación es la combinación de identificador de producto, marca y
                presentación. Las marcas propias de cada cadena se tratan como productos separados
                y no se comparan entre cadenas: por definición no existen en las góndolas de la
                competencia.
              </p>
            }
          />

          <TwoLevelExplainer
            id="normalizacion"
            title="Normalización por peso o volumen"
            simple={
              <p>
                Los precios se llevan a una unidad común —el kilo, el litro, la unidad— antes de
                compararlos. Sin ese paso, un envase de un litro y medio a mayor precio parecería
                más caro que uno de un litro, cuando puede ser más barato por litro.
              </p>
            }
            technical={
              <p>
                La normalización se aplica dentro de cada grupo de comparación, no entre grupos.
                Los productos cuya unidad de medida no se puede resolver con la información
                publicada quedan fuera del cálculo y se contabilizan en las estadísticas de
                cobertura.
              </p>
            }
          />

          <TwoLevelExplainer
            id="promociones"
            title="Tratamiento de promociones"
            simple={
              <p>
                Se usa el precio de lista, que es el que paga cualquier persona sin condiciones. Las
                promociones que dependen del medio de pago, del día o de un programa de fidelidad
                no están disponibles para todo el mundo, y meterlas mediría el acceso a esos
                beneficios y no las diferencias de precio.
              </p>
            }
            technical={
              <MethodologyCallout title="Decisión con contrapartida">
                <p>
                  Usar el precio de lista subestima la dispersión real que enfrenta alguien que sí
                  tiene acceso a los descuentos. La decisión inversa —incluir promociones— la
                  sobreestimaría para quien no los tiene. Se optó por la primera porque es
                  reproducible desde la fuente pública; la segunda exigiría modelar el acceso a
                  cada beneficio.
                </p>
              </MethodologyCallout>
            }
          />

          <TwoLevelExplainer
            id="faltantes"
            title="Tratamiento de faltantes"
            simple={
              <p>
                Si un producto no tiene precio publicado en una sucursal, esa observación
                simplemente no entra. No se rellena con el precio del mes anterior ni con el
                promedio de las otras sucursales: los dos rellenos empujarían el índice hacia
                abajo y harían parecer que los precios se parecen más de lo que se parecen.
              </p>
            }
            technical={
              <p>
                Cuando los faltantes dejan una celda por debajo del mínimo de observaciones, la
                celda no se publica. Aparece marcada como «observaciones insuficientes» en el
                mapa, en las tablas y en el dataset descargable, con el campo{" "}
                <code>confidence_level</code> en <code>insufficient</code>.
              </p>
            }
          />

          <TwoLevelExplainer
            id="extremos"
            title="Exclusión de valores extremos"
            simple={
              <p>
                Se descartan los precios claramente cargados con error —un cero de más, un decimal
                corrido— antes de calcular. Un solo precio mal cargado puede duplicar la dispersión
                de una categoría entera.
              </p>
            }
            technical={
              <p>
                La exclusión se aplica a nivel de producto y período, sobre la distribución de
                precios de ese producto en el mes, y queda registrada: la cantidad de observaciones
                descartadas se informa en la cobertura. Un criterio que descarte demasiado también
                distorsiona, así que la tasa de exclusión se monitorea como indicador de calidad.
              </p>
            }
          />

          <TwoLevelExplainer
            id="ponderacion"
            title="Ponderación regional"
            simple={
              <p>
                El promedio nacional no es el promedio simple de las 24 jurisdicciones: cada una
                pesa según su población. Buenos Aires concentra casi el 40% de la gente del país;
                Tierra del Fuego, menos del 1%. Un promedio simple les daría el mismo peso y el
                resultado dejaría de representar a las personas.
              </p>
            }
            technical={
              <p>
                Los ponderadores se derivan de la población de cada jurisdicción según el Censo
                2022. Cuando una jurisdicción no publica valor en un período, su peso se redistribuye
                proporcionalmente entre las que sí lo hacen, en lugar de contarla como cero.
              </p>
            }
          />

          <TwoLevelExplainer
            id="niveles"
            title="Cómo se calculan los niveles interpretativos"
            simple={
              <>
                <p>
                  Las etiquetas «mayor oportunidad de comparación», «oportunidad media» y «precios
                  más similares» <strong>no usan umbrales elegidos a mano</strong>. Se calculan
                  como tercios de la distribución histórica del propio índice.
                </p>
                <p>
                  Así, «alto» quiere decir alto respecto de lo que este indicador suele valer, y no
                  respecto de un número que alguien decidió alguna vez. A medida que la serie
                  crece, los cortes se recalculan solos.
                </p>
              </>
            }
            technical={
              <>
                <ul>
                  <li>
                    <strong>Ranking de categorías:</strong> la distribución de referencia junta
                    todas las categorías de todos los períodos, calculadas con la misma ventana
                    temporal que el valor que se va a clasificar. Si se comparara cada categoría
                    contra su propio pasado, una categoría con precios muy parecidos entre
                    comercios quedaría marcada como oportunidad sólo por venir subiendo.
                  </li>
                  <li>
                    <strong>Mapa:</strong> la referencia son las 24 jurisdicciones a lo largo de los
                    últimos doce meses. La ventana móvil evita que una dispersión que sube en todo
                    el país deje a casi cualquier jurisdicción etiquetada como «mayor oportunidad»
                    simplemente por ser reciente.
                  </li>
                  <li>
                    Los cortes están en los percentiles{" "}
                    <code>{Math.round(LEVEL_BREAKS.bajo * 100)}</code> y{" "}
                    <code>{Math.round(LEVEL_BREAKS.alto * 100)}</code>.
                  </li>
                  <li>
                    La clasificación se hace sobre el valor publicado, redondeado a un decimal. Si
                    se usara la precisión interna, dos celdas que muestran 2,6% podrían terminar
                    con etiquetas distintas.
                  </li>
                </ul>
              </>
            }
          />

          <TwoLevelExplainer
            id="frecuencia"
            title="Frecuencia de actualización"
            simple={
              <p>
                {DATASET_METADATA.updateFrequency}. La última actualización fue el{" "}
                {formatDate(DATASET_METADATA.lastUpdated)} y la próxima está prevista para el{" "}
                {formatDate(DATASET_METADATA.nextUpdate)}.
              </p>
            }
          />

          <TwoLevelExplainer
            id="limitaciones"
            title="Limitaciones del análisis"
            simple={
              <>
                <p>Las que conviene tener presentes al leer cualquier cifra del sitio:</p>
                <ul className="mt-3 list-disc space-y-2 pl-5">
                  <li>
                    <strong>Sólo mide lo que SEPA publica.</strong> Quedan afuera los comercios de
                    cercanía, las ferias y los mayoristas que no están alcanzados por la normativa,
                    que en muchas localidades son una parte importante de dónde se compra.
                  </li>
                  <li>
                    <strong>El precio publicado no siempre es el precio de la góndola.</strong> Puede
                    haber diferencias de carga, de vigencia o de disponibilidad real.
                  </li>
                  <li>
                    <strong>La jurisdicción es una unidad gruesa.</strong> Dentro de una provincia
                    grande conviven realidades muy distintas, y el promedio provincial no las
                    distingue.
                  </li>
                  <li>
                    <strong>La cobertura es desigual.</strong> Algunas jurisdicciones tienen pocas
                    sucursales relevadas y sus valores se mueven más de un mes a otro por razones
                    de muestreo. Por eso cada cifra viene acompañada de su cobertura.
                  </li>
                  <li>
                    <strong>Dispersión no es ahorro.</strong> Es la limitación que más se presta a
                    confusión, y por eso está repetida en todo el sitio.
                  </li>
                </ul>
              </>
            }
          />

          <section className="border-linea border-t py-9">
            <h2 className="font-editorial text-tinta text-[1.5rem] leading-snug font-semibold">
              Un ejemplo con números
            </h2>
            <p className="text-tinta-media mt-3 max-w-[42rem] leading-relaxed text-pretty">
              Un mismo paquete de yerba de 1 kg, relevado en cinco sucursales de la misma
              jurisdicción durante el mismo mes:
            </p>

            <AccessibleDataTable
              className="mt-6 max-w-lg"
              caption="Ejemplo de cálculo de dispersión para un producto en cinco sucursales."
              dense
              rows={[
                { sucursal: "Sucursal A", precio: 8_450 },
                { sucursal: "Sucursal B", precio: 8_990 },
                { sucursal: "Sucursal C", precio: 9_100 },
                { sucursal: "Sucursal D", precio: 8_700 },
                { sucursal: "Sucursal E", precio: 9_260 },
              ]}
              rowKey={(row) => row.sucursal}
              columns={[
                { key: "suc", header: "Sucursal", render: (row) => row.sucursal },
                {
                  key: "precio",
                  header: "Precio de lista",
                  align: "right",
                  render: (row) => (
                    <span className="tabular">$ {row.precio.toLocaleString("es-AR")}</span>
                  ),
                },
              ]}
            />

            <div className="text-tinta-media mt-6 max-w-[42rem] space-y-2 leading-relaxed">
              <p>
                El precio promedio es <strong>$ 8.900</strong> y el desvío estándar,{" "}
                <strong>$ 290</strong>.
              </p>
              <p className="tabular">
                Dispersión = 290 ÷ 8.900 = <strong>3,3%</strong>
              </p>
              <p>
                Eso es lo que significa un 3,3%: los precios de ese producto se apartan, en
                promedio, un 3,3% de los $ 8.900. Entre la sucursal más barata y la más cara hay{" "}
                <strong>$ 810</strong>, que es un 9,1% del precio promedio. Las dos cifras dicen
                cosas distintas, y el sitio publica la primera y no la segunda porque la brecha
                entre extremos depende mucho de cuántas sucursales se relevaron: cuantas más haya,
                más probable es encontrar una muy barata y una muy cara.
              </p>
            </div>
          </section>

          <section id="glosario" className="border-linea scroll-mt-24 border-t py-9">
            <h2 className="font-editorial text-tinta text-[1.5rem] leading-snug font-semibold">
              Glosario
            </h2>
            <dl className="divide-linea border-linea mt-6 divide-y border-t">
              {glossary.map((term) => (
                <div key={term.id} className="grid gap-2 py-5 md:grid-cols-[12rem_1fr] md:gap-8">
                  <dt className="text-tinta font-medium">{term.term}</dt>
                  <dd className="text-tinta-media max-w-[42rem] leading-relaxed text-pretty">
                    {term.long}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </Container>

      <Section
        eyebrow="Seguir"
        title="La metodología no sirve de nada si no se puede revisar"
        lead="Publicamos el dataset agregado, el diccionario de variables y la cobertura de cada período para que cualquiera pueda rehacer las cuentas."
        width="normal"
      >
        <div className="flex flex-wrap items-center gap-3">
          <Button asChild size="lg">
            <Link href="/datos">
              Ver los datos y descargarlos
              <ArrowRight aria-hidden className="size-4" strokeWidth={2} />
            </Link>
          </Button>
          <Button asChild variant="secondary" size="lg">
            <Link href="/explorar">Explorar el índice</Link>
          </Button>
          {datasetMetadata.isDemoData ? <DemoBadge className="ml-auto" /> : null}
        </div>
      </Section>
    </>
  );
}
