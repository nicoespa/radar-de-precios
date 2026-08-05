/**
 * Canasta provisoria del índice.
 *
 * SEPA no trae una categoría analítica: cada producto llega con una
 * descripción libre en mayúsculas («YERBA MAÑANITA 4 FLEX X 1 KG.»). Esta
 * canasta asigna productos a las 7 categorías del índice por palabras clave
 * sobre la descripción normalizada.
 *
 * ⚠️ PROVISORIA. La canasta oficial —qué productos son comparables y cómo se
 * agrupan— es una definición metodológica pendiente del Centro (ver
 * PRODUCT.md). Esta versión toma los productos que las categorías declaran
 * como ejemplos en `src/data/categories.ts`, con patrones conservadores:
 * ante la duda, el producto queda afuera. Los ids replican los de
 * `src/data/categories.ts` y tienen que mantenerse sincronizados a mano.
 */

/** Quita acentos, pasa a minúsculas y colapsa espacios. */
export function normalizarDescripcion(texto) {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Reglas por categoría. `incluye` son alternativas (alcanza una); si algún
 * patrón de `excluye` matchea, el producto se descarta aunque incluya.
 */
export const CANASTA = [
  {
    categoryId: "panificados",
    incluye: [/\blactal\b/, /\bgalletitas?\b/, /\bpan rallado\b/, /\bfacturas?\b/, /\btostadas?\b/],
    excluye: [/\bharina\b/],
  },
  {
    categoryId: "higiene-y-limpieza",
    incluye: [/\bdetergente\b/, /\bshampoo\b/, /\bchampu\b/, /\blavandina\b/, /\bpapel higienico\b/, /\bjabon\b/],
    excluye: [],
  },
  {
    categoryId: "almacen",
    incluye: [/\barroz\b/, /\bfideos?\b/, /\baceite\b/, /\bazucar\b/, /\byerba\b/],
    excluye: [/\baceituna/, /\bcon arroz\b/, /\bde arroz\b/, /galletita/],
  },
  {
    categoryId: "bebidas",
    incluye: [/\bgaseosa\b/, /\bagua mineral\b/, /\bagua saborizada\b/, /\bcerveza\b/, /\bvino\b/, /\bjugo\b/],
    excluye: [/\bvinagre\b/, /\bjugoso/],
  },
  {
    categoryId: "lacteos",
    incluye: [/\bleche\b/, /\byogur\b/, /\byoghurt\b/, /\bqueso\b/, /\bmanteca\b/],
    excluye: [/dulce de leche\b/, /\bde mani\b/, /\bchocolate\b/, /\bgalletita/, /\balfajor/, /\bsabor queso\b/],
  },
  {
    categoryId: "carnes",
    incluye: [/\basado\b/, /\bnalga\b/, /\bpollo\b/, /\bjamon\b/, /\bcarne picada\b/, /\bmilanesa\b/],
    excluye: [/\bcaldo\b/, /\bsopa\b/, /\bsnack/, /\bempanada/, /\bsabor\b/, /\bpate\b/, /\balimento\b/, /\bgato\b/, /\bperro\b/],
  },
  {
    categoryId: "frutas-y-verduras",
    incluye: [/\bbananas?\b/, /\bpapas?\b/, /\btomates?\b/, /\bmanzanas?\b/, /\bcebollas?\b/, /\bzanahorias?\b/],
    excluye: [
      /\bfritas?\b/, /\bpure\b/, /\btriturad/, /\bpelad/, /\bsalsa\b/, /\bextracto\b/, /\bjugo\b/,
      /\bpapel\b/, /\bsabor\b/, /\bchips?\b/, /\ben lata\b/, /\bal natural\b/, /\bsnack/, /\bdeshidratad/,
    ],
  },
];

/**
 * Clasifica una descripción de SEPA en una categoría del índice.
 * Devuelve el `categoryId` o `null` si el producto no pertenece a la canasta.
 */
export function clasificar(descripcion) {
  const texto = normalizarDescripcion(descripcion ?? "");
  if (!texto) return null;
  for (const regla of CANASTA) {
    if (regla.incluye.some((p) => p.test(texto))) {
      if (!regla.excluye.some((p) => p.test(texto))) return regla.categoryId;
    }
  }
  return null;
}
