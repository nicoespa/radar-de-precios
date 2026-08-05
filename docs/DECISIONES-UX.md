# Decisiones de UX

Qué se decidió, por qué, y qué se descartó. Escrito para que dentro de seis meses se pueda
discutir una decisión sabiendo contra qué se la tomó.

---

## El problema de fondo

Este índice mide **dispersión de precios**. Casi todo el mundo que lo lea por primera vez va a
entender otra cosa: que le está diciendo cuánto puede ahorrar. La distancia entre esas dos
lecturas es el riesgo principal del producto, y buena parte del diseño existe para cerrarla.

Tres conceptos que la interfaz mantiene separados en todo momento:

| Concepto | Qué es | Cómo se nombra acá |
|---|---|---|
| **Dispersión** | Cuánto se apartan los precios entre sí | «dispersión de precios», «diferencias entre comercios» |
| **Diferencia de precios** | La brecha concreta entre dos comercios | Se muestra sólo en el ejemplo numérico de metodología |
| **Ahorro potencial** | Lo que una persona podría ahorrar | **No se afirma nunca**, porque no se calculó |

---

## Decisiones de contenido

### 1. Ninguna cifra aparece sola

Cada número lleva pegada la oración que dice qué significa. «3,8%» arriba, «Es el valor más
alto entre las 7 categorías analizadas» abajo. Es la regla más repetida del producto y la que
más código genera: `Highlight` tiene `value` **e** `interpretation` como campos obligatorios
del tipo, no como una convención que alguien puede olvidar.

**Descartado:** una fila de KPIs grandes con la etiqueta abajo. Es el patrón de tablero y
comunica magnitud sin comunicar significado.

### 2. Los niveles salen de percentiles, no de umbrales

«Mayor oportunidad de comparación» no significa «arriba de 3,5%». Significa que ese valor está
en el tercio superior de la distribución histórica del propio indicador.

La sutileza está en **qué distribución**:

- **Ranking de categorías:** todas las categorías de todos los períodos. Si cada categoría se
  comparara contra su propio pasado, una categoría con precios muy parecidos entre comercios
  quedaría marcada como oportunidad sólo por venir subiendo.
- **Mapa:** las 24 jurisdicciones a lo largo de los últimos doce meses. La ventana móvil es
  deliberada: con toda la serie, una dispersión que sube en todo el país dejaría a casi
  cualquier jurisdicción etiquetada como «mayor oportunidad» por el solo hecho de ser reciente,
  y la etiqueta dejaría de distinguir nada.

Y una tercera decisión que apareció mirando la pantalla: **se clasifica el valor publicado**,
redondeado a un decimal. Con la precisión interna, dos jurisdicciones que mostraban `2,6%`
terminaban con etiquetas distintas. Técnicamente correcto, y desde afuera indistinguible de un
error.

### 3. Vocabulario cerrado

**Se usa:** mayor dispersión de precios · mayor oportunidad de comparación · por encima del
promedio nacional · precios más similares entre comercios · puntos porcentuales.

**No se usa:** ahorrá X% · supermercado ganador · más barato · competencia alta · los precios
están explotados.

`tests/insight.test.ts` verifica que las oraciones generadas no contengan el vocabulario
descartado. Es una regla de escritura que se rompe sola con el tiempo si no la sostiene un
test.

### 4. La palabra «competencia» está en el nombre del índice y en ningún lado más

Más dispersión aparece donde conviven formatos comerciales distintos —un mayorista, un discount
y un supermercado premium en la misma ciudad—, y eso **no** es lo mismo que más competencia.
Una plaza con un solo actor puede tener dispersión bajísima. La metodología lo dice
explícitamente en «Qué no mide».

---

## Decisiones de interfaz

### 5. La portada no son tres tarjetas iguales

«Lo más importante de julio» tiene un hallazgo principal que se lleva el ancho, la cifra
grande y el aire; los otros dos van en columna separados por un filete. Tres cajas idénticas
le dicen al lector que las tres cosas importan lo mismo, y no es cierto: hay un hallazgo
principal.

**Descartado:** el grid de tres tarjetas con sombra. Es el default de cualquier plantilla y
aplana la jerarquía editorial.

### 6. Filetes, no tarjetas

El único recurso de separación del sitio es una línea de un píxel. Sin sombras, sin bordes
redondeados salvo en el cajón de filtros de teléfono, sin fondos de tarjeta. La jerarquía sale
del espacio y de la escala tipográfica.

Es lo que separa un informe económico bien diseñado de un panel de administración.

### 7. La escala de color del ranking es la misma que la del mapa

