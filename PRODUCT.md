# PRODUCT.md — Radar de Precios

Contexto durable del producto. Lo que sigue siendo cierto aunque cambie el diseño.

---

## Qué es

Un sitio público que permite a cualquier persona entender cuánto varían los precios de
supermercado entre comercios, según la categoría de productos y la jurisdicción, mes a mes.

Lo publica el **Centro de Estudios Cuantitativos en Negocios** de la **Universidad de San
Andrés**, a partir de datos públicos de **SEPA** (Sistema Electrónico de Publicidad de Precios
Argentinos).

## El mecanismo único

Convierte millones de precios publicados por obligación normativa en una respuesta accionable
a una pregunta cotidiana: **¿dónde vale la pena comparar antes de comprar?**

Lo que ningún competidor puede copiar es la combinación de cobertura nacional, serie histórica
y honestidad metodológica: el producto dice con la misma claridad lo que mide y lo que no
mide.

## La audiencia y su escena real

Dos públicos con necesidades distintas, atendidos en la misma superficie con dos niveles de
profundidad:

**Vista ciudadana.** Alguien que llega desde una nota periodística o desde un enlace
compartido, con un teléfono, cinco minutos y ninguna formación estadística. Necesita salir
sabiendo tres cosas: qué categoría conviene comparar, cómo está su provincia y que el número
que vio no es lo que va a ahorrar.

**Vista analítica.** Periodistas de datos, investigadores, equipos de política pública y
estudiantes. Necesitan la serie completa, los filtros, la metodología, la cobertura y el
dataset descargable. Vienen a verificar antes que a explorar.

## El riesgo principal

**Que alguien lea «3,8%» y entienda «puedo ahorrar 3,8%».**

No es una posibilidad remota: es la lectura por defecto de cualquier persona razonable que ve
un porcentaje en un sitio sobre precios de supermercado. Si el producto no cierra activamente
esa distancia, produce desinformación con datos correctos.

Todo lo demás del diseño está subordinado a esto.

## Qué mide y qué no

| | |
|---|---|
| **Mide** | Dispersión de precios: cuánto se apartan entre sí los precios de un mismo producto en distintos comercios, en un mes y una jurisdicción. |
| **No mide** | Ahorro potencial. Depende de qué compra cada persona, a qué comercios llega y cuánto le cuesta moverse. |
| **No mide** | Inflación. Que la dispersión suba no significa que los precios suban. |
| **No mide** | Intensidad de la competencia. Más dispersión suele aparecer donde conviven formatos comerciales distintos, no donde hay más competencia. |
| **No mide** | Nivel de precios. Dos jurisdicciones con precios muy distintos pueden tener el mismo índice. |

## Compromisos innegociables

1. **Ninguna cifra se publica sola.** Siempre va acompañada de qué significa.
2. **Ninguna cifra se publica sin respaldo.** Si una celda no llega al mínimo de
   observaciones, no se publica un número: se dice que no alcanza.
3. **La cobertura se muestra junto al dato**, no escondida en la metodología.
4. **Los umbrales interpretativos se calculan**, no se eligen a mano.
5. **No se inventa nada institucional**: ni fórmulas, ni licencias, ni logotipos, ni contactos.
   Lo que falta se marca como pendiente en la interfaz.
6. **El color nunca es el único portador de significado.**

## Escala y unidad de análisis

- **Unidad publicada:** período × jurisdicción × categoría.
- **Cobertura:** las 24 jurisdicciones, 7 categorías, serie mensual.
- **Frecuencia:** mensual, dentro de los primeros veinte días del mes siguiente.
- **Regionalización:** Centro, NOA, NEA, Cuyo y Patagonia. No coincide con las regiones del
  IPC del INDEC, que separan el GBA del resto de la Pampeana; acá se agrupa por jurisdicción
  completa porque la unidad de análisis es la jurisdicción.

## Estado actual

**Funciona con datos reales de SEPA o con datos simulados**, según `RADAR_FUENTE` (ver
docs/FUENTE-SEPA.md). El pipeline de ingesta diaria está implementado en `scripts/sepa/`; la
canasta de productos y la fórmula de agregación son **provisorias hasta que el Centro
publique la metodología oficial**, y la interfaz lo dice. Todos los avisos de «datos de
demostración» son condicionales al origen de los datos, no texto fijo.

## Decisiones pendientes del Centro

| Pendiente | Dónde impacta |
|---|---|
| Fórmula oficial del índice | `/metodologia`, bloque marcado como pendiente |
| Licencia de republicación | Pie de página y `/datos`, en ámbar |
| Correo de contacto | Pie de página, en ámbar |
| Logotipo institucional | Header y pie |
| Conexión con SEPA | Todo el sitio; da de baja los avisos de demostración |
| Informe mensual en PDF | `/datos`, botón deshabilitado con explicación |
| Filtro por marca | Requiere definir qué productos son comparables entre cadenas |

## Marca

- **Nombre:** Radar de Precios
- **Bajada:** «Descubrí dónde y cuándo vale la pena comparar.»
- **Idioma:** español rioplatense profesional. Voseo en los llamados a la acción («Compará»,
  «Explorá», «Elegí»), registro formal en el resto.
- **Tono:** confiable, académico pero no frío, claro, cercano. Argentino sin escarapelas.
