"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { Menu, Radar, X } from "lucide-react";
import { SITE } from "@/data/metadata";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/section";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/explorar", label: "Explorar" },
  { href: "/informes", label: "Informes" },
  { href: "/metodologia", label: "Metodología" },
  { href: "/datos", label: "Descargar datos" },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  // El menú se cierra al elegir un destino, no reaccionando a que la ruta
  // cambió: cerrar desde un efecto encadena un render de más y deja el panel
  // abierto un instante sobre la página nueva.
  const close = () => setOpen(false);

  return (
    <header className="border-linea bg-marfil sticky top-0 z-40 border-b">
      <Container width="ancho">
        <div className="flex h-16 items-center justify-between gap-4">
          <Link
            href="/"
            className="group flex items-center gap-2.5"
            aria-label={`${SITE.name}, inicio`}
          >
            <Radar
              aria-hidden
              className="text-azul size-[22px] shrink-0"
              strokeWidth={1.75}
            />
            <span className="flex flex-col leading-none">
              <span className="font-editorial text-tinta text-[1.0625rem] font-semibold tracking-[-0.01em]">
                {SITE.name}
              </span>
              <span className="text-tinta-suave mt-1 hidden text-[0.6875rem] leading-none sm:block">
                {SITE.centerName}
              </span>
            </span>
          </Link>

          <nav aria-label="Principal" className="hidden items-center gap-1 lg:flex">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(item.href) ? "page" : undefined}
                className={cn(
                  "px-3 py-2 text-[0.9375rem] transition-colors",
                  isActive(item.href)
                    ? "text-azul font-medium"
                    : "text-tinta-media hover:text-tinta",
                )}
              >
                {item.label}
              </Link>
            ))}
            <Button asChild size="sm" className="ml-3">
              <Link href="/explorar">Explorar precios</Link>
            </Button>
          </nav>

          <Dialog.Root open={open} onOpenChange={setOpen}>
            <Dialog.Trigger asChild>
              <button
                className="text-tinta -mr-2 inline-flex size-11 items-center justify-center lg:hidden"
                aria-label="Abrir menú"
              >
                <Menu aria-hidden className="size-5" strokeWidth={2} />
              </button>
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="bg-tinta/25 fixed inset-0 z-50 lg:hidden" />
              <Dialog.Content className="bg-marfil border-linea fixed inset-x-0 top-0 z-50 border-b px-5 pt-4 pb-7 lg:hidden">
                <Dialog.Title className="solo-lectores">Menú de navegación</Dialog.Title>
                <div className="mb-5 flex items-center justify-between">
                  <span className="font-editorial text-tinta text-[1.0625rem] font-semibold">
                    {SITE.name}
                  </span>
                  <Dialog.Close
                    className="text-tinta -mr-2 inline-flex size-11 items-center justify-center"
                    aria-label="Cerrar menú"
                  >
                    <X aria-hidden className="size-5" strokeWidth={2} />
                  </Dialog.Close>
                </div>
                <nav aria-label="Principal" className="flex flex-col">
                  {NAV.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={close}
                      aria-current={isActive(item.href) ? "page" : undefined}
                      className={cn(
                        "border-linea flex min-h-12 items-center border-b text-[1.0625rem]",
                        isActive(item.href) ? "text-azul font-medium" : "text-tinta",
                      )}
                    >
                      {item.label}
                    </Link>
                  ))}
                </nav>
                <Button asChild size="lg" className="mt-6 w-full">
                  <Link href="/explorar" onClick={close}>
                    Explorar precios
                  </Link>
                </Button>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </Container>
    </header>
  );
}
