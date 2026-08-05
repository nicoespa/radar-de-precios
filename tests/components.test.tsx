import { beforeAll, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { getPriceDataRepository } from "@/lib/repository";
import type {
  CategoryRecord,
  Province,
  ProvinceComparisonRow,
  ProvinceRecord,
} from "@/data/types";
import { CategoryRanking } from "@/components/viz/category-ranking";
import { YourProvinceSection } from "@/components/home/your-province-section";
import { ProvinceDetailPanel } from "@/components/viz/province-detail-panel";
import { MapLegend } from "@/components/viz/map-legend";
import { AccessibleDataTable } from "@/components/ui/data-table";
import { ChangeIndicator, LevelBadge } from "@/components/ui/badges";
import { EmptyFiltersState, InsufficientDataState } from "@/components/ui/states";
import { buildSequentialScale } from "@/lib/viz/scales";
import { resolveMetric } from "@/data/categories";

vi.mock("next/link", () => ({
  default: ({ children, href, ...props }: React.ComponentProps<"a">) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

describe("componentes", () => {
  const repository = getPriceDataRepository();
  let ranking: CategoryRecord[];
  let provinces: ProvinceRecord[];

  beforeAll(async () => {
    ranking = await repository.getCategoryRanking({});
    provinces = await repository.getProvinceData({});
  });

  describe("CategoryRanking", () => {
    it("marca el ranking como lista ordenada", () => {
      render(<CategoryRanking categories={ranking} window="mes" />);
      const lista = screen.getByRole("list");
      expect(within(lista).getAllByRole("listitem")).toHaveLength(ranking.length);
    });

    it("muestra el valor de cada categoría sin exigir interacción", () => {
      render(<CategoryRanking categories={ranking} window="mes" showTable={false} />);
      expect(screen.getByText("3,8%")).toBeInTheDocument();
      expect(screen.getByText("Panificados")).toBeInTheDocument();
    });

    it("anuncia la posición a los lectores de pantalla", () => {
      render(<CategoryRanking categories={ranking} window="mes" showTable={false} />);
      expect(screen.getByText(/Puesto 1:/)).toBeInTheDocument();
    });

    it("ofrece la tabla equivalente del gráfico", async () => {
      render(<CategoryRanking categories={ranking} window="mes" />);
      const disclosure = screen.getByText("Ver el ranking en una tabla");
      await userEvent.click(disclosure);
      const tabla = screen.getByRole("table");
      expect(within(tabla).getByText("Panificados")).toBeInTheDocument();
    });
  });

  describe("LevelBadge", () => {
    it("acompaña el color con texto en todos los niveles", () => {
      const { rerender } = render(<LevelBadge level="alta" />);
      expect(screen.getByText("Mayor oportunidad de comparación")).toBeInTheDocument();
      rerender(<LevelBadge level="media" />);
      expect(screen.getByText("Oportunidad media")).toBeInTheDocument();
      rerender(<LevelBadge level="baja" />);
      expect(screen.getByText("Precios más similares")).toBeInTheDocument();
    });
  });

  describe("ChangeIndicator", () => {
    it("dice la dirección con palabras y no sólo con una flecha", () => {
      const { rerender } = render(<ChangeIndicator value={0.4} label="vs. mes anterior" />);
      expect(screen.getByText(/aumentó vs\. mes anterior/)).toBeInTheDocument();
      rerender(<ChangeIndicator value={-0.4} label="vs. mes anterior" />);
      expect(screen.getByText(/bajó vs\. mes anterior/)).toBeInTheDocument();
      rerender(<ChangeIndicator value={0} label="vs. mes anterior" />);
      expect(screen.getByText(/sin cambios vs\. mes anterior/)).toBeInTheDocument();
    });

    it("conserva el rótulo para lectores aunque esté oculto a la vista", () => {
      render(<ChangeIndicator value={0.4} label="vs. semestre anterior" hideLabel />);
      expect(screen.getByText(/aumentó vs\. semestre anterior/)).toBeInTheDocument();
    });
  });

  describe("ProvinceDetailPanel", () => {
    it("invita a elegir una jurisdicción cuando no hay ninguna", () => {
      render(<ProvinceDetailPanel record={null} />);
      expect(screen.getByText("Elegí una jurisdicción")).toBeInTheDocument();
      expect(screen.getByText(/tecla Tab/)).toBeInTheDocument();
    });

    it("muestra los siete campos de contexto que pide el producto", () => {
      const cordoba = provinces.find((p) => p.provinceSlug === "cordoba")!;
      render(<ProvinceDetailPanel record={cordoba} />);
      expect(screen.getByRole("heading", { name: "Córdoba" })).toBeInTheDocument();
      expect(screen.getByText("Frente al promedio nacional")).toBeInTheDocument();
      expect(screen.getByText("Categoría con mayor dispersión")).toBeInTheDocument();
      expect(screen.getByText("Sucursales observadas")).toBeInTheDocument();
      expect(screen.getByText("Productos utilizados")).toBeInTheDocument();
      expect(screen.getByText("Observaciones de precio")).toBeInTheDocument();
      expect(screen.getByText(/Actualizado el/)).toBeInTheDocument();
    });

    it("explica la falta de datos en lugar de mostrar un valor vacío", async () => {
      const conCategoria = await repository.getProvinceData({
        categoryId: "frutas-y-verduras",
      });
      const sinDatos = conCategoria.find((p) => p.value === null)!;
      render(<ProvinceDetailPanel record={sinDatos} />);
      expect(
        screen.getByText(/No hay suficientes observaciones para publicar un valor confiable/),
      ).toBeInTheDocument();
    });
  });

  describe("YourProvinceSection", () => {
    let catalogProvinces: Province[];
    let allRows: ProvinceComparisonRow[];

    beforeAll(async () => {
      const catalog = await repository.getCatalog();
      catalogProvinces = catalog.provinces;
      allRows = await repository.getProvinceComparison(
        catalogProvinces.map((p) => p.id),
        {},
      );
    });

    it("invita a elegir cuando no hay jurisdicción guardada", () => {
      window.localStorage.clear();
      render(
        <YourProvinceSection provinces={catalogProvinces} rows={allRows} period="2026-07" />,
      );
      expect(screen.getByText("Todavía no elegiste una jurisdicción")).toBeInTheDocument();
    });

    it("arma el resumen al elegir y recuerda la elección en el dispositivo", async () => {
      window.localStorage.clear();
      render(
        <YourProvinceSection provinces={catalogProvinces} rows={allRows} period="2026-07" />,
      );
      await userEvent.selectOptions(screen.getByLabelText("Tu jurisdicción"), "cordoba");
      expect(screen.getByText(/Córdoba registró/)).toBeInTheDocument();
      expect(screen.getByText(/Dónde conviene comparar en Córdoba/)).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /Explorar Córdoba en detalle/ })).toHaveAttribute(
        "href",
        "/explorar?provincia=cordoba",
      );
      expect(window.localStorage.getItem("radar-de-precios:mi-jurisdiccion")).toBe("cordoba");
    });

    it("restaura la elección guardada al volver a entrar", async () => {
      window.localStorage.setItem("radar-de-precios:mi-jurisdiccion", "salta");
      render(
        <YourProvinceSection provinces={catalogProvinces} rows={allRows} period="2026-07" />,
      );
      expect(await screen.findByText(/Salta registró/)).toBeInTheDocument();
    });

    it("permite olvidar la elección", async () => {
      window.localStorage.setItem("radar-de-precios:mi-jurisdiccion", "salta");
      render(
        <YourProvinceSection provinces={catalogProvinces} rows={allRows} period="2026-07" />,
      );
      await screen.findByText(/Salta registró/);
      await userEvent.click(screen.getByRole("button", { name: "Olvidar mi elección" }));
      expect(screen.getByText("Todavía no elegiste una jurisdicción")).toBeInTheDocument();
      expect(window.localStorage.getItem("radar-de-precios:mi-jurisdiccion")).toBeNull();
    });
  });

  describe("MapLegend", () => {
    it("explica en qué dirección se leen los tonos", () => {
      const scale = buildSequentialScale([2.4, 3.8]);
      render(<MapLegend scale={scale} metric={resolveMetric("dispersion")} />);
      expect(
        screen.getByText(/Los tonos más intensos indican mayores diferencias/),
      ).toBeInTheDocument();
    });

    it("describe la escala para quien no ve el gráfico", () => {
      const scale = buildSequentialScale([2.4, 3.8]);
      render(<MapLegend scale={scale} metric={resolveMetric("dispersion")} />);
      const img = screen.getByRole("img");
      expect(img).toHaveAccessibleName(/Escala de color/);
    });

    it("declara la trama de «sin datos» sólo cuando hay huecos", () => {
      const scale = buildSequentialScale([2.4, 3.8]);
      const { rerender } = render(
        <MapLegend scale={scale} metric={resolveMetric("dispersion")} />,
      );
      expect(screen.queryByText(/Sin observaciones suficientes/)).not.toBeInTheDocument();
      rerender(<MapLegend scale={scale} metric={resolveMetric("dispersion")} hasMissing />);
      expect(screen.getByText(/Sin observaciones suficientes/)).toBeInTheDocument();
    });
  });

  describe("AccessibleDataTable", () => {
    it("expone encabezados de fila y de columna", () => {
      render(
        <AccessibleDataTable
          caption="Prueba"
          rows={[{ id: "a", valor: 1 }]}
          rowKey={(r) => r.id}
          columns={[
            { key: "id", header: "Identificador", render: (r) => r.id },
            { key: "valor", header: "Valor", align: "right", render: (r) => r.valor },
          ]}
        />,
      );
      expect(screen.getByRole("columnheader", { name: "Identificador" })).toBeInTheDocument();
      expect(screen.getByRole("rowheader", { name: "a" })).toBeInTheDocument();
      expect(screen.getByRole("table")).toHaveAccessibleName("Prueba");
    });
  });

  describe("estados", () => {
    it("ofrece una salida cuando los filtros no devuelven nada", async () => {
      const onReset = vi.fn();
      render(<EmptyFiltersState onReset={onReset} />);
      await userEvent.click(screen.getByRole("button", { name: "Restablecer filtros" }));
      expect(onReset).toHaveBeenCalledOnce();
    });

    it("usa el mensaje exacto que pide el producto para cobertura insuficiente", () => {
      render(<InsufficientDataState />);
      expect(
        screen.getByText(
          "No hay suficientes observaciones para mostrar un resultado confiable",
        ),
      ).toBeInTheDocument();
    });

    it("anuncia los estados como región de estado", () => {
      render(<EmptyFiltersState />);
      expect(screen.getByRole("status")).toBeInTheDocument();
    });
  });
});