Una categoría intensa en el ranking y una jurisdicción intensa en el mapa significan lo mismo.
Dos escalas distintas para el mismo indicador obligan a reaprender la lectura en cada sección.

### 8. Las barras del ranking arrancan en cero

Con valores entre 2,5% y 3,8%, recortar el eje haría que Panificados se viera cinco veces más
disperso que Frutas y verduras. La diferencia real es de 1,3 puntos porcentuales.

### 9. El gráfico de líneas imprime los valores

Cada serie termina con su valor impreso al costado del trazo, y los puntos que importan
—máximo, mínimo, mayor salto mensual— quedan anotados sobre el gráfico y listados debajo en
texto.

Un tooltip es el único camino al dato para quien usa mouse en una pantalla grande. Nadie más
lo alcanza.

Detalle que apareció en la revisión: si el máximo cae en el último punto, la anotación no se
dibuja. La etiqueta del final de la línea ya lo dice, y dos rótulos en el mismo lugar se pisan.

### 10. Tres jurisdicciones en el comparador, no más

Es la cantidad de series que se pueden distinguir en un gráfico chico sin una leyenda que
obligue a ir y volver. Cada una tiene color **y** tipo de trazo propios.

El comparador de la portada arranca con tres ya elegidas —una metropolitana, una del interior
y una patagónica— en lugar de un estado vacío. Un comparador vacío le pasa al lector el trabajo
de adivinar qué vale la pena comparar.

---

## Decisiones del mapa

### 11. Proyección de igual área

Cónica de Albers, paralelos −30 y −50. En un coroplético el área es información: una
proyección que agranda la Patagonia le da un peso visual que sus datos no tienen. Mercator, el
default de las librerías de mapas, estira Tierra del Fuego casi al triple.

### 12. SVG, no canvas

Cada jurisdicción es un `<path>` con `tabIndex`, `role="button"` y `aria-label`. Tab recorre
las 24, Enter selecciona. En un canvas eso hay que reimplementarlo entero, y casi nunca se
reimplementa.

### 13. CABA sale del mapa

Es la jurisdicción con mayor dispersión del país y mide dos píxeles. Se dibuja además como un
recuadro con guía, del tamaño táctil mínimo. Sin eso, el dato más alto del mapa es el único
que no se puede tocar.

### 14. La escala se recalcula con los datos

Los cortes salen del rango observado, no de un rango fijo. Si un mes las jurisdicciones se
parecen más entre sí, la escala se ajusta y el mapa sigue mostrando estructura en lugar de
teñirse de un solo tono.

La contrapartida: **dos mapas con escalas distintas no se comparan directamente**. Por eso la
leyenda publica siempre los cortes vigentes.

### 15. Sin verde/rojo

El par comunica «bueno/malo» y este índice no mide nada bueno ni malo. Se usa una rampa
secuencial marfil → ámbar → siena, monótona en luminancia, que sobrevive a la impresión en
blanco y negro y a los tres tipos de daltonismo más frecuentes. Para diferencias contra una
referencia, una divergente turquesa ↔ ámbar, que es el par que mejor se sostiene con visión
del color atípica.

Las áreas sin dato usan **trama diagonal**, no un color más: el patrón comunica «acá no hay
información» de una forma que ningún tono puede.

### 16. En teléfono no hay hover

La selección es táctil y el detalle aparece en un panel debajo. Es el mismo componente que en
escritorio: una sola fuente de verdad para lo que se dice de una jurisdicción.

---

## Decisiones de arquitectura con consecuencia en UX

### 17. Los filtros viven en la URL

Todo el estado del explorador está en la query string, con nombres en español porque la URL
también es interfaz: `/explorar?periodo=2026-07&categoria=panificados&provincia=cordoba` se
entiende leyéndola.

Eso da tres cosas: cualquier vista se comparte copiando y pegando, el botón «atrás» deshace un
filtro, y la página se renderiza en el servidor sin esperar a que corra JavaScript.

**El costo:** cada cambio de filtro es una navegación. Se paga con `useTransition`, que
mantiene visible el resultado anterior y atenúa la barra de filtros mientras llega el nuevo, en
lugar de vaciar la pantalla.

**Dónde se decidió no pagarlo:** en la portada, el mapa y el ranking reciben los datos de los
cuatro indicadores y las tres ventanas ya calculados. Ahí la lectura es exploratoria y media
segundo de espera por clic la mata.

### 18. Los `<select>` son nativos

En un teléfono el selector del sistema es más rápido y más accesible que cualquier lista
personalizada. No hay ningún requisito acá que justifique reemplazarlo.

