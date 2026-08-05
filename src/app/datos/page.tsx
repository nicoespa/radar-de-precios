import type { Metadata } from "next";
import Link from "next/link";
import { Download, ExternalLink, FileJson, FileSpreadsheet, FileText } from "lucide-react";
import { getPriceDataRepository } from "@/lib/repository";
import { REGIONS_BY_ID } from "@/data/regions";
import { Container, Section } from "@/components/ui/section";
import { Button } from "@/components/ui/button";
import { ConfidenceNote, DemoBadge } from "@/components/ui/badges";
import { AccessibleDataTable } from "@/components/ui/data-table";
import { CoverageSummary } from "@/components/home/coverage-summary";
import { formatDate, formatInteger, formatPeriod } from "@/lib/format";

export const metadata: Metadata = {
  title: "Datos y cobertura",
  description:
    "Período disponible, categorías, jurisdicciones, cantidad de observaciones, fuentes, diccionario de variables y descarga del dataset en CSV y JSON.",
  alternates: { canonical: "/datos" },
};

export default async function DatosPage() {
  const repository = getPriceDataRepository();
  const [coverage, metadataset, catalog] = await Promise.all([
    repository.getCoverage(),
    repository.getMetadata(),
    repository.getCatalog(),
  ]);

  return (
    <>
      <Container width="normal">
        <div className="pt-12 pb-4 sm:pt-16">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <p className="versalita text-tinta-suave text-sm">Datos</p>
            {metadataset.isDemoData ? <DemoBadge /> : null}
          </div>
          <h1 className="font-editorial text-tinta max-w-3xl text-[2.25rem] leading-[1.06] font-semibold tracking-[-0.02em] text-balance sm:text-[3rem]">
            Qué hay adentro del índice
          </h1>
          <p className="text-tinta-media mt-5 max-w-2xl text-[1.125rem] leading-relaxed text-pretty">
            Todo lo que se publica en el sitio se puede descargar y rehacer. Acá está el alcance
            del dataset, cuánta información respalda cada cifra y qué significa cada columna.
          </p>
        </div>
      </Container>

      <Section eyebrow="Alcance" title="Cobertura del último período" width="normal">
        <CoverageSummary coverage={coverage} compact />
      </Section>

      <Section
        id="descargas"
        eyebrow="Descargas"
        title="Descargar el dataset"
        lead={
          <>
            El agregado se publica al nivel de <strong>período × jurisdicción × categoría</strong>,
            que es el mismo nivel al que se muestra en el sitio.
            {metadataset.isDemoData
              ? " Los archivos incluyen el aviso de que son datos de demostración adentro del propio archivo."
              : " Los archivos declaran la fuente y la licencia adentro del propio archivo."}
          </>
        }
        width="normal"
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <DownloadCard
            icon={<FileSpreadsheet className="size-5" strokeWidth={1.75} />}
            format="CSV"
            description="Para planillas de cálculo, R o pandas. Codificación UTF-8 con BOM, punto decimal."
            href="/api/descargas/csv"
            available
          />
          <DownloadCard
            icon={<FileJson className="size-5" strokeWidth={1.75} />}
            format="JSON"
            description="Con metadatos y diccionario de variables incluidos en el mismo archivo."
            href="/api/descargas/json"
            available
          />
          <DownloadCard
            icon={<FileText className="size-5" strokeWidth={1.75} />}
            format="Informe PDF"
            description="El informe mensual maquetado. Se habilita cuando el Centro publique el primer informe oficial."
            href="/informes"
            available={false}
          />
        </div>

        <p className="text-tinta-suave mt-6 text-sm leading-relaxed">
          Datos de {formatPeriod(coverage.period)} · {formatInteger(coverage.provincesCount * coverage.categoriesCount)}{" "}
          filas · actualizado el {formatDate(coverage.updatedAt)}
        </p>
      </Section>

      <Section eyebrow="Alcance" title="Qué períodos, categorías y jurisdicciones hay" width="normal">
        <dl className="divide-linea border-linea divide-y border-t">
          <Row label="Período disponible">
            <span className="tabular">
              {formatPeriod(coverage.firstPeriod)} — {formatPeriod(coverage.lastPeriod)} (
              {coverage.periodsCount} meses)
            </span>
          </Row>
          <Row label="Categorías">{catalog.categories.map((c) => c.name).join(", ")}</Row>
          <Row label="Jurisdicciones">
            Las 24 del país, agrupadas en {catalog.regions.length} regiones:{" "}
            {catalog.regions.map((r) => r.name).join(", ")}
          </Row>
          <Row label="Unidad de análisis">período × jurisdicción × categoría</Row>
          <Row label="Observaciones del último período">
            <span className="tabular">{formatInteger(coverage.observationsCount)}</span>
          </Row>
          <Row label="Frecuencia de actualización">{metadataset.updateFrequency}</Row>
          <Row label="Última actualización">
            <span className="tabular">{formatDate(metadataset.lastUpdated)}</span>
          </Row>
          <Row label="Próxima actualización prevista">
            <span className="tabular">{formatDate(metadataset.nextUpdate)}</span>
          </Row>
          <Row label="Fuente original">
            <a
              href={metadataset.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-azul hover:underline underline-offset-4"
            >
              {metadataset.sourceFullName} ({metadataset.sourceName})
              <ExternalLink aria-hidden className="ml-1 inline size-3.5 align-baseline" />
              <span className="solo-lectores"> (se abre en una pestaña nueva)</span>
            </a>
          </Row>
          <Row label="Licencia de la fuente">{metadataset.sourceLicense}</Row>
          <Row label="Geometría del mapa">
            Natural Earth 10m (dominio público) e identificadores oficiales del servicio de
            normalización geográfica de datos.gob.ar
          </Row>
          <Row label="Licencia de republicación">
            <span className="text-ambar font-medium">{metadataset.license}</span>
          </Row>
        </dl>
      </Section>

      <Section
        id="cobertura-provincial"
        eyebrow="Cobertura"
        title="Cuánta información hay en cada jurisdicción"
        lead="La cobertura es desigual, y eso cambia cuánta confianza merece cada cifra. Donde hay pocas observaciones, el valor se mueve de un mes a otro por razones de muestreo antes que por lo que pasa en los comercios."
        width="normal"
      >
        <AccessibleDataTable
          caption="Cobertura por jurisdicción en el último período."
          rows={[...coverage.byProvince].sort((a, b) => b.observationsCount - a.observationsCount)}
          rowKey={(row) => row.provinceId}
          columns={[
            {
              key: "prov",
              header: "Jurisdicción",
              width: "13rem",
              render: (row) => row.provinceName,
            },
            {
              key: "region",
              header: "Región",
              render: (row) => REGIONS_BY_ID.get(row.region)?.name ?? row.region,
            },
            {
              key: "suc",
              header: "Sucursales",
              align: "right",
              render: (row) => <span className="tabular">{formatInteger(row.storesCount)}</span>,
            },
            {
              key: "prod",
              header: "Productos",
              align: "right",
              render: (row) => <span className="tabular">{formatInteger(row.productsCount)}</span>,
            },
            {
              key: "obs",
              header: "Observaciones",
              align: "right",
              render: (row) => (
                <span className="tabular">{formatInteger(row.observationsCount)}</span>
              ),
            },
            {
              key: "conf",
              header: "Cobertura",
              render: (row) => <ConfidenceNote level={row.confidenceLevel} />,
            },
          ]}
        />
      </Section>

      <Section
        id="diccionario"
        eyebrow="Diccionario"
        title="Qué significa cada columna"
        width="normal"
      >
        <AccessibleDataTable
          caption="Diccionario de variables del dataset publicado."
          rows={metadataset.dictionary}
          rowKey={(row) => row.field}
          columns={[
            {
              key: "field",
              header: "Campo",
              width: "11rem",
              render: (row) => (
                <code className="bg-marfil-hondo px-1 py-0.5 text-[0.8125rem]">{row.field}</code>
              ),
            },
            { key: "type", header: "Tipo", width: "9rem", render: (row) => row.type },
            { key: "desc", header: "Descripción", render: (row) => row.description },
            {
              key: "ej",
              header: "Ejemplo",
              align: "right",
              render: (row) => <span className="tabular">{row.example}</span>,
            },
          ]}
        />
      </Section>

      <Section
        eyebrow="Cómo citar"
        title="Si usás estos datos"
        width="normal"
      >
        <div className="border-linea bg-marfil-tenue border p-6">
          {metadataset.isDemoData ? (
            <p className="text-tinta-media text-sm leading-relaxed">
              Mientras el sitio muestre datos de demostración,{" "}
              <strong className="text-tinta">no corresponde citarlo como fuente</strong>. Las cifras
              son simuladas y sirven únicamente para mostrar cómo funciona el producto. Cuando se
              conecte la fuente real, esta sección va a incluir la cita sugerida y el DOI del
              dataset, si el Centro decide registrarlo.
            </p>
          ) : (
            <p className="text-tinta-media text-sm leading-relaxed">
              Las cifras se elaboran a partir de {metadataset.sourceFullName} (
              {metadataset.sourceName}), datos abiertos publicados bajo licencia{" "}
              {metadataset.sourceLicense}: toda republicación tiene que citar esa fuente.{" "}
              <strong className="text-tinta">
                La metodología de agregación de este sitio es provisoria
              </strong>{" "}
              hasta que el Centro publique la fórmula oficial del índice; la cita sugerida y el DOI
              se van a incluir acá cuando eso ocurra.
            </p>
          )}
          <p className="text-tinta-suave mt-4 text-sm">
            Para la fuente original, citá directamente a {metadataset.sourceFullName}.
          </p>
        </div>
      </Section>
    </>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 py-4 md:grid-cols-[15rem_1fr] md:gap-8">
      <dt className="text-tinta-suave text-sm">{label}</dt>
      <dd className="text-tinta text-[0.9375rem] leading-relaxed">{children}</dd>
    </div>
  );
}

function DownloadCard({
  icon,
  format,
  description,
  href,
  available,
}: {
  icon: React.ReactNode;
  format: string;
  description: string;
  href: string;
  available: boolean;
}) {
  return (
    <div className="border-linea flex flex-col border p-5">
      <span className="text-azul" aria-hidden>
        {icon}
      </span>
      <p className="font-editorial text-tinta mt-3 text-lg font-semibold">{format}</p>
      <p className="text-tinta-media mt-1.5 flex-1 text-sm leading-relaxed text-pretty">
        {description}
      </p>
      {available ? (
        <Button asChild variant="secondary" size="sm" className="mt-5 w-full">
          <a href={href} download>
            <Download aria-hidden className="size-4" strokeWidth={2} />
            Descargar {format}
          </a>
        </Button>
      ) : (
        <div className="mt-5">
          <Button variant="secondary" size="sm" className="w-full" disabled>
            Todavía no disponible
          </Button>
          <p className="text-tinta-suave mt-2 text-center text-xs">
            <Link href={href} className="hover:text-azul underline underline-offset-2">
              Ver los informes publicados
            </Link>
          </p>
        </div>
      )}
    </div>
  );
}
