# La fuente real: el dataset «Precios Claros - Base SEPA»

Investigación de la fuente oficial y plan concreto para conectarla. Complementa a
[CONECTAR-DATOS.md](CONECTAR-DATOS.md), que documenta la frontera de código
(`PriceDataRepository`); este documento describe **de dónde salen los datos de verdad y cómo
automatizar su ingesta**.

> Verificado el 5 de agosto de 2026 contra el portal de datos abiertos y contra el documento
> técnico oficial (Anexo II, IF-2020-84644898-APN-SSADYC#MDP, de la Resolución 678/2020).

---

## Atribución

**Los datos no son de este proyecto.** Todo el trabajo de relevamiento es del Estado argentino:
los comercios minoristas de consumo masivo están obligados por la normativa SEPA (Res. 12/2016
y 678/2020 de la Secretaría de Comercio) a informar diariamente sus precios, y la Secretaría
los publica como datos abiertos.

| | |
|---|---|
| **Dataset** | Precios Claros - Base SEPA |
| **URL** | <https://datos.produccion.gob.ar/dataset/sepa-precios> |
| **Publica** | Secretaría de Comercio Interior — Subsecretaría de Defensa del Consumidor y Lealtad Comercial |
| **Licencia** | Creative Commons Atribución 4.0 (CC BY 4.0) |
| **Frecuencia** | Diaria (`R/P1D`) |
| **Volumen** | ≈ 12 millones de registros de precio por día; más de 70.000 productos; ZIP diario de ~230–335 MB |

La licencia CC BY 4.0 permite usar y republicar derivados **siempre citando la fuente**. Este
sitio ya la cita en el pie de página y en `/datos`; cualquier derivado que se publique tiene
que mantener esa atribución. (La licencia del *derivado* —el índice del Centro— sigue pendiente
de definición y así está marcada en la interfaz.)

---

## Qué publica exactamente el portal

### Una ventana rodante de siete días — el detalle más importante

El dataset expone **siete recursos ZIP, uno por día de la semana** (`sepa_lunes.zip` …
`sepa_domingo.zip`), que se **pisan cada semana**: el martes próximo reemplaza al martes
pasado. En el portal nunca hay más de siete días de historia.

**Consecuencia directa:** para construir una serie histórica —que es lo que este producto
grafica— hay que **descargar y archivar todos los días**. Un día que no se bajó a tiempo se
pierde para siempre. El pipeline de ingesta no es una descarga puntual: es un proceso
recurrente con almacenamiento propio.

### Los recursos y cómo resolverlos por API

El portal es un CKAN estándar. El paquete se consulta por API, lo que permite automatizar la
descarga sin depender de URLs fijas:

```
GET https://datos.produccion.gob.ar/api/3/action/package_show?id=sepa-precios
```

La respuesta lista los 9 recursos con su `url`, `size` y `last_modified`. Hoy:

| Recurso | Formato | Tamaño aprox. |
|---|---|---|
| `sepa_lunes.zip` … `sepa_domingo.zip` (7) | ZIP | 230–335 MB c/u |
| Traductor de códigos provinciales (`maestro-provincias.xlsx`) | XLSX | 8 KB |
| Metadata (Anexo II de la Res. 678/2020) | PDF | 321 KB |

La rutina correcta es: pedir `package_show`, elegir el recurso cuyo `last_modified` sea el más
reciente (o el del día que falta en el archivo propio), y descargar esa `url`. No conviene
hardcodear las URLs de descarga: los ids de recurso son estables hoy, pero el `last_modified`
es lo que dice si el archivo ya se renovó.

### Estructura interna de cada ZIP diario

Cada ZIP diario contiene un paquete por comercio/bandera, y cada paquete trae los **tres
archivos** que define el Anexo II:

| Archivo | Contenido |
|---|---|
| `comercio.csv` | Datos del comercio y sus banderas: `id_comercio`, `id_bandera`, CUIT, razón social, nombre y URL de la bandera, fecha de última actualización, versión del esquema SEPA. |
| `sucursales.csv` | Todas las sucursales: `id_sucursal`, nombre, tipo (Hipermercado / Supermercado / Autoservicio / Tradicional / Web), dirección, latitud/longitud (WGS84), **`sucursales_provincia` en ISO 3166-2** (ej. `AR-B`), localidad, código postal, horarios. |
| `productos.csv` | Los precios: `id_comercio`, `id_bandera`, `id_sucursal`, `id_producto` (EAN/GTIN o código interno de 13 dígitos, con el flag `productos_ean` que dice cuál es), descripción, marca, presentación y unidad de medida, **`productos_precio_lista`**, precio y unidad de referencia, y hasta dos precios promocionales con sus leyendas. |

Detalles de formato que el parser tiene que respetar (todos vienen del Anexo II):

- **Separador barra vertical `|`**, no coma, aunque la extensión sea `.csv`.
- Codificación UTF-8, primera fila con nombres de campo, líneas terminadas en `\r\n`.
- Valores entre comillas dobles cuando contienen `|` o comillas (escapadas duplicándolas).
- **Después de la última fila de datos hay una línea en blanco y una línea final**
  `Última actualización: <fecha ISO 8601>` que no es un registro y hay que descartar.
- Precios con **punto decimal** (`111.66`).
- Los comercios envían su paquete hasta las **06:00** del día en que rigen los precios, con
  rectificaciones hasta las **10:00**. Es decir: el dato publicado es el precio vigente de ese
  día, consolidado a la mañana.

### Cruces necesarios con lo que el sitio ya tiene

- `sucursales_provincia` viene en ISO 3166-2 (`AR-X`), exactamente el campo `iso` que
  `src/data/provinces.ts` ya tiene para las 24 jurisdicciones. El XLSX «traductor de códigos
  provinciales» del dataset documenta el mismo mapeo.
- Las **categorías del índice no existen en SEPA**: `productos.csv` trae descripción y marca,
  no una categoría analítica. Asignar cada producto a una de las 7 categorías de la canasta
  (por EAN) es **trabajo metodológico del Centro**, igual que la fórmula del índice. Está
  marcado como pendiente en PRODUCT.md; el pipeline puede arrancar con una tabla de mapeo
  EAN → categoría mantenida a mano para la canasta acotada.

---

## ¿Se puede tener «tiempo real»?

**Tiempo real estricto, no.** No existe un stream ni una API de consulta en vivo: los
comercios informan una vez por día (hasta las 06:00) y el portal publica un volcado diario.
**La frescura máxima posible es diaria**, y eso ya es mucho más que la frecuencia mensual con
la que el producto publica su índice.

La arquitectura del sitio ya está preparada para esa cadencia sin cambios de diseño:

```
                    (cron diario, p. ej. 11:00 ART)
┌─────────────┐   package_show    ┌──────────────┐   agrega    ┌───────────────┐
│ CKAN portal │ ────────────────► │   Pipeline    │ ──────────► │ Almacén propio │
│ (7 ZIP)     │   descarga ZIP    │  descomprime  │  provincia  │ CSV / Postgres │
└─────────────┘                   │  parsea |     │  × categoría│ (histórico)    │
                                  │  filtra canasta│            └──────┬────────┘
                                  └──────────────┘                     │
                                                        PriceDataRepository (real)
                                                                       │
                                                              Next.js revalida
```

1. **Cron diario** (después de las 10:00, cuando cierran las rectificaciones; 11:00 ART es un
   margen sano): `package_show` → detectar el recurso renovado → descargar el ZIP del día.
2. **Archivar el crudo** (el ZIP entero) en almacenamiento propio: es la única protección
   contra la ventana rodante de 7 días.
3. **Procesar**: descomprimir, parsear los `productos.csv` + `sucursales.csv` con las reglas
   de formato de arriba, quedarse con los EAN de la canasta, cruzar sucursal → provincia por
   ISO 3166-2, y calcular la dispersión por provincia × categoría del día.
4. **Acumular** en el almacén histórico (el esquema `price_index` de
   [CONECTAR-DATOS.md](CONECTAR-DATOS.md) sirve tal cual, con `period` diario o mensual).
5. **Servir**: implementar `PriceDataRepository` contra ese almacén (camino 2 o 3 de
   CONECTAR-DATOS.md) y revalidar el sitio (`next: { revalidate }` o un webhook de
   `revalidateTag` al final del cron).

Con eso el sitio queda **actualizado todos los días con el dato del día**, que es lo más
«tiempo real» que la fuente permite. El índice mensual publicado seguiría siendo la agregación
de los días del mes, que es lo que define la metodología del Centro.

### Costos y cuidados

- **Volumen**: ~330 MB comprimidos por día (~2,3 GB por semana). El procesamiento conviene
  hacerlo en streaming (descomprimir y parsear sin cargar todo en memoria) y correrlo en un
  worker, nunca dentro del proceso de Next.js.
- **Calidad**: es un dato declarado por miles de sucursales; hay que esperar EAN mal formados,
  precios en cero o disparatados, sucursales sin coordenadas y paquetes que un día no llegan.
  El producto ya tiene la respuesta de diseño para eso (celdas `insufficient`, cobertura
  visible); el pipeline tiene que alimentarla, no esconderla.
- **Promociones**: `productos_precio_lista` es el precio sin descuentos; los campos
  `promo1/promo2` son opcionales. Qué precio entra en el índice es una definición
  metodológica del Centro que hay que documentar en `/metodologia`.
- **Continuidad**: si el cron falla un día y el recurso ya rotó, ese día queda como hueco.
  Conviene alertar el fallo el mismo día (el margen es de una semana menos un día).

## Estado en este repositorio: pipeline implementado

El pipeline descripto arriba **está construido** en `scripts/sepa/`:

```bash
npm run sepa                    # descarga lo que falte del portal, procesa y consolida
npm run sepa -- --solo-procesar # sólo procesa lo ya descargado
```

| Pieza | Archivo |
|---|---|
| Orquestador (CKAN → descarga → proceso → consolidación) | `scripts/sepa/actualizar.mjs` |
| Procesador de un día (streaming, ~40 s por volcado) | `scripts/sepa/procesar-dia.mjs` |
| Consolidación mensual | `scripts/sepa/agregar-mensual.mjs` |
| Parser del formato (pipe, comillas, línea de cierre) | `scripts/sepa/lib/parseo.mjs` |
| Canasta provisoria por palabras clave | `scripts/sepa/lib/canasta.mjs` |
| Estadística (CV entre banderas, atípicos, confianza) | `scripts/sepa/lib/estadistica.mjs` |
| Tests del pipeline | `tests/sepa.test.ts` |

Los volcados crudos quedan en `data/sepa-crudo/` (ignorado por git; ~330 MB por día), los
agregados diarios en `data/procesado/dias/` y el consolidado que lee el sitio en
`data/procesado/mensual.json`.

El sitio elige la fuente con `RADAR_FUENTE` (en `.env.local`): `sepa` usa los datos reales;
sin la variable, los simulados de demostración. El switch vive en
`src/lib/repository/index.ts`, y la implementación real (`SepaPriceDataRepository`) hereda
toda la agregación de pantallas de la clase base: sólo cambia el origen de los registros y los
informes, que se generan automáticamente por período.

**Provisorio y marcado como tal:** la canasta (qué productos entran en cada categoría) y el
estimador (CV del precio medio por bandera, promediado por producto) son definiciones de esta
implementación, no del Centro. La fórmula oficial sigue pendiente y `/metodologia` lo sigue
diciendo; `/datos` aclara que la metodología de agregación es provisoria. Sólo se comparan
productos con código EAN estándar —los códigos internos de cada comercio no son comparables—,
lo que deja a frutas, verduras y carnes al peso con cobertura baja: el sitio lo muestra como
«observaciones insuficientes», que es exactamente el comportamiento diseñado.

**Para mantener la serie viva** hay que correr `npm run sepa` a diario (cron, launchd o una
GitHub Action), porque el portal pisa cada archivo a la semana. Si un día no se corre dentro
de los 6 días siguientes, ese día queda como hueco permanente.
