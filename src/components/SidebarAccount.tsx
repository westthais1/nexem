import { ChevronDown, LogOut, Sparkles, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StreakFlame } from "@/components/StreakFlame";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type Props = {
  user: { name: string; email: string };
  streak: number;
  isPremium: boolean;
  onUpgrade: () => void;
  onProfile: () => void;
  onLogout: () => void;
};

/** Presentation only: account values and actions come from the root shell. */
export function SidebarAccount({ user, streak, isPremium, onUpgrade, onProfile, onLogout }: Props) {
  const initials = user.name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "?";

  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-primary/25 bg-primary/5 p-3">
        <p className="flex items-center gap-2 text-sm font-semibold text-sidebar-foreground">
          <Sparkles aria-hidden="true" className="h-4 w-4 text-primary" />
          Nexem Pro
        </p>
        <p className="mt-1 whitespace-nowrap text-[11px] leading-4 text-sidebar-foreground/80">
          Todas as etapas + Nex ilimitado
        </p>
        <Button variant="default" size="sm" className="mt-2 w-full" onClick={onUpgrade}>
          {isPremium ? "Meu Nexem Pro" : "Conhecer Nexem Pro"}
        </Button>
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" aria-label={`Menu de ${user.name}`} className="grid h-auto w-full grid-cols-[minmax(0,1fr)_auto] gap-2 px-1 py-2 text-left">
            <span className="flex min-w-0 items-center gap-2">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                {initials}
              </span>
              <span className="min-w-0">
                <span className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1.5">
                  <span className="truncate text-sm font-medium text-sidebar-foreground">{user.name}</span>
                  <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold tabular-nums text-sidebar-foreground" aria-label={`${streak} dias de sequência`}>
                    <StreakFlame days={streak} className="h-3.5 w-3.5" />
                    {streak}
                  </span>
                </span>
                <span className="block truncate text-xs text-muted-foreground">{user.email}</span>
              </span>
            </span>
            <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="start" className="w-56">
          <DropdownMenuItem onSelect={onProfile}><UserRound aria-hidden="true" />Editar meu perfil</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={onLogout}><LogOut aria-hidden="true" />Sair</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}