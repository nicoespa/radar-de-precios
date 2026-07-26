import { ImageResponse } from "next/og";
import { getPriceDataRepository } from "@/lib/repository";
import { SITE } from "@/data/metadata";
import { formatPercent, formatPeriodCapitalized } from "@/lib/format";

export const alt = "Radar de Precios — Índice de Competencia de Precios";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * Tarjeta social del último informe.
 *
 * Se genera con los datos del período, no con una imagen fija: cuando el
 * índice se actualice, la vista previa que aparece en WhatsApp o en un chat
 * cuenta el hallazgo de ese mes.
 *
 * Sin fuentes externas: Satori no puede pedir archivos por red en el runtime
 * de imágenes, así que se compone con las familias del sistema y se apoya en
 * la escala y el color, que es lo que se lee en una miniatura.
 */
export default async function OpengraphImage() {
  const summary = await getPriceDataRepository().getLatestSummary();
  const top = summary.topCategory;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#faf7f0",
          padding: "64px 72px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                width: 26,
                height: 26,
                borderRadius: 13,
                border: "3px solid #12395b",
                display: "flex",
              }}
            />
            <span style={{ fontSize: 30, fontWeight: 700, color: "#191510" }}>{SITE.name}</span>
          </div>
          <span style={{ fontSize: 22, color: "#6d6555" }}>
            {formatPeriodCapitalized(summary.period)}
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ fontSize: 26, color: "#6d6555", letterSpacing: 1 }}>
            La categoría donde más vale la pena comparar
          </span>
          <span
            style={{
              fontSize: 92,
              fontWeight: 700,
              color: "#191510",
              letterSpacing: -2,
              marginTop: 8,
            }}
          >
            {top.categoryName}
          </span>
          <div style={{ display: "flex", alignItems: "baseline", gap: 20, marginTop: 20 }}>
            <span style={{ fontSize: 108, fontWeight: 700, color: "#a55c0b", letterSpacing: -4 }}>
              {formatPercent(top.value)}
            </span>
            <span style={{ fontSize: 30, color: "#5a5243" }}>
              de dispersión de precios entre comercios
            </span>
          </div>
        </div>

        {/* Las siete categorías como barras: la estructura del dato, no un adorno. */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 10, height: 90 }}>
            {summary.categories.map((category) => (
              <div
                key={category.categoryId}
                style={{
                  display: "flex",
                  flex: 1,
                  height: `${(category.value / summary.topCategory.value) * 100}%`,
                  backgroundColor: category.categoryId === top.categoryId ? "#a55c0b" : "#e2b36c",
                }}
              />
            ))}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}>
            <span style={{ fontSize: 22, color: "#6d6555" }}>{SITE.centerName}</span>
            <span style={{ fontSize: 22, color: "#a55c0b" }}>Datos de demostración</span>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