### 19. Las explicaciones son popover, no tooltip

Un tooltip por hover no se abre con teclado ni con toque, y esta explicación es justamente la
que necesita quien no conoce el término. Se abre con clic o Enter, se cierra con Escape y el
contenido queda dentro del orden de foco.

Y cada enlace nombra su término —«Qué es la dispersión», «Qué son los puntos porcentuales»— en
lugar de repetir «¿Qué significa?». Dos enlaces seguidos con el mismo texto y destinos
distintos son indistinguibles para quien navega saltando de enlace en enlace.

### 20. La tabla equivalente no es un extra

Cada gráfico tiene su tabla, plegada en un `<details>` que forma parte del árbol de
accesibilidad. Todo lo que una visualización comunica por posición o color se puede leer ahí en
texto.

### 21. Metodología en dos niveles, en la misma página

«Explicado fácil» siempre visible, «detalle técnico» desplegable debajo. **No en pestañas:** con
pestañas la mitad del contenido se vuelve invisible para el buscador y para quien imprime, y
obliga a elegir un nivel antes de saber cuál necesita.

### 22. La personalización vive en el dispositivo, no en una cuenta

El módulo «¿Y en tu provincia?» de la portada recuerda la jurisdicción elegida en
`localStorage` (`src/lib/preferences.ts`) y en la próxima visita ya viene armado. **No hay
cuentas ni cookies de seguimiento:** un sitio que publica datos públicos no necesita saber
quién lo lee, y pedir un registro para responder «¿cómo está mi provincia?» sería ponerle un
molinete a un dato abierto. Si el almacenamiento está bloqueado, la elección vive en memoria
durante la visita y el módulo funciona igual.

La misma elección alimenta el comparador de la portada: el ejemplo genérico (CABA, Córdoba,
Neuquén) se vuelve el ejemplo propio, hasta que la persona toca el comparador y pasa a mandar
lo que eligió ahí.

### 23. El explorador abre con preguntas, no sólo con filtros

Seis selectores comunican potencia, pero no dicen para qué sirve la herramienta. La fila de
«preguntas rápidas» («¿Qué categoría conviene comparar?», «¿La dispersión sube o baja?»)
traduce las combinaciones útiles de filtros al idioma de quien llega por primera vez: cada
chip resuelve vista, ventana, categoría e indicador de una vez, y **conserva el recorte
geográfico y el período ya elegidos**, porque la misma pregunta vale para todo el país o para
una provincia. Como el estado vive en la URL, un chip no agrega estado nuevo: es un atajo
hacia uno que ya existía.

### 24. Compartir es WhatsApp, no un ícono de red social

El botón «Enviar por WhatsApp» arma el mensaje con la oración generada —la conclusión, no un
enlace pelado— y lo deja listo en la aplicación de la persona, que lo revisa y decide a quién
mandarlo. Para esta audiencia WhatsApp es el canal real de circulación; una hilera de íconos
de redes sería decoración.

---

## Tipografía

**Alegreya** (Huerta Tipográfica) para titulares y cifras destacadas. **Archivo** (Omnibus-Type,
Buenos Aires) para interfaz, cuerpo y todos los números.

Las dos fueron diseñadas en la Argentina. Es la respuesta al pedido de que el sitio se sienta
«argentino sin caer en clichés»: la argentinidad está en la tipografía y en los datos, no en la
escarapela ni en el sol de la bandera. Además, Archivo trae cifras tabulares y cero barrado,
que es exactamente lo que necesita una tabla de datos, y Alegreya trae versalitas reales, que
resuelven los rótulos de sección sin mayúsculas forzadas.

---

## Lo que quedó pendiente y por qué

- **La fórmula oficial.** `/metodologia` muestra un bloque marcado como pendiente en lugar de
  una fórmula inventada. Una fórmula plausible que después haya que desmentir es peor que un
  hueco declarado.
- **El filtro por marca.** El brief lo condicionaba a «si los datos futuros lo permiten».
  Comparar precios entre marcas propias de distintas cadenas no tiene sentido —por definición
  no existen en la góndola de la competencia—, así que el filtro necesita que la fuente real
  defina primero qué se puede comparar con qué.
- **El informe en PDF.** El botón está, deshabilitado, con la explicación de por qué. Un botón
  que no hace nada es peor que un botón ausente; un botón que dice por qué todavía no está es
  información.
- **La cita sugerida.** Mientras los datos sean simulados, `/datos` dice explícitamente que no
  corresponde citar el sitio.
