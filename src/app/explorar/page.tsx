import type { Metadata } from "next";
import { getPriceDataRepository } from "@/lib/repository";
import { parseExplorerState, toPriceFilters } from "@/lib/filters";
import { describeSelection } from "@/lib/insight";
import { formatPeriod } from "@/lib/format";
import { Container } from "@/components/ui/section";
import { DemoBadge } from "@/components/ui/badges";
import { Explorer } from "@/components/explore/explorer";

type SearchParams = Record<string, string | string[] | undefined>;

/**
 * Metadata dinámica: el título y la descripción reflejan los filtros de la
 * URL. Un enlace compartido a una vista concreta se previsualiza contando qué
 * muestra esa vista, y no repitiendo el nombre del sitio.
 */
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}): Promise<Metadata> {
  const repository = getPriceDataRepository();
  const catalog = await repository.getCatalog();
  const state = parseExplorerState(await searchParams, catalog);

  const category = catalog.categories.find((c) => c.id === state.categoryId);
  const province = catalog.provinces.find((p) => p.slug === state.provinceSlug);
  const region = catalog.regions.find((r) => r.id === state.regionId);

  const partes = [
    category?.name,
    province?.name ?? (region ? `región ${region.name}` : undefined),
    formatPeriod(state.period),
  ].filter(Boolean);

  const title = partes.length > 1 ? `Explorar: ${partes.join(" · ")}` : "Explorar precios";

  const filters = await repository.getCategoryRanking(toPriceFilters(state, catalog));
  const provinces = await repository.getProvinceData(toPriceFilters(state, catalog));
  const description = describeSelection({ state, catalog, ranking: filters, provinces });

  return {
    title,
    description,
    openGraph: { title, description },
    twitter: { title, description },
  };
}

export default async function ExplorarPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const repository = getPriceDataRepository();
  const catalog = await repository.getCatalog();
  const state = parseExplorerState(await searchParams, catalog);
  const filters = toPriceFilters(state, catalog);

  const [ranking, provinces, series, comparison, datasetMetadata] = await Promise.all([
    repository.getCategoryRanking(filters),
    // El mapa muestra siempre todas las jurisdicciones: filtrar por una sola
    // dejaría un mapa de un color y veintitrés huecos. La provincia elegida se
    // resalta, no recorta el mapa.
    repository.getProvinceData({ ...filters, provinceId: undefined, regionId: state.regionId ?? undefined }),
    repository.getHistoricalSeries(filters),
    repository.getProvinceComparison(
      catalog.provinces.map((p) => p.id),
      { period: state.period, categoryId: state.categoryId ?? undefined },
    ),
    repository.getMetadata(),
  ]);

  const insight = describeSelection({ state, catalog, ranking, provinces });

  return (
    <>
      <Container width="ancho">
        <div className="pt-10 pb-2 sm:pt-14">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <p className="versalita text-tinta-suave text-sm">Explorador</p>
            {datasetMetadata.isDemoData ? <DemoBadge compact /> : null}
          </div>
          <h1 className="font-editorial text-tinta max-w-3xl text-[2rem] leading-[1.08] font-semibold tracking-[-0.02em] text-balance sm:text-[2.75rem]">
            Explorá el índice por categoría, región y período
          </h1>
          <p className="text-tinta-media mt-4 max-w-2xl text-[1.0625rem] leading-relaxed text-pretty">
            Los filtros valen para las tres vistas y quedan guardados en la dirección de la
            página, así que podés compartir exactamente lo que estás viendo.
          </p>
        </div>
      </Container>

      <Explorer
        catalog={catalog}
        state={state}
        ranking={ranking}
        provinces={provinces}
        series={series}
        comparison={comparison}
        insight={insight}
      />
    </>
  );
}
