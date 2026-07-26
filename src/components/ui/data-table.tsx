import * as React from "react";
import { ChevronDown, Table2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type Column<T> = {
  key: string;
  header: string;
  /** Alineación. Los números van a la derecha para que las comas se alineen. */
  align?: "left" | "right";
  /** Ancho mínimo, útil para que la primera columna no se corte al hacer scroll. */
  width?: string;
  render: (row: T) => React.ReactNode;
  /** Texto plano para exportar o leer, cuando `render` devuelve marcado. */
  plain?: (row: T) => string;
};

/**
 * Tabla accesible.
 *
 * Es la representación equivalente de cada gráfico del sitio, no un extra.
 * Todo lo que una visualización comunica por posición o color tiene que poder
 * leerse acá en texto. Va dentro de un contenedor con scroll propio, así una
 * tabla ancha nunca hace desbordar la página entera.
 */
export function AccessibleDataTable<T>({
  caption,
  columns,
  rows,
  rowKey,
  className,
  dense = false,
  highlightRow,
}: {
  caption: string;
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  className?: string;
  dense?: boolean;
  /** Marca una fila como destacada (por ejemplo, la provincia seleccionada). */
  highlightRow?: (row: T) => boolean;
}) {
  return (
    <div className={cn("scroll-lateral border-linea border-t", className)}>
      <table className="w-full min-w-[34rem] border-collapse text-left">
        <caption className="solo-lectores">{caption}</caption>
        <thead>
          <tr className="border-linea border-b">
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                style={column.width ? { minWidth: column.width } : undefined}
                className={cn(
                  "text-tinta-suave px-3 py-2.5 text-xs font-medium first:pl-0 last:pr-0",
                  column.align === "right" && "text-right",
                )}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-linea divide-y">
          {rows.map((row) => (
            <tr
              key={rowKey(row)}
              className={cn(
                "hover:bg-marfil-tenue transition-colors",
                highlightRow?.(row) && "bg-azul-tenue/50",
              )}
            >
              {columns.map((column, index) => {
                const Cell = index === 0 ? "th" : "td";
                return (
                  <Cell
                    key={column.key}
                    {...(index === 0 ? { scope: "row" as const } : {})}
                    className={cn(
                      "px-3 first:pl-0 last:pr-0",
                      dense ? "py-2 text-sm" : "py-3 text-[0.9375rem]",
                      index === 0 ? "text-tinta font-medium" : "text-tinta-media",
                      column.align === "right" && "text-right",
                    )}
                  >
                    {column.render(row)}
                  </Cell>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Tabla equivalente de un gráfico, plegada por defecto.
 *
 * Plegada, no oculta: el `<details>` es parte del árbol de accesibilidad y se
 * alcanza con teclado. La visualización queda para quien lee formas, la tabla
 * para quien lee números o usa un lector de pantalla.
 */
export function TableDisclosure({
  label = "Ver los datos en una tabla",
  children,
  className,
  defaultOpen = false,
}: {
  label?: string;
  children: React.ReactNode;
  className?: string;
  defaultOpen?: boolean;
}) {
  return (
    <details className={cn("group border-linea mt-6 border-t pt-4", className)} open={defaultOpen}>
      <summary className="text-tinta-media hover:text-azul marker:content-none inline-flex cursor-pointer list-none items-center gap-2 text-sm font-medium">
        <Table2 aria-hidden className="size-4" strokeWidth={2} />
        {label}
        <ChevronDown
          aria-hidden
          className="size-4 transition-transform duration-200 group-open:rotate-180"
          strokeWidth={2}
        />
      </summary>
      <div className="mt-4">{children}</div>
    </details>
  );
}
