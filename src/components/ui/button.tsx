import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * Botón del sistema.
 *
 * Sin sombras ni degradados: la jerarquía sale del peso del relleno. Todas las
 * variantes llegan a 44 px de alto en su tamaño por defecto, que es el mínimo
 * táctil cómodo, y ninguna elimina el anillo de foco.
 */
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 font-medium transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-[1.05em] [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-azul text-papel hover:bg-azul-claro",
        secondary:
          "border border-linea-fuerte bg-transparent text-tinta hover:border-azul hover:text-azul",
        ghost: "text-tinta-media hover:bg-marfil-hondo hover:text-tinta",
        link: "text-azul underline decoration-linea-fuerte underline-offset-4 hover:decoration-azul",
      },
      size: {
        sm: "min-h-9 rounded-[2px] px-3 text-sm",
        md: "min-h-11 rounded-[2px] px-5 text-[0.9375rem]",
        lg: "min-h-12 rounded-[2px] px-6 text-base",
        /** Sólo para `variant="link"`, que no tiene caja. */
        inline: "min-h-0 p-0 text-inherit",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean };

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

export { buttonVariants };
