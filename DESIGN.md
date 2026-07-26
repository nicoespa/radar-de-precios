# DESIGN.md — Radar de Precios

Sistema visual, documentado desde lo que quedó construido.

---

## Tesis

**Un informe económico que se puede tocar.** Superficie de papel, tinta cálida, filetes de un
píxel y cifras grandes en una serif argentina. Rechaza el arreglo que la categoría ya tiene
resuelto: la grilla de tarjetas con sombra, la fila de KPIs de colores y el fondo oscuro con
acento neón.

La jerarquía se construye con espacio, escala tipográfica y líneas. No hay una sola sombra en
todo el sitio.

## Mundo propio

Marfil de papel de informe, tinta casi negra pero cálida, un azul de tinta institucional que
sostiene la navegación, y una rampa ámbar que carga todo el peso del dato. Los rótulos de
sección van en versalitas reales. Las cifras destacadas son grandes y en serif; el resto de los
números, tabulares y con cero barrado.

Con todo el contenido borrado, la página seguiría reconociéndose por tres cosas: el marfil, los
filetes y la escala de la cifra.

---

## Color

Los tokens viven en `@theme` dentro de `src/app/globals.css`. Todos los pares texto/fondo
superan WCAG 2.2 AA.

### Superficies

| Token | Valor | Uso |
|---|---|---|
| `--color-marfil` | `#faf7f0` | Fondo de página |
| `--color-marfil-tenue` | `#f6f2e9` | Secciones y bloques de apoyo |
| `--color-marfil-hondo` | `#f1ebdf` | Pistas de barras, esqueletos, sin dato |
| `--color-papel` | `#ffffff` | Popover, texto sobre relleno oscuro |

### Filetes

| Token | Valor | Uso |
|---|---|---|
| `--color-linea` | `#e3dccd` | Separación estructural. **El recurso principal del sistema.** |
| `--color-linea-fuerte` | `#c9bfa9` | Bordes de control, ejes |

### Tinta

| Token | Valor | Contraste sobre marfil |
|---|---|---|
| `--color-tinta` | `#191510` | 16,98:1 |
| `--color-tinta-media` | `#5a5243` | 7,21:1 |
| `--color-tinta-suave` | `#6d6555` | 5,39:1 |

### Institucional y datos

| Token | Valor | Contraste | Uso |
|---|---|---|---|
| `--color-azul` | `#12395b` | 11,14:1 | Navegación, acción primaria, foco |
| `--color-azul-claro` | `#2c6288` | 6,12:1 | Hover de la acción primaria |
| `--color-turquesa` | `#1f7a87` | 4,68:1 | Serie de provincia, extremo bajo de la divergente |
| `--color-ambar` | `#a55c0b` | 4,75:1 | Oportunidad, serie de categoría, avisos |
| `--color-ambar-medio` | `#ce8734` | — | Bordes de chip |
| `--color-ambar-tenue` | `#f6e7cd` | — | Fondo de chip y de aviso |

### Rampa secuencial — dispersión

`#f5efe2` → `#efd8a2` → `#e2b36c` → `#ce8734` → `#ac5f19` → `#7f3d0d`

Monótona en luminancia: sobrevive a la impresión en blanco y negro y a los tres tipos de
daltonismo más frecuentes. El contraste entre escalones contiguos va de 1,22 a 1,71. Los
escalones 0–3 llevan texto en tinta; los 4–5, en blanco.

### Rampa divergente — diferencia contra una referencia

`#0f6b78` · `#5799a1` · `#a9c6c8` · `#ede6d8` · `#ebc88c` · `#d2953b` · `#a85f10`

Turquesa ↔ ámbar. El par azul/naranja es el que mejor se sostiene con visión del color
atípica. Simétrica alrededor del centro, para no sugerir que apartarse hacia arriba es distinto
de apartarse hacia abajo.

### Reglas de color

1. **No se usa verde/rojo.** Comunica «bueno/malo» y este índice no mide nada bueno ni malo.
2. **El color nunca es el único portador de significado.** Los niveles suman texto y barritas,
   las series suman tipo de trazo, las áreas sin dato usan trama diagonal.
3. **La misma escala para el mismo indicador** en todas las secciones.
4. `tests/scales.test.ts` verifica monotonía, contraste entre escalones y AA del texto sobre
   relleno.

---

## Tipografía

**Alegreya** (Huerta Tipográfica, Argentina) — `--font-editorial`.
Titulares, cifras destacadas y rótulos en versalitas. Aporta `smcp` real.

**Archivo** (Omnibus-Type, Buenos Aires) — `--font-texto`.
Interfaz, cuerpo y **todos los números**. Aporta `tnum`, `lnum` y `zero`.

