# Conectar los datos reales

Guía para reemplazar los datos simulados por la fuente real del Centro.

> La fuente primaria es el dataset abierto **Precios Claros - Base SEPA**. Qué publica, con
> qué frecuencia, cómo son los archivos por dentro y cómo automatizar la descarga está
> investigado en [FUENTE-SEPA.md](FUENTE-SEPA.md). Este documento cubre el otro extremo: la
> frontera de código donde esos datos entran a la aplicación.

---

## El punto de entrada

La aplicación entera accede a los datos por una sola función:

```ts
// src/lib/repository/index.ts
export function getPriceDataRepository(): PriceDataRepository {
  if (!instance) instance = new MockPriceDataRepository();
  return instance;
}
```

**Ese es el único lugar que hay que tocar.** Ningún componente, ninguna página y ningún
`generateMetadata` importa `src/data/` directamente. Si al implementar la fuente real
necesitás cambiar algo fuera de `src/lib/repository/`, es señal de que se filtró un acoplamiento
y conviene corregirlo antes de seguir.

Comprobación rápida de que la frontera sigue intacta:

```bash
grep -rn "from \"@/data/" src/components src/app | grep -v "@/data/types"
```

Sólo deberían aparecer importaciones de tipos y de constantes de presentación
(`SITE`, `CATEGORIES` para el catálogo de filtros). Nunca del generador de series.

## El contrato

```ts
interface PriceDataRepository {
  getCatalog(): Promise<FilterCatalog>;
  getLatestSummary(): Promise<LatestSummary>;
  getProvinceData(filters: PriceFilters): Promise<ProvinceRecord[]>;
  getCategoryRanking(filters: PriceFilters): Promise<CategoryRecord[]>;
  getHistoricalSeries(filters: PriceFilters): Promise<HistoricalSeries>;
  getProvinceComparison(ids: string[], filters: PriceFilters): Promise<ProvinceComparisonRow[]>;
  getCoverage(): Promise<CoverageSummary>;
  getReports(): Promise<Report[]>;
  getReport(slug: string): Promise<Report | null>;
  getMetadata(): Promise<DatasetMetadata>;
  getGlossary(): Promise<GlossaryTerm[]>;
}
```

Todos los métodos son asincrónicos aunque el mock resuelva de inmediato, justamente para que
la interfaz ya esté escrita contra una fuente que tarda.

### Qué tiene que devolver cada método

| Método | Devuelve | Notas |
|---|---|---|
| `getCatalog` | Períodos, jurisdicciones, regiones, categorías e indicadores | Alimenta los `<select>` del explorador. Los períodos van del más reciente al más antiguo. |
| `getLatestSummary` | Titulares, ranking, brecha y serie corta del último mes | Cada `Highlight` lleva `value` **e** `interpretation`: la interfaz nunca muestra una cifra sola. |
| `getProvinceData` | Una fila por jurisdicción, **siempre las 24** | Las que no tengan respaldo devuelven `value: null` y `level: null`. No las omitas: el mapa necesita dibujarlas con trama. |
| `getCategoryRanking` | Categorías ordenadas de mayor a menor | `rank` empieza en 1. `level` y `percentile` según la distribución histórica. |
| `getHistoricalSeries` | Puntos, anotaciones, leyenda y la oración generada | Los puntos van en orden cronológico. La oración la escribe el repositorio, no el componente. |
| `getProvinceComparison` | Hasta tres filas, en el orden pedido | Descartá los ids inexistentes en lugar de fallar. |
| `getCoverage` | Cobertura global y por jurisdicción | Es lo que sostiene la honestidad del producto: sin esto, no se puede decir cuánta confianza merece cada cifra. |
| `getReports` / `getReport` | Informes mensuales | Del más reciente al más antiguo. `getReport` devuelve `null` si no existe. |
| `getMetadata` | Fuente, licencia, frecuencia y diccionario | |
| `getGlossary` | Términos con versión corta y larga | La corta va en los popover «¿Qué significa?». |

### Dos invariantes que no se pueden romper

