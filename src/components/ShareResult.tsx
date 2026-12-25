import { useState } from "react";
import { Check, Share2 } from "lucide-react";

import { Button } from "@/components/ui/button";

/** Abre o compartilhamento do aparelho; onde não existe, copia o texto. */
export function ShareResult({ text }: { text: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  async function share() {
    try {
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ text });
        return;
      }
      await navigator.clipboard.writeText(text);
      setState("copied");
      setTimeout(() => setState("idle"), 2500);
    } catch (e) {
      // Fechar a janela de compartilhamento não é erro.
      if (!(e instanceof DOMException && e.name === "AbortError")) setState("failed");
    }
  }
  return (
    <div className="flex flex-col items-center gap-2">
      <Button variant="outline" onClick={() => void share()}>
        {state === "copied" ? <Check /> : <Share2 />}
        {state === "copied" ? "Resultado copiado" : "Compartilhar resultado"}
      </Button>
      <p role="status" className="text-xs text-muted-foreground">
        {state === "failed" ? "Não foi possível compartilhar neste navegador." : ""}
      </p>
    </div>
  );
}
