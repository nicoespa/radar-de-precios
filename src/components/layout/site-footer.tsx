import Link from "next/link";
import { ExternalLink, Radar } from "lucide-react";
import { DATASET_METADATA, SITE } from "@/data/metadata";
import { getPriceDataRepository } from "@/lib/repository";
import { Container } from "@/components/ui/section";
import { formatDate } from "@/lib/format";

const COLUMNS = [
  {
    title: "El índice",
    links: [
      { href: "/explorar", label: "Explorar precios" },
      { href: "/informes", label: "Informes mensuales" },
      { href: "/metodologia", label: "Metodología" },
      { href: "/datos", label: "Cobertura y descargas" },
    ],
  },
  {
    title: "Los datos",
    links: [
      { href: DATASET_METADATA.sourceUrl, label: "Fuente: SEPA", external: true },
      { href: "/datos#diccionario", label: "Diccionario de variables" },
      { href: "/datos#descargas", label: "Descargar CSV y JSON" },
      { href: "/metodologia#limitaciones", label: "Qué no mide el índice" },
    ],
  },
] as const;

export async function SiteFooter() {
  // La fecha y las licencias salen del repositorio, no de las constantes:
  // con la fuente real conectada, el pie tiene que decir la fecha real.
  const metadataset = await getPriceDataRepository().getMetadata();
  return (
    <footer className="border-linea bg-marfil-tenue border-t">
      <Container width="ancho">
        <div className="grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr] md:gap-12">
          <div className="max-w-sm">
            <div className="flex items-center gap-2.5">
              <Radar aria-hidden className="text-azul size-5" strokeWidth={1.75} />
              <span className="font-editorial text-tinta text-lg font-semibold">{SITE.name}</span>
            </div>
            <p className="text-tinta-media mt-3 text-sm leading-relaxed">{SITE.tagline}</p>
            <p className="text-tinta-media mt-5 text-sm leading-relaxed">
              <span className="text-tinta font-medium">{SITE.centerName}</span>
              <br />
              <a
                href={SITE.universityUrl}
                className="hover:text-azul underline decoration-linea-fuerte underline-offset-[3px]"
                target="_blank"
                rel="noopener noreferrer"
              >
                {SITE.university}
                <ExternalLink aria-hidden className="ml-1 inline size-3 align-baseline" />
                <span className="solo-lectores"> (se abre en una pestaña nueva)</span>
              </a>
            </p>
          </div>

          {COLUMNS.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h2 className="versalita text-tinta-suave mb-4 text-sm">{column.title}</h2>
              <ul className="space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.href}>
                    {"external" in link && link.external ? (
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-tinta-media hover:text-azul text-sm"
                      >
                        {link.label}
                        <ExternalLink aria-hidden className="ml-1 inline size-3 align-baseline" />
                        <span className="solo-lectores"> (se abre en una pestaña nueva)</span>
                      </a>
                    ) : (
                      <Link href={link.href} className="text-tinta-media hover:text-azul text-sm">
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="border-linea flex flex-col gap-4 border-t py-7 text-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="text-tinta-suave space-y-1.5">
            <p>
              Datos elaborados a partir de{" "}
              <a
                href={metadataset.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-azul underline decoration-linea-fuerte underline-offset-[3px]"
              >
                {metadataset.sourceFullName} ({metadataset.sourceName})
                <span className="solo-lectores"> (se abre en una pestaña nueva)</span>
              </a>
              , datos abiertos publicados bajo licencia {metadataset.sourceLicense}.
            </p>
            <p>
              Licencia de republicación:{" "}
              <span className="text-ambar font-medium">{metadataset.license}</span>
            </p>
          </div>
          <div className="text-tinta-suave space-y-1.5 sm:text-right">
            <p className="tabular">
              Última actualización: {formatDate(metadataset.lastUpdated)}
            </p>
            <p>
              Contacto:{" "}
              <span className="text-ambar font-medium">{SITE.contactEmail}</span>
            </p>
          </div>
        </div>
      </Container>
    </footer>
  );
}
