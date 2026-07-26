import { NextResponse } from "next/server";
import { getPriceDataRepository } from "@/lib/repository";
import { LATEST_PERIOD } from "@/data/series";
import { DATASET_METADATA } from "@/data/metadata";
import { PROVINCES_BY_ID } from "@/data/provinces";

/**
 * Descarga del dataset agregado.
 *
 * Los botones de la página de datos bajan un archivo de verdad, no un
 * `alert()` de «próximamente». Es el mismo agregado que muestra la interfaz,
 * generado desde el repositorio, así que si el sitio dice 3,8% el CSV dice
 * 3,8%. Cuando se conecte la fuente real, esta ruta no cambia.
 *
 * El CSV usa punto decimal y coma separadora porque es un formato de
 * intercambio, no de lectura: se abre en una planilla o en pandas. La coma
 * decimal es para lo que se muestra en pantalla.
 */

export const dynamic = "force-static";

const FIELDS = [
  "period",
  "province_id",
  "province_name",
  "region",
  "category_id",
  "category_name",
  "dispersion_index",
  "national_difference",
  "monthly_change",
  "average_price_index",
  "stores_count",
  "products_count",
  "observations_count",
  "confidence_level",
] as const;

export function generateStaticParams() {
  return [{ formato: "csv" }, { formato: "json" }];
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ formato: string }> },
) {
  const { formato } = await params;
  if (formato !== "csv" && formato !== "json") {
    return NextResponse.json({ error: "Formato no disponible" }, { status: 404 });
  }

  const repository = getPriceDataRepository();
  const catalog = await repository.getCatalog();

  const rows = [];
  for (const category of catalog.categories) {
    const provinces = await repository.getProvinceData({
      period: LATEST_PERIOD,
      categoryId: category.id,
    });
    for (const province of provinces) {
      const jurisdiction = PROVINCES_BY_ID.get(province.provinceId);
      rows.push({
        period: province.period,
        province_id: province.provinceId,
        province_name: province.provinceName,
        region: jurisdiction?.region ?? province.region,
        category_id: category.id,
        category_name: category.name,
        dispersion_index: finite(province.dispersionIndex),
        national_difference: finite(province.nationalDifference),
        monthly_change: finite(province.monthlyChange),
        average_price_index: finite(province.averagePriceIndex),
        stores_count: province.storesCount,
        products_count: province.productsCount,
        observations_count: province.observationsCount,
        confidence_level: province.confidenceLevel,
      });
    }
  }

  const filename = `radar-de-precios_${LATEST_PERIOD}_DEMO`;

  if (formato === "json") {
    const body = {
      _aviso:
        "DATOS DE DEMOSTRACIÓN. Estas cifras son simuladas y no provienen de SEPA. No deben citarse como información del Centro.",
      metadata: {
        fuente: DATASET_METADATA.sourceFullName,
        fuente_url: DATASET_METADATA.sourceUrl,
        licencia: DATASET_METADATA.license,
        periodo: LATEST_PERIOD,
        actualizado: DATASET_METADATA.lastUpdated,
        unidad_de_analisis: "período × jurisdicción × categoría",
        es_demostracion: true,
      },
      diccionario: DATASET_METADATA.dictionary,
      datos: rows,
    };
    return new NextResponse(JSON.stringify(body, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}.json"`,
      },
    });
  }

  const header = FIELDS.join(",");
  const lines = rows.map((row) =>
    FIELDS.map((field) => escapeCsv(row[field as keyof typeof row])).join(","),
  );
  // El aviso viaja dentro del archivo: un CSV se reenvía por correo sin la
  // página que lo explicaba.
  const notice =
    "# DATOS DE DEMOSTRACION - cifras simuladas, no provienen de SEPA - no citar como informacion del Centro";
  const csv = `${notice}\n${header}\n${lines.join("\n")}\n`;

  return new NextResponse(`﻿${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}.csv"`,
    },
  });
}

function finite(value: number): number | "" {
  return Number.isFinite(value) ? value : "";
}

function escapeCsv(value: string | number | ""): string {
  const text = String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}
