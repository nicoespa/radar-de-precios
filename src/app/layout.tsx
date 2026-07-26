import type { Metadata, Viewport } from "next";
import { Alegreya, Archivo } from "next/font/google";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { SITE } from "@/data/metadata";
import "./globals.css";

/**
 * Archivo — Omnibus-Type, Buenos Aires. Interfaz, cuerpo y todas las cifras.
 * Tiene cifras tabulares y cero barrado, que es exactamente lo que necesita
 * una tabla de datos.
 */
const archivo = Archivo({
  subsets: ["latin"],
  variable: "--font-archivo",
  display: "swap",
});

/**
 * Alegreya — Huerta Tipográfica, Argentina. Titulares y cifras destacadas.
 * Trae versalitas reales, que resuelven los rótulos de sección sin recurrir
 * a mayúsculas forzadas.
 */
const alegreya = Alegreya({
  subsets: ["latin"],
  variable: "--font-alegreya",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: `${SITE.name} — ${SITE.centerName}`,
    template: `%s — ${SITE.name}`,
  },
  description:
    "Analizamos precios de supermercados de todo el país para mostrarte en qué categorías y regiones existen mayores diferencias.",
  applicationName: SITE.name,
  authors: [{ name: SITE.centerName, url: SITE.universityUrl }],
  keywords: [
    "precios",
    "supermercados",
    "Argentina",
    "dispersión de precios",
    "SEPA",
    "datos abiertos",
    SITE.centerName,
  ],
  openGraph: {
    type: "website",
    locale: "es_AR",
    siteName: SITE.name,
    title: `${SITE.name} — ¿Dónde vale la pena comparar precios?`,
    description:
      "Qué tan distintos son los precios de supermercado según la categoría y la región, mes a mes.",
    url: SITE.url,
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE.name} — ¿Dónde vale la pena comparar precios?`,
    description:
      "Qué tan distintos son los precios de supermercado según la categoría y la región, mes a mes.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#faf7f0",
  colorScheme: "light",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR" className={`${archivo.variable} ${alegreya.variable}`}>
      <body className="min-h-dvh">
        <a href="#contenido" className="salto-contenido">
          Saltar al contenido
        </a>
        <SiteHeader />
        <main id="contenido" tabIndex={-1}>
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