Las dos son de diseño argentino. Es la respuesta al pedido de «argentino sin clichés»: la
argentinidad está en la tipografía y en los datos, no en la escarapela.

### Escala

| Rol | Tamaño | Familia | Rasgos |
|---|---|---|---|
| Título de portada | 2,5 → 4rem | Alegreya 600 | `tracking-[-0.025em]`, `text-balance` |
| Título de sección | 1,75 → 2,25rem | Alegreya 600 | `tracking-[-0.015em]` |
| Cifra destacada | 3,25 → 4rem | Alegreya 600 | `tracking-[-0.03em]`, `tabular` |
| Cifra media | 1,875 → 2,75rem | Alegreya 600 | `tabular` |
| Bajada | 1,0625 → 1,25rem | Archivo 400 | `leading-relaxed`, `text-pretty` |
| Cuerpo | 1,0625rem | Archivo 400 | `leading-[1.7]` |
| Interfaz | 0,875 → 0,9375rem | Archivo 400/500 | |
| Rótulo de sección | 0,875rem | Alegreya versalitas | `letter-spacing: 0.09em` |
| Nota al pie | 0,6875 → 0,75rem | Archivo 400 | |

### Números

La clase `.tabular` aplica `tnum lnum zero` y se usa en toda tabla, gráfico y cifra. Sin eso,
una columna de porcentajes baila de fila en fila.

**Formato local, siempre:** `3,8%` nunca `3.8%`; miles con punto; «1,3 puntos porcentuales» al
comparar dos porcentajes.

---

## Ritmo y composición

- **Contenedores:** `ancho` 85rem · `normal` 72rem · `texto` 42rem. Uno solo por página, la
  variación la da el espacio.
- **Espaciado de sección:** `py-14` en teléfono, `py-20` desde `sm`.
- **Filete superior** en cada sección. Es la separación; no hay tarjetas.
- **Más aire arriba de un título que abajo**, en toda la escala.
- **Medida de lectura:** máximo 42rem para texto corrido.

### Grillas características

| Sección | Composición |
|---|---|
| Hero | `1.25fr / 1fr` — titular y visualización real de las 7 categorías |
| Hallazgos | `1.15fr / 1fr` — uno grande, dos apilados con filete |
| Mapa | `23rem / max 30rem` — mapa fijo, leyenda y panel al lado |
| Ranking | `2rem / 11.5rem / 1fr / 8.5rem` — posición, nombre, barra, valor |
| Comparador | 3 columnas iguales |

---

## Componentes

| Componente | Rasgo |
|---|---|
| `Button` | Sin sombra ni redondeo. `primary` relleno azul, `secondary` filete, `ghost`, `link`. Mínimo 44 px de alto. |
| `LevelBadge` | Color + texto + tres barritas. Nunca sólo color. |
| `ChangeIndicator` | Flecha + signo + `pp`. Ámbar sube, turquesa baja, gris estable. Texto para lectores siempre. |
| `DemoBadge` | Chip ámbar con matraz. Aparece donde hay cifras simuladas. |
| `Explica` | Popover, no tooltip: se abre con clic o Enter, cierra con Escape. Cada enlace nombra su término. |
| `Section` | Filete + rótulo en versalitas + título + bajada. |
| `AccessibleDataTable` | `<caption>` para lectores, `<th scope>` en fila y columna, contenedor con scroll propio. |
| `TableDisclosure` | `<details>` nativo. Plegado, no oculto. |
| Estados | Cada uno dice qué pasó, por qué y qué hacer. Nunca un ícono con la palabra «Error». |

---

## Movimiento

Funcional y acotado:

- Barras del ranking: `width` 500 ms `ease-out`.
- Cambios de color y de estado: 150 ms.
- Panel de filtros durante una transición: `opacity-60`, manteniendo visible el resultado
  anterior en lugar de vaciar la pantalla.
- Chevron del `<details>`: rotación 200 ms.

`prefers-reduced-motion: reduce` desactiva todo, incluido el scroll suave.

---

## Foco

Anillo único: `2px solid var(--color-azul)`, `offset 2px`. Nunca se elimina sin reemplazo.

Sobre los rellenos oscuros del mapa el azul se pierde, así que `.foco-sobre-color` lo dobla con
un halo blanco por fuera.

---

## Prohibiciones del sistema

Sombras · degradados de relleno · glassmorphism · desenfoque de fondo · tarjetas flotantes ·
colores neón · verde/rojo como código de resultado · gráficos decorativos · ilustración
genérica · estética de panel de administración · información importante detrás de un hover.
