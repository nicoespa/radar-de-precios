/**
 * Procesa un volcado diario de SEPA ya descargado y produce el agregado del
 * día por provincia × categoría en `data/procesado/dias/<fecha>.json`.
 *
 * Uso: node scripts/sepa/procesar-dia.mjs 2026-08-04
 *
 * El ZIP diario contiene un ZIP por comercio con `comercio.csv`,
 * `sucursales.csv` y `productos.csv` (formato en docs/FUENTE-SEPA.md). Se
 * procesa en streaming: nada del volcado completo se carga en memoria.
 */
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { mkdtemp, mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { filasSepa, precioNumerico } from "./lib/parseo.mjs";
import { clasificar } from "./lib/canasta.mjs";
import { provinciaIndec } from "./lib/provincias.mjs";
import {
  MIN_PRODUCTOS,
  coeficienteVariacion,
  media,
  redondear1,
  sinAtipicos,
} from "./lib/estadistica.mjs";

const RAIZ = path.join(import.meta.dirname, "..", "..");
const CRUDO = path.join(RAIZ, "data", "sepa-crudo");
const SALIDA = path.join(RAIZ, "data", "procesado", "dias");

function correr(comando, args) {
  return new Promise((resolve, reject) => {
    const proceso = spawn(comando, args, { stdio: ["ignore", "ignore", "inherit"] });
    proceso.on("close", (codigo) =>
      codigo === 0 ? resolve() : reject(new Error(`${comando} salió con ${codigo}`)),
    );
  });
}

/** Itera las filas de un CSV adentro de un ZIP, sin extraerlo a disco. */
async function* filasDeZip(zip, archivo, estadisticas) {
  const proceso = spawn("unzip", ["-p", zip, archivo], { stdio: ["ignore", "pipe", "ignore"] });
  const lineas = createInterface({ input: proceso.stdout, crlfDelay: Infinity });
  yield* filasSepa(lineas, estadisticas);
}

async function procesarDia(fecha) {
  const zipDia = path.join(CRUDO, `${fecha}.zip`);
  const temporal = await mkdtemp(path.join(tmpdir(), "sepa-"));
  const inicio = Date.now();

  try {
    await correr("unzip", ["-o", "-q", zipDia, "-d", temporal]);

    // Los ZIP internos pueden estar en la raíz o dentro de una carpeta con la fecha.
    const internos = [];
    for (const entrada of await readdir(temporal, { recursive: true })) {
      if (entrada.endsWith(".zip")) internos.push(path.join(temporal, entrada));
    }
    if (internos.length === 0) throw new Error(`${zipDia} no contiene paquetes de comercios`);

    /**
     * celdas: provincia|categoría → {
     *   productos: Map<ean, Map<bandera, { suma, n }>>,
     *   sucursales: Set, observaciones
     * }
     */
    const celdas = new Map();
    const estadisticas = { descartadas: 0, sinProvincia: 0, sinPrecio: 0, filas: 0, enCanasta: 0 };

    for (const interno of internos) {
      // sucursal → provincia INDEC. El id de sucursal sólo es único dentro
      // del comercio, así que la clave incluye comercio y bandera.
      const provinciaDeSucursal = new Map();
      for await (const fila of filasDeZip(interno, "sucursales.csv", estadisticas)) {
        const provincia = provinciaIndec(fila.sucursales_provincia);
        if (!provincia) {
          estadisticas.sinProvincia++;
          continue;
        }
        provinciaDeSucursal.set(
          `${fila.id_comercio}|${fila.id_bandera}|${fila.id_sucursal}`,
          provincia,
        );
      }

      for await (const fila of filasDeZip(interno, "productos.csv", estadisticas)) {
        estadisticas.filas++;
        // Sólo códigos EAN estándar: los códigos internos de cada comercio
        // no son comparables entre comercios (Anexo II, id_producto).
        if (fila.productos_ean !== "1") continue;
        const categoria = clasificar(fila.productos_descripcion);
        if (!categoria) continue;
        const provincia = provinciaDeSucursal.get(
          `${fila.id_comercio}|${fila.id_bandera}|${fila.id_sucursal}`,
        );
        if (!provincia) continue;
        const precio = precioNumerico(fila.productos_precio_lista);
        if (precio === null) {
          estadisticas.sinPrecio++;
          continue;
        }

        estadisticas.enCanasta++;
        const claveCelda = `${provincia}|${categoria}`;
        let celda = celdas.get(claveCelda);
        if (!celda) {
          celda = { productos: new Map(), sucursales: new Set(), observaciones: 0 };
          celdas.set(claveCelda, celda);
        }
        celda.observaciones++;
        celda.sucursales.add(`${fila.id_comercio}|${fila.id_bandera}|${fila.id_sucursal}`);

        let banderas = celda.productos.get(fila.id_producto);
        if (!banderas) {
          banderas = new Map();
          celda.productos.set(fila.id_producto, banderas);
        }
        const claveBandera = `${fila.id_comercio}|${fila.id_bandera}`;
        const acumulado = banderas.get(claveBandera) ?? { suma: 0, n: 0 };
        acumulado.suma += precio;
        acumulado.n++;
        banderas.set(claveBandera, acumulado);
      }
    }

    // Precio medio provincial por producto, para el nivel relativo de precios.
    const preciosPorProducto = new Map(); // categoría|ean → Map<provincia, medio>

    const filasSalida = [];
    for (const [clave, celda] of celdas) {
      const [provinceId, categoryId] = clave.split("|");
      const cvs = [];
      for (const [ean, banderas] of celda.productos) {
        const medios = [...banderas.values()].map((b) => b.suma / b.n);
        const cv = coeficienteVariacion(medios);
        if (Number.isFinite(cv)) cvs.push(cv);
        const limpios = sinAtipicos(medios);
        if (limpios.length > 0) {
          const claveProducto = `${categoryId}|${ean}`;
          let porProvincia = preciosPorProducto.get(claveProducto);
          if (!porProvincia) {
            porProvincia = new Map();
            preciosPorProducto.set(claveProducto, porProvincia);
          }
          porProvincia.set(provinceId, media(limpios));
        }
      }

      filasSalida.push({
        provinceId,
        categoryId,
        dispersion: cvs.length >= MIN_PRODUCTOS ? redondear1(media(cvs)) : null,
        productos: cvs.length,
        sucursales: celda.sucursales.size,
        observaciones: celda.observaciones,
      });
    }

    // Nivel relativo de precios: promedio, por celda, del precio provincial de
    // cada producto contra la media de las provincias donde ese producto está
    // (base 100). Sólo productos presentes en 5 o más provincias.
    const nivelPorCelda = new Map();
    for (const [claveProducto, porProvincia] of preciosPorProducto) {
      if (porProvincia.size < 5) continue;
      const categoria = claveProducto.split("|")[0];
      const nacional = media([...porProvincia.values()]);
      if (!(nacional > 0)) continue;
      for (const [provincia, medio] of porProvincia) {
        const clave = `${provincia}|${categoria}`;
        const lista = nivelPorCelda.get(clave) ?? [];
        lista.push((medio / nacional) * 100);
        nivelPorCelda.set(clave, lista);
      }
    }
    for (const fila of filasSalida) {
      const relativos = nivelPorCelda.get(`${fila.provinceId}|${fila.categoryId}`) ?? [];
      fila.nivelPrecios = relativos.length >= MIN_PRODUCTOS ? redondear1(media(relativos)) : null;
    }

    await mkdir(SALIDA, { recursive: true });
    const salida = {
      fecha,
      generadoEl: new Date().toISOString(),
      estadisticas,
      celdas: filasSalida,
    };
    await writeFile(path.join(SALIDA, `${fecha}.json`), JSON.stringify(salida, null, 1));

    const segundos = ((Date.now() - inicio) / 1000).toFixed(0);
    console.log(
      `✔ ${fecha}: ${estadisticas.filas.toLocaleString("es-AR")} filas leídas, ` +
        `${estadisticas.enCanasta.toLocaleString("es-AR")} en canasta, ` +
        `${filasSalida.filter((f) => f.dispersion !== null).length} celdas con valor (${segundos}s)`,
    );
  } finally {
    await rm(temporal, { recursive: true, force: true });
  }
}

const fecha = process.argv[2];
if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha ?? "")) {
  console.error("Uso: node scripts/sepa/procesar-dia.mjs AAAA-MM-DD");
  process.exit(1);
}
await procesarDia(fecha);