1. **Nunca publicar un número sin respaldo.** Si una celda no llega al mínimo de
   observaciones, `value` es `null` y `confidenceLevel` es `"insufficient"`. La interfaz ya
   sabe qué hacer con eso; lo que no sabe hacer es desconfiar de un número que le llegó.
2. **Los niveles se calculan, no se asignan.** `level` sale de percentiles de la distribución
   histórica. Si el pipeline real ya trae una clasificación, verificá que siga siendo monótona
   respecto del valor publicado: dos celdas que muestran `2,6%` no pueden tener etiquetas
   distintas.

## Tres caminos de implementación

### 1. API REST

El más directo si el Centro ya expone (o va a exponer) un endpoint.

```ts
// src/lib/repository/api.ts
import type { PriceDataRepository } from "./types";
import type { CategoryRecord, PriceFilters } from "@/data/types";

export class ApiPriceDataRepository implements PriceDataRepository {
  constructor(private readonly baseUrl: string) {}

  private async get<T>(path: string, params?: Record<string, string | undefined>): Promise<T> {
    const url = new URL(path, this.baseUrl);
    for (const [key, value] of Object.entries(params ?? {})) {
      if (value) url.searchParams.set(key, value);
    }
    const response = await fetch(url, {
      // La serie se publica una vez por mes: revalidar cada hora alcanza y
      // sobra, y evita pegarle a la API en cada visita.
      next: { revalidate: 3600, tags: ["indice-precios"] },
    });
    if (!response.ok) {
      throw new Error(`${path} respondió ${response.status}`);
    }
    return response.json() as Promise<T>;
  }

  async getCategoryRanking(filters: PriceFilters): Promise<CategoryRecord[]> {
    return this.get<CategoryRecord[]>("/v1/ranking", {
      period: filters.period,
      window: filters.window,
      province_id: filters.provinceId,
      region: filters.regionId,
    });
  }

  // …el resto de los métodos
}
```

Y en `index.ts`:

```ts
export function getPriceDataRepository(): PriceDataRepository {
  if (instance) return instance;
  instance =
    process.env.PRICE_API_URL
      ? new ApiPriceDataRepository(process.env.PRICE_API_URL)
      : new MockPriceDataRepository();
  return instance;
}
```

Si la API devuelve otra forma, adaptala **dentro** del repositorio. Cambiar los tipos del
dominio para acomodar la forma de un endpoint es empezar a deber diseño.

### 2. Archivos CSV procesados

Útil si el pipeline de datos corre por fuera (R, Python, un notebook) y deja un CSV por
período.

```ts
// src/lib/repository/csv.ts
import { readFile } from "node:fs/promises";
import { parse } from "csv-parse/sync";   // npm i csv-parse

export class CsvPriceDataRepository implements PriceDataRepository {
  private cache = new Map<string, PriceIndexRecord[]>();

  private async load(period: string): Promise<PriceIndexRecord[]> {
    const cached = this.cache.get(period);
    if (cached) return cached;

    const raw = await readFile(`data/procesado/${period}.csv`, "utf8");
    const rows = parse(raw, { columns: true, skip_empty_lines: true, comment: "#" });

    const records = rows.map((row: Record<string, string>) => ({
      period: row.period,
      provinceId: row.province_id,
      provinceName: row.province_name,
      region: row.region as RegionId,
      categoryId: row.category_id,
      categoryName: row.category_name,
      dispersionIndex: Number(row.dispersion_index),
      nationalDifference: Number(row.national_difference),
      monthlyChange: Number(row.monthly_change),
      averagePriceIndex: row.average_price_index ? Number(row.average_price_index) : undefined,
      storesCount: Number(row.stores_count),
      productsCount: Number(row.products_count),
      observationsCount: Number(row.observations_count),
      confidenceLevel: row.confidence_level as ConfidenceLevel,
    }));

    this.cache.set(period, records);
    return records;
  }

  // Toda la agregación de `mock.ts` se puede reutilizar tal cual: sólo cambia
  // de dónde salen los registros.
}
```

El esquema del CSV es el que documenta `/datos#diccionario` y el que produce
`/api/descargas/csv`. Cuidado con dos cosas al escribirlo desde el pipeline:

