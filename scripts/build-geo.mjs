#!/usr/bin/env node
/**
 * Genera public/geo/provincias-ar.topo.json a partir de fuentes abiertas.
 *
 * Fuentes (ambas commiteadas en data/source/ para que la build sea reproducible
 * sin acceso a internet):
 *
 *   1. data/source/ne_10m_admin1_ar.geojson
 *      Natural Earth 10m Admin 1 – States & Provinces, filtrado a `adm0_a3 === "ARG"`.
 *      Dominio público (https://www.naturalearthdata.com/about/terms-of-use/).
 *
 *   2. data/source/georef_provincias.json
 *      Servicio de Normalización de Datos Geográficos (georef), datos.gob.ar / IGN.
 *      Aporta los identificadores oficiales INDEC y los nombres normalizados.
 *
 * El resultado es un TopoJSON cuantizado y simplificado preservando topología,
 * de modo que las fronteras compartidas entre provincias siguen coincidiendo
 * exactamente después de simplificar.
 *
 * Uso: npm run build:geo
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { topology } from "topojson-server";
import { presimplify, simplify, quantile } from "topojson-simplify";
import { quantize } from "topojson-client";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const NE_PATH = resolve(root, "data/source/ne_10m_admin1_ar.geojson");
const GEOREF_PATH = resolve(root, "data/source/georef_provincias.json");
const OUT_PATH = resolve(root, "public/geo/provincias-ar.topo.json");

/**
 * Proporción de vértices que se conservan al simplificar. 0,7 mantiene
 * reconocibles la cordillera, el litoral atlántico y el delta, y deja el
 * archivo por debajo de 50 KB.
 */
const RETAIN = 0.7;
/**
 * Cuantización: 1e4 sobre un ancho de ~20° equivale a ~200 m de precisión,
 * muy por debajo de un píxel al escalar el país a 800 px de ancho.
 */
const QUANTIZATION = 1e4;

const ne = JSON.parse(readFileSync(NE_PATH, "utf8"));
const georef = JSON.parse(readFileSync(GEOREF_PATH, "utf8"));

/** ISO 3166-2 -> { id INDEC, nombre oficial } */
const byIso = new Map(
  georef.provincias.map((p) => [p.iso_id, { id: p.id, nombre: p.nombre }]),
);

/** Nombres cortos para etiquetar el mapa sin desbordar. */
const shortNames = {
  "02": "CABA",
  "94": "Tierra del Fuego",
  "86": "Sgo. del Estero",
};

const features = ne.features.map((feature) => {
  const iso = feature.properties.iso_3166_2;
  const official = byIso.get(iso);
  if (!official) {
    throw new Error(`Sin correspondencia en georef para ${iso}`);
  }
  return {
    type: "Feature",
    id: official.id,
    properties: {
      id: official.id,
      iso,
      nombre: official.nombre,
      nombreCorto: shortNames[official.id] ?? official.nombre,
    },
    geometry: feature.geometry,
  };
});

features.sort((a, b) => a.id.localeCompare(b.id));

// Orden importante: la topología se construye sin cuantizar, se simplifica
// preservando las fronteras compartidas y recién entonces se cuantiza.
const topo = topology({ provincias: { type: "FeatureCollection", features } });
const presimplified = presimplify(topo);
const simplified = simplify(presimplified, quantile(presimplified, RETAIN));
const output = quantize(simplified, QUANTIZATION);

mkdirSync(dirname(OUT_PATH), { recursive: true });
writeFileSync(OUT_PATH, JSON.stringify(output));

const kb = (JSON.stringify(output).length / 1024).toFixed(1);
console.log(`✓ ${features.length} jurisdicciones → public/geo/provincias-ar.topo.json (${kb} KB)`);
