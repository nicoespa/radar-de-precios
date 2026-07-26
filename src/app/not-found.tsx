import Link from "next/link";
import { Container } from "@/components/ui/section";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <Container width="texto">
      <div className="py-24 text-center">
        <p className="versalita text-tinta-suave text-sm">Error 404</p>
        <h1 className="font-editorial text-tinta mt-4 text-[2rem] leading-tight font-semibold text-balance sm:text-[2.5rem]">
          No encontramos esta página
        </h1>
        <p className="text-tinta-media mx-auto mt-4 max-w-md leading-relaxed text-pretty">
          Puede que el enlace esté mal escrito o que el informe que buscabas todavía no esté
          publicado.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link href="/">Ir al inicio</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/explorar">Explorar precios</Link>
          </Button>
        </div>
      </div>
    </Container>
  );
}