- **Punto decimal en el archivo**, coma sólo en pantalla. El CSV es un formato de intercambio.
- **Celda vacía, no cero**, cuando no hay dato. Un cero es un valor; un vacío es una ausencia,
  y el producto los trata distinto.

### 3. Supabase o PostgreSQL

Para cuando el Centro quiera consultas por período sin cargar todo en memoria.

```sql
create table price_index (
  period          text        not null,          -- 'AAAA-MM'
  province_id     text        not null,          -- código INDEC
  category_id     text        not null,
  dispersion_index      numeric(5,2) not null,
  national_difference   numeric(5,2) not null,
  monthly_change        numeric(5,2) not null,
  average_price_index   numeric(6,2),
  stores_count          integer not null,
  products_count        integer not null,
  observations_count    integer not null,
  confidence_level      text    not null
    check (confidence_level in ('high','medium','low','insufficient')),
  primary key (period, province_id, category_id)
);

-- El explorador filtra casi siempre por período; es el índice que importa.
create index price_index_period_idx on price_index (period);
create index price_index_category_idx on price_index (period, category_id);

-- Lectura pública: los datos son públicos y el sitio no autentica a nadie.
alter table price_index enable row level security;
create policy "lectura publica" on price_index for select using (true);
```

```ts
// src/lib/repository/supabase.ts
import { createClient } from "@supabase/supabase-js";

export class SupabasePriceDataRepository implements PriceDataRepository {
  private client = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_ANON_KEY!,
  );

  async getProvinceData(filters: PriceFilters): Promise<ProvinceRecord[]> {
    let query = this.client.from("price_index").select("*").eq("period", filters.period);
    if (filters.categoryId) query = query.eq("category_id", filters.categoryId);

    const { data, error } = await query;
    if (error) throw new Error(`Supabase: ${error.message}`);

    // Importante: completar las jurisdicciones que la consulta no devolvió,
    // con value en null. El mapa dibuja 24 siempre.
    return completarJurisdiccionesFaltantes(data);
  }
}
```

## Después de conectar

Una lista corta de lo que hay que dar de baja, porque son avisos deliberados y no restos:

- [ ] `isDemoData: false` en `getCoverage`, `getLatestSummary`, `getMetadata` y los informes.
      El componente `DemoBadge` desaparece solo de toda la interfaz.
- [ ] `METHODOLOGY_STATUS.formulaConfirmed = true` en `src/data/metadata.ts`, y reemplazar el
      bloque de la fórmula en `/metodologia` por la especificación oficial.
- [ ] `DATASET_METADATA.license` y `SITE.contactEmail`: hoy dicen `PENDIENTE` y se muestran en
      ámbar en el pie de página justamente para que no pasen desapercibidos.
- [ ] El aviso dentro del CSV y del JSON, en `src/app/api/descargas/[formato]/route.ts`.
- [ ] La sección «Cómo citar» de `/datos`, que hoy dice explícitamente que **no** corresponde
      citar el sitio.
- [ ] `NEXT_PUBLIC_SITE_URL` con el dominio real, para que Open Graph y el sitemap apunten
      bien.
- [ ] Habilitar la descarga del informe en PDF en `/datos`.
- [ ] Actualizar las invariantes del escenario simulado en `tests/repository.test.ts`
      (bloque «escenario de demostración»). El resto de los tests verifica propiedades
      generales y debería seguir pasando sin cambios.

## Cómo verificar que la conexión quedó bien

```bash
npm test          # las invariantes del contrato siguen valiendo
npm run typecheck
npm run build
```

Además, tres comprobaciones que ningún test automático puede hacer por vos:

1. **Buscá una jurisdicción con poca cobertura** y confirmá que el sitio dice «no hay
   suficientes observaciones» en lugar de mostrar un número tembloroso.
2. **Comparé el promedio nacional que muestra la portada** con el que sale de tu pipeline. Si
   no coinciden, casi siempre es la ponderación: el nacional es la media de las jurisdicciones
   ponderada por población, no el promedio de todas las celdas.
3. **Abrí `/explorar?periodo=<un mes viejo>`** y verificá que la serie histórica y el ranking
   cuentan lo mismo que el informe de ese mes.
