import type { Metadata } from "next";
import { getPriceDataRepository } from "@/lib/repository";
import { Container } from "@/components/ui/section";
import { DemoBadge } from "@/components/ui/badges";
import { ReportCard } from "@/components/reports/report-card";
import { formatPeriod } from "@/lib/format";

export const metadata: Metadata = {
  title: "Informes mensuales",
  description:
    "Archivo de los informes mensuales del Índice de Competencia de Precios: hallazgo principal de cada mes y acceso al informe completo.",
  alternates: { canonical: "/informes" },
};

export default async function InformesPage() {
  const reports = await getPriceDataRepository().getReports();
  const [latest, ...rest] = reports;
  const isDemo = latest?.isDemoData ?? false;

  return (
    <Container width="normal">
      <div className="pt-12 pb-4 sm:pt-16">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <p className="versalita text-tinta-suave text-sm">Archivo</p>
          {isDemo ? <DemoBadge /> : null}
        </div>
        <h1 className="font-editorial text-tinta max-w-3xl text-[2.25rem] leading-[1.06] font-semibold tracking-[-0.02em] text-balance sm:text-[3rem]">
          Informes mensuales
        </h1>
        <p className="text-tinta-media mt-5 max-w-2xl text-[1.125rem] leading-relaxed text-pretty">
          {isDemo ? (
            <>
              Un informe por período, con el hallazgo principal del mes. Los textos de esta
              demostración están escritos contra la serie simulada: cada afirmación es verificable
              en esos datos, pero ninguno de estos informes fue publicado.
            </>
          ) : (
            <>
              Un resumen por período, con el hallazgo principal del mes, generado automáticamente a
              partir de los datos. El informe editorial de cada mes lo publica el Centro.
            </>
          )}
        </p>
      </div>

      <div className="pb-16">
        {latest ? <ReportCard report={latest} featured /> : null}
        {rest.map((report) => (
          <ReportCard key={report.slug} report={report} />
        ))}
        {reports.length === 0 ? (
          <p className="border-linea text-tinta-media border-t py-12 text-center">
            Todavía no hay informes publicados.
          </p>
        ) : (
          <p className="border-linea text-tinta-suave border-t pt-6 text-sm">
            {reports.length} informes, desde {formatPeriod(reports[reports.length - 1].period)}{" "}
            hasta {formatPeriod(reports[0].period)}.
          </p>
        )}
      </div>
    </Container>
  );
}
