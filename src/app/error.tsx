"use client";

import { Container } from "@/components/ui/section";
import { DataErrorState } from "@/components/ui/states";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <Container width="texto">
      <div className="py-24">
        <DataErrorState onRetry={reset} />
      </div>
    </Container>
  );
}
