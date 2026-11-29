import { Info } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

export function EstimatedProficiency({ value }: { value: number }) {
  const [open, setOpen] = useState(false);
  return <TooltipProvider delayDuration={150}><Tooltip open={open} onOpenChange={setOpen}>
    <span className="inline-flex items-center gap-1">
      Proficiência estimada: {value}/100
      <TooltipTrigger asChild><Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" aria-label="Como a proficiência é estimada" onClick={() => setOpen(!open)}><Info aria-hidden="true" className="h-3.5 w-3.5" /></Button></TooltipTrigger>
    </span>
    <TooltipContent className="max-w-64">Calculada pelos seus acertos. As questões do desafio se ajustam a ela.</TooltipContent>
  </Tooltip></TooltipProvider>;
}