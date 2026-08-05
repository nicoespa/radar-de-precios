/**
 * Pipeline completo de actualización con datos reales de SEPA.
 *
 *   npm run sepa            # descarga lo que falte, procesa y consolida
 *   npm run sepa -- --solo-procesar   # no descarga nada nuevo
 *
 * 1. Consulta la API CKAN del dataset «Precios Claros - Base SEPA» y descarga
 *    los volcados diarios que no estén en `data/sepa-crudo/`. El portal sólo
 *    conserva los últimos 7 días: correr esto a diario es lo que construye la
 *    serie histórica (ver docs/FUENTE-SEPA.md).
 * 2. Procesa cada día descargado que no tenga su agregado en
 *    `data/procesado/dias/`.
 * 3. Reconstruye `data/procesado/mensual.json`, que es lo que lee el sitio
 *    cuando `RADAR_FUENTE=sepa`.
 */
import { spawn } from "node:child_process";
import { createWriteStream } from "node:fs";
import { mkdir, readdir, stat } from "node:fs/promises";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import path from "node:path";

const RAIZ = path.join(import.meta.dirname, "..", "..");
const CRUDO = path.join(RAIZ, "data", "sepa-crudo");
const DIAS = path.join(RAIZ, "data", "procesado", "dias");
const CKAN = "https://datos.produccion.gob.ar/api/3/action/package_show?id=sepa-precios";

const soloProcesar = process.argv.includes("--solo-procesar");

function correrNode(script, ...args) {
  return new Promise((resolve, reject) => {
    const proceso = spawn(process.execPath, [path.join(import.meta.dirname, script), ...args], {
      stdio: "inherit",
    });
    proceso.on("close", (codigo) =>
      codigo === 0 ? resolve() : reject(new Error(`${script} salió con ${codigo}`)),
    );
  });
}

await mkdir(CRUDO, { recursive: true });
await mkdir(DIAS, { recursive: true });

/* 1. Descarga ------------------------------------------------------------ */
if (!soloProcesar) {
  const respuesta = await fetch(CKAN);
  if (!respuesta.ok) throw new Error(`CKAN respondió ${respuesta.status}`);
  const paquete = await respuesta.json();
  const recursos = paquete.result.resources.filter((r) => r.format?.toUpperCase() === "ZIP");

  for (const recurso of recursos) {
    const fecha = recurso.last_modified?.slice(0, 10);
    if (!fecha) continue;
    const destino = path.join(CRUDO, `${fecha}.zip`);
    const existente = await stat(destino).catch(() => null);
    if (existente && existente.size > 1_000_000) continue;

    console.log(`↓ ${recurso.name} (${fecha})…`);
    const zip = await fetch(recurso.url);
    if (!zip.ok || !zip.body) {
      console.warn(`  no se pudo descargar (${zip.status}); se sigue con el resto`);
      continue;
    }
    await pipeline(Readable.fromWeb(zip.body), createWriteStream(destino));
  }
}

/* 2. Procesar los días pendientes ---------------------------------------- */
const crudos = (await readdir(CRUDO)).filter((n) => /^\d{4}-\d{2}-\d{2}\.zip$/.test(n));
const procesados = new Set(await readdir(DIAS).catch(() => []));
for (const nombre of crudos.sort()) {
  const fecha = nombre.replace(".zip", "");
  if (procesados.has(`${fecha}.json`)) continue;
  await correrNode("procesar-dia.mjs", fecha);
}

/* 3. Consolidar ----------------------------------------------------------- */
await correrNode("agregar-mensual.mjs");

console.log("\nListo. El sitio usa estos datos cuando RADAR_FUENTE=sepa (ver .env.local).");
