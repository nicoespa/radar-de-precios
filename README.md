# Radar de Precios

**Descubrí dónde y cuándo vale la pena comparar.**

Experiencia web pública para explorar el Índice de Competencia de Precios de supermercados
de la Argentina, del **Centro de Estudios Cuantitativos en Negocios** (Universidad de San
Andrés).

> [!IMPORTANT]
> El sitio tiene **dos fuentes de datos**, elegibles con `RADAR_FUENTE` en `.env.local`:
>
> - `RADAR_FUENTE=sepa` — **datos reales** del dataset abierto de SEPA, procesados por
>   `npm run sepa` con una canasta y una fórmula **provisorias** (la metodología oficial la
>   define el Centro). Ver [docs/FUENTE-SEPA.md](docs/FUENTE-SEPA.md).
> - Sin la variable — **datos simulados** de demostración, con sus avisos en toda la interfaz.
>
> Los avisos de demostración son condicionales al origen: con datos reales se apagan solos.

## Fuente y atribución

**El trabajo de datos no es de este proyecto.** El relevamiento de precios es del Estado
argentino: los comercios informan diariamente sus precios por obligación normativa (SEPA,
Res. 12/2016 y 678/2020) y la Secretaría de Comercio los publica como datos abiertos en el
dataset [**Precios Claros - Base SEPA**](https://datos.produccion.gob.ar/dataset/sepa-precios)
(licencia Creative Commons Atribución 4.0). Este repositorio es solamente la capa de análisis
y visualización que el Centro construye encima de esa fuente.

La investigación completa de la fuente —qué publica, con qué frecuencia, la estructura interna
de los archivos y el plan para ingerirla de forma automática— está en
[docs/FUENTE-SEPA.md](docs/FUENTE-SEPA.md).

---

## Qué es

Un producto editorial de datos, no un tablero. Responde cinco preguntas en menos de diez
segundos: cuál fue el hallazgo del mes, qué significa el indicador, dónde explorar tu región,
qué información estás viendo y cuándo se actualizó.

La interpretación central, y la que el producto cuida en cada pantalla:

- Un valor **alto** indica que los precios presentan mayores diferencias entre comercios y que
  puede valer la pena comparar antes de comprar.
- Un valor **bajo** indica que los precios son más similares entre comercios.
- **El índice mide dispersión de precios. No representa el porcentaje que una persona puede
  ahorrar.**

## Puesta en marcha

```bash
npm install
npm run dev          # http://localhost:3000
```

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción |
| `npm start` | Sirve el build |
| `npm test` | Corre la suite (127 tests) |
| `npm run sepa` | Baja los volcados diarios de SEPA, los procesa y consolida (docs/FUENTE-SEPA.md) |
| `npm run test:watch` | Tests en modo watch |
| `npm run typecheck` | TypeScript sin emitir |
| `npm run lint` | ESLint |
| `npm run build:geo` | Regenera la geometría del mapa desde `data/source/` |

**Requisitos:** Node 20 o superior. La primera build necesita acceso a internet una vez, para
que `next/font` descargue y auto-hospede las tipografías; después queda todo local.

Ningún servicio pago, ninguna clave privada, ninguna petición externa en tiempo de ejecución.

## Stack

| | |
|---|---|
| Framework | Next.js 16 (App Router) + React 19 |
| Lenguaje | TypeScript en modo estricto |
| Estilos | Tailwind CSS 4 con tokens en `@theme` |
| Primitivas accesibles | Radix UI (diálogo, popover, grupo de conmutación) |
| Mapa | `d3-geo` + TopoJSON renderizado como SVG |
| Gráficos | Recharts |
| Íconos | Lucide |
| Tests | Vitest + Testing Library |

### Por qué SVG y no MapLibre

El brief admitía «MapLibre GL o una solución equivalente basada en datos abiertos». Se eligió
`d3-geo` sobre SVG por tres razones concretas:

1. **Accesibilidad.** Cada jurisdicción es un `<path>` que recibe foco con Tab, se activa con
   Enter y anuncia su valor. En un canvas eso hay que reimplementarlo entero, y casi nunca se
   reimplementa.
2. **Peso.** 46 KB de geometría contra unos 800 KB de librería más la geometría.
3. **Proyección.** Se usa cónica de igual área (Albers, paralelos −30 y −50). En un mapa
   coroplético el área es información: Mercator, que es el default de las librerías de mapas,
   estira Tierra del Fuego casi al triple y le da un peso visual que sus datos no tienen.

## Arquitectura

```
src/
├── app/                      Rutas (App Router)
│   ├── page.tsx              Portada
│   ├── explorar/             Explorador con filtros en la URL
│   ├── metodologia/          Explicado fácil + detalle técnico
│   ├── datos/                Cobertura, diccionario y descargas
│   ├── informes/             Archivo mensual + [slug]
│   ├── api/descargas/        CSV y JSON generados desde el repositorio
│   └── opengraph-image.tsx   Tarjeta social del último informe
│
├── components/
│   ├── layout/               SiteHeader, SiteFooter
│   ├── ui/                   Primitivas: botón, chips, glosario, tabla, estados
│   ├── viz/                  Mapa, leyenda, panel, ranking, serie, comparador
│   ├── home/                 Secciones de la portada
│   ├── explore/              FilterBar, ViewSwitcher, Explorer
│   ├── reports/              ReportCard
│   └── methodology/          MethodologyCallout, TwoLevelExplainer
│
├── data/                     ⚠️ Datos simulados. Nadie importa esto salvo el repositorio.
│   ├── types.ts              Tipos del dominio
│   ├── categories.ts         7 categorías + 4 indicadores
│   ├── provinces.ts          24 jurisdicciones con códigos INDEC e ISO
│   ├── regions.ts            5 regiones
│   ├── series.ts             Generador determinístico de 4.032 registros
│   ├── reports.ts            8 informes mensuales
│   ├── glossary.ts           6 términos explicados
│   └── metadata.ts           Fuente, licencia, diccionario de variables
│
└── lib/
    ├── repository/           ★ La frontera con los datos
    │   ├── types.ts          interface PriceDataRepository
    │   ├── mock.ts           Agregación completa + datos simulados por defecto
    │   ├── sepa.ts           Datos reales de SEPA (lee data/procesado/mensual.json)
    │   ├── labels.ts         Etiquetas compartidas con componentes de cliente
    │   └── index.ts          getPriceDataRepository() ← elige la fuente por RADAR_FUENTE
    ├── format.ts             Formateo es-AR: coma decimal, pp, meses
    ├── stats.ts              Percentiles y niveles interpretativos
    ├── filters.ts            Estado del explorador ↔ query string
    ├── preferences.ts        Jurisdicción elegida, guardada sólo en el dispositivo
    ├── insight.ts            Oraciones generadas a partir de los datos
    ├── viz/scales.ts         Escalas de color accesibles
    └── utils.ts              cn()
```

### La regla que sostiene todo

**Ningún componente importa `src/data/` directamente.** Todo pasa por
`getPriceDataRepository()`. Es lo que hace que conectar la fuente real sea un cambio de una
línea en `src/lib/repository/index.ts` en lugar de una refactorización. Ver
[docs/CONECTAR-DATOS.md](docs/CONECTAR-DATOS.md).

Los componentes reciben DTOs listos para dibujar: no saben de percentiles, ni de ponderación
por población, ni de celdas sin observaciones suficientes.

## Los datos simulados

`src/data/series.ts` genera 24 períodos × 24 jurisdicciones × 7 categorías = **4.032 registros**
de forma determinística a partir de una semilla. Siempre da lo mismo, los tests son
reproducibles y no hay que versionar un CSV.

El generador reproduce tres propiedades que el dato real también tiene:

1. **El promedio nacional es la media ponderada de las jurisdicciones**, no un número
   independiente. Cambiar una provincia mueve el nacional.
2. **La cobertura es muy desigual.** Hay celdas con miles de observaciones y celdas que no
   llegan al mínimo para publicar un valor. Dos combinaciones quedan deliberadamente por
   debajo del umbral, para que la interfaz tenga que resolver de verdad el estado «no hay
   datos suficientes».
3. **La dispersión es mayor donde conviven más formatos comerciales.** Con una afinidad
   estructural por provincia y categoría, de modo que la categoría más dispersa no es la misma
   en todo el país.

### Geometría del mapa

`public/geo/provincias-ar.topo.json` (46 KB) se genera con `npm run build:geo` a partir de dos
fuentes abiertas commiteadas en `data/source/`:

- **Natural Earth 10m Admin 1**, dominio público, filtrado a `adm0_a3 === "ARG"`.
- **Servicio de normalización geográfica de datos.gob.ar (IGN)**, para los identificadores
  oficiales INDEC y los nombres normalizados.

La simplificación preserva topología: las fronteras compartidas siguen coincidiendo
exactamente después de simplificar.

## Accesibilidad

Objetivo: **WCAG 2.2 AA**. Lo que se implementó:

- Navegación completa con teclado, incluido el mapa: Tab recorre las jurisdicciones, Enter
  selecciona.
- Anillo de foco visible siempre, con una variante reforzada para los rellenos oscuros del
  mapa.
- Contraste verificado sobre los dos fondos del sistema, sobre los rellenos de las rampas de
  datos y entre escalones contiguos. `tests/scales.test.ts` lo verifica automáticamente.
- **Tabla equivalente para cada gráfico**, plegada en un `<details>` que forma parte del árbol
  de accesibilidad.
- El color nunca es el único portador de significado: los niveles suman texto y forma, las
  series del gráfico suman tipo de trazo, las áreas sin dato usan trama diagonal.
- Sin verde/rojo: no se usa un código «bueno/malo» para un índice que no mide nada bueno ni
  malo.
- `prefers-reduced-motion` desactiva animaciones y scroll suave.
- Nada importante depende del hover: los valores están impresos, y en el mapa la selección es
  táctil con panel debajo.
- Formato local: `3,8%`, nunca `3.8%`; «1,3 puntos porcentuales» al comparar porcentajes.

## Estados implementados

Carga inicial · error de datos · falta de cobertura · jurisdicción sin información suficiente ·
filtros sin resultados · actualización pendiente · datos demostrativos.

Ninguno se resuelve con un ícono y la palabra «Error»: cada mensaje dice qué pasó, por qué y
qué puede hacer la persona.

## URLs compartibles

El estado del explorador vive en la query string, con nombres en español porque la URL también
es interfaz:

```
/explorar?periodo=2026-07&categoria=panificados&provincia=cordoba
/explorar?vista=evolucion&ventana=6m&region=centro
/explorar?comparar=caba,cordoba,neuquen
```

Los valores por defecto se omiten, así una vista sin filtros queda en `/explorar` a secas. Los
valores inválidos se descartan en lugar de romper la página.

## Documentación

- [docs/FUENTE-SEPA.md](docs/FUENTE-SEPA.md) — la fuente real: qué publica el dataset de SEPA,
  su estructura, y el plan de ingesta automática.
- [docs/CONECTAR-DATOS.md](docs/CONECTAR-DATOS.md) — cómo reemplazar los mocks por API, CSV o
  base de datos.
- [docs/DECISIONES-UX.md](docs/DECISIONES-UX.md) — qué se decidió, por qué, y qué se descartó.
- [DESIGN.md](DESIGN.md) — sistema visual: paleta, tipografía, ritmo, componentes.
- [PRODUCT.md](PRODUCT.md) — contexto de producto y decisiones pendientes.

## Pendientes del Centro

Están marcados como tales en la interfaz, no ocultos:

- [ ] **Fórmula oficial del índice.** `/metodologia` muestra un bloque marcado como pendiente
      en lugar de una fórmula inventada.
- [ ] **Licencia de republicación** del derivado.
- [ ] **Correo de contacto.**
- [ ] **Logotipo institucional** del Centro y de la Universidad.
- [ ] **Conexión con SEPA**, que deja sin efecto todos los avisos de «datos de demostración».
- [ ] **Informe en PDF**: el botón está pero deshabilitado con su explicación.

## Licencia

Código: pendiente de definir por el Centro.
Fuente de datos: SEPA, información pública.
Geometría: Natural Earth, dominio público.
Tipografías: Alegreya (Huerta Tipográfica) y Archivo (Omnibus-Type), ambas SIL Open Font
License.
