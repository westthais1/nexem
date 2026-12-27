import type { ErrorComponentProps } from "@tanstack/react-router";
import { Home, Flame, NotebookPen, GraduationCap, BarChart3, ClipboardList, PenLine, FolderOpen, ScanSearch, UserRound, type LucideIcon } from "lucide-react";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  useNavigate,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { XpCelebration } from "@/components/XpCelebration";
import { StatPills } from "@/components/StatPills";
import { StudentOnboarding } from "@/components/StudentOnboarding";
import { Button } from "@/components/ui/button";
import { SidebarAccount } from "@/components/SidebarAccount";
import { useMistakeCounts } from "@/hooks/use-mistakes";
import { NAV_GROUPS, groupOfPath, type NavGroup } from "@/lib/nav";
import { APP_VERSION, SITE_URL } from "@/lib/site";
import { useXp } from "@/hooks/use-xp";
import { ensureProfile } from "@/lib/profile";
import { fetchStudentProfile, type StudentProfile } from "@/lib/student-profile";
import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import nexemLogo from "@/assets/nexem-logo.png.asset.json";
import { supabase } from "@/integrations/supabase/client";
import { SubscriptionProvider, useSubscription } from '@/hooks/use-subscription';
import { PremiumGate } from '@/components/PremiumGate';

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Página não encontrada</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          A página que você procura não existe ou foi movida.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Voltar ao início
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Esta página não carregou
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Algo deu errado. Tente recarregar ou volte para o início.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Tentar novamente
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-lg border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Voltar ao início
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "Nexem — Seu tutor de IA para o ENEM" },
      {
        name: "description",
        content: "Tutor de inteligência artificial para estudantes do ENEM: simulados, redação inteligente e estatísticas de progresso.",
      },
      { name: "author", content: "Nexem" },
      { property: "og:title", content: "Nexem — Seu tutor de IA para o ENEM" },
      {
        property: "og:description",
        content: "Simulados, redação inteligente e estatísticas de progresso para o ENEM com inteligência artificial.",
      },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "Nexem" },
      { property: "og:locale", content: "pt_BR" },
      { property: "og:image", content: `${SITE_URL}/og.png` },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "Nexem: 15 minutos por dia para o ENEM" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: `${SITE_URL}/og.png` },
      { name: "theme-color", content: "#005b4e" },
    ],
    links: [
      {
        rel: "preconnect",
        href: "https://fonts.googleapis.com",
      },
      {
        rel: "preconnect",
        href: "https://fonts.gstatic.com",
        crossOrigin: "anonymous",
      },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700;12..96,800&family=Space+Grotesk:wght@500;600;700&display=swap",
      },
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
      { rel: "apple-touch-icon", href: "/icon-192.png" },
      { rel: "manifest", href: "/manifest.webmanifest" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <HeadContent />
      </head>
      <body>{children}<Scripts /></body>
    </html>
  );
}

const GROUP_ICONS: Record<NavGroup["id"], LucideIcon> = {
  inicio: Home,
  desafio: Flame,
  praticar: GraduationCap,
  revisar: NotebookPen,
  progresso: BarChart3,
};

const PAGE_ICONS: Partial<Record<NavGroup["pages"][number]["to"], LucideIcon>> = {
  "/simulado": GraduationCap,
  "/full-simulado": ClipboardList,
  "/redacao": PenLine,
  "/erros": NotebookPen,
  "/materiais": FolderOpen,
  "/estatisticas": BarChart3,
  "/perfil": UserRound,
  "/raio-x": ScanSearch,
};

function useNavGroup() {
  return useRouterState({ select: (s) => groupOfPath(s.location.pathname)?.id ?? null });
}

/** Páginas do grupo aberto no menu. Some quando o grupo tem uma página só. */
function SectionTabs() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const group = groupOfPath(pathname);
  if (!group || group.pages.length < 2) return null;
  return (
    <nav aria-label={group.label} className="border-b border-border bg-card px-3 py-3 sm:px-6 md:px-10">
      <div className="flex gap-2 sm:gap-3">
        {group.pages.map((page) => {
          const Icon = PAGE_ICONS[page.to];
          return (
            <Link
              key={page.to}
              to={page.to}
              className="relative flex min-h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-2xl border-2 border-primary/25 bg-background px-2 py-2 text-center text-xs font-semibold leading-tight text-foreground transition-colors hover:border-primary hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 aria-[current=page]:border-primary aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground sm:flex-row sm:gap-2.5 sm:px-4 sm:text-base md:max-w-64"
            >
              {Icon && <Icon aria-hidden="true" className="h-5 w-5 shrink-0 sm:h-6 sm:w-6" />}
              {page.label}
              {page.to === "/erros" && <DueBadge className="absolute right-1.5 top-1.5 sm:static" />}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

function DueBadge({ className }: { className?: string }) {
  const counts = useMistakeCounts().data;
  const due = (counts?.hoje ?? 0) + (counts?.cartoes ?? 0);
  if (!due) return null;
  return (
    <span className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-highlight px-1.5 text-xs font-bold tabular-nums text-highlight-foreground ${className ?? ""}`}>
      {due > 99 ? "99+" : due}
      <span className="sr-only"> para revisar hoje</span>
    </span>
  );
}

function MobileTabs() {
  const active = useNavGroup();
  return (
    <nav aria-label="Atalhos" className="z-30 grid shrink-0 grid-cols-5 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden">
      {NAV_GROUPS.map((group) => {
        const Icon = GROUP_ICONS[group.id];
        return (
          <Link
            key={group.id}
            to={group.pages[0].to}
            data-active={active === group.id}
            className="relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring data-[active=true]:font-semibold data-[active=true]:text-primary"
          >
            <Icon aria-hidden="true" className="h-5 w-5" />
            {group.short}
            {group.id === "revisar" && <DueBadge className="absolute left-1/2 top-1 ml-2.5 h-4 min-w-4 px-1 text-[10px]" />}
          </Link>
        );
      })}
    </nav>
  );
}

function Sidebar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const active = useNavGroup();
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMobileOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  return (
    <>
      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex w-full shrink-0 items-center justify-between border-b border-sidebar-border bg-sidebar/90 px-4 py-3 backdrop-blur md:hidden">
        <Brand />
        <button
          aria-label="Abrir menu"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((v) => !v)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-sidebar-foreground hover:bg-sidebar-accent"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
      </div>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-foreground/35 backdrop-blur-sm md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-dvh max-h-dvh w-72 flex-col overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [@media(min-height:700px)]:overflow-y-visible border-r border-sidebar-border bg-sidebar transition-[transform,visibility] duration-300 md:visible md:h-screen md:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "invisible -translate-x-full"
        } md:sticky md:top-0 md:z-0`}
      >
        <div className="flex shrink-0 items-center justify-between px-5 py-4">
          <Brand />
          <button
            aria-label="Fechar menu"
            onClick={() => setMobileOpen(false)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-sidebar-foreground hover:bg-sidebar-accent md:hidden"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <nav className="flex-1 shrink-0 space-y-0.5 px-3 pb-2">
          {NAV_GROUPS.map((group) => {
            const Icon = GROUP_ICONS[group.id];
            return (
              <Link
                key={group.id}
                to={group.pages[0].to}
                onClick={() => setMobileOpen(false)}
                data-active={active === group.id}
                className="group flex min-h-11 min-w-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground data-[active=true]:bg-sidebar-accent data-[active=true]:text-sidebar-foreground"
              >
                <Icon className="h-5 w-5 shrink-0 text-muted-foreground transition-colors group-hover:text-sidebar-foreground group-data-[active=true]:text-primary" />
                <span className="min-w-0">{group.label}</span>
                {group.id === "revisar" && <DueBadge className="ml-auto" />}
              </Link>
            );
          })}
        </nav>

        <div className="shrink-0 border-t border-sidebar-border bg-sidebar p-3">
          <UserMenu />
        </div>
      </aside>
    </>
  );
}

function Brand() {
  return (
    <Link to="/" className="flex items-center">
      <img
        src={nexemLogo.url}
        alt="nexem"
        className="h-7 w-auto"
      />
    </Link>
  );
}

function UserMenu() {
  const { isPremium, openUpgrade } = useSubscription();
  const { streak } = useXp();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [user, setUser] = useState<{ email: string; name: string } | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const u = data.session?.user;
      if (u) setUser({ email: u.email ?? "", name: nameOf(u) });
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user;
      if (u) setUser({ email: u.email ?? "", name: nameOf(u) });
      else setUser(null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  async function handleLogout() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    setUser(null);
    navigate({ to: "/landing", replace: true });
  }

  if (!user) return null;

  return (
    <SidebarAccount
      user={user}
      streak={streak}
      isPremium={isPremium}
      onUpgrade={openUpgrade}
      onProfile={() => navigate({ to: "/perfil" })}
      onLogout={() => { void handleLogout(); }}
    />
  );
}

function nameOf(user: { email?: string; user_metadata?: Record<string, unknown> | null }): string {
  const meta = user.user_metadata;
  const full = (meta?.["full_name"] ?? meta?.["name"]) as string | undefined;
  return full?.trim() || (user.email ?? "").split("@")[0] || "Estudante";
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isLanding =
    pathname.startsWith("/landing") ||
    pathname.startsWith("/entenda-tri") ||
    pathname.startsWith("/guia-enem") ||
    pathname.startsWith("/perguntas-frequentes") ||
    pathname.startsWith("/nexem-pro");
  const [onboardingProfile, setOnboardingProfile] = useState<StudentProfile | null>(null);
  const [profileReady, setProfileReady] = useState(false);
  const [profileError, setProfileError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [subscriptionUserId, setSubscriptionUserId] = useState<string | null>(null);
  const checkedUserId = useRef<string | null>(null);

  useEffect(() => {
    if (isLanding) return;

    let active = true;
    setProfileReady(false);
    setProfileError(false);

    // Revalidate the stored account before deciding that the visitor is signed out.
    supabase.auth.getUser().then(async ({ data, error }) => {
      if (!active) return;
      if (error || !data.user) { navigate({ to: "/landing", replace: true }); return; }
      checkedUserId.current = data.user.id;
      setSubscriptionUserId(data.user.id);
      await ensureProfile(data.user);
      const profile = await fetchStudentProfile(data.user.id);
      if (!active) return;
      setOnboardingProfile(profile.completed ? null : profile);
      setProfileReady(true);
    }).catch(() => { if (active) setProfileError(true); });

    // Redirect to landing on sign-out.
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        checkedUserId.current = null;
        setSubscriptionUserId(null);
        setOnboardingProfile(null);
        setProfileReady(false);
        navigate({ to: "/landing", replace: true });
      }
      // Supabase also emits SIGNED_IN when a tab regains focus. Only reload the
      // gate when a different account signs in, otherwise in-progress work
      // (simulados, redações) would be unmounted and lost.
      if (event === "SIGNED_IN" && session?.user && session.user.id !== checkedUserId.current) {
        setRetry((value) => value + 1);
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [isLanding, navigate, retry]);

  if (!isLanding && !profileReady) return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-background px-6 text-center">
      <img src={nexemLogo.url} alt="nexem" className="h-8 w-auto" />
      <p role={profileError ? "alert" : "status"} className="text-muted-foreground">{profileError ? "Não conseguimos carregar seu perfil." : "Preparando sua jornada…"}</p>
      {profileError && <Button onClick={() => setRetry((value) => value + 1)}>Tenta de novo</Button>}
    </main>
  );

  if (!isLanding && onboardingProfile) return <StudentOnboarding key={onboardingProfile.userId} profile={onboardingProfile} onComplete={() => {
    setOnboardingProfile(null);
    navigate({ to: "/", replace: true });
  }} />;

  return (
    <QueryClientProvider client={queryClient}>
      <SubscriptionProvider userId={isLanding ? null : subscriptionUserId}>
      <div className={`flex flex-col bg-background md:flex-row ${isLanding ? 'min-h-screen' : 'h-dvh overflow-hidden'}`}>
        {!isLanding && <Sidebar />}
        <div className="flex w-full min-h-0 min-w-0 flex-1 flex-col md:w-auto">
          {!isLanding && <StatPills className="relative z-30 border-b border-border bg-background px-4 py-2 sm:px-6 md:px-10 md:py-3" />}
          <div className={isLanding ? undefined : 'min-h-0 flex-1 overflow-y-auto'}>
            {!isLanding && <SectionTabs />}
            {pathname.startsWith('/prova') ? <PremiumGate><Outlet /></PremiumGate> : <Outlet />}
            {!isLanding && <Footer />}
          </div>
          {!isLanding && <MobileTabs />}
        </div>
      </div>
      <XpCelebration />
      </SubscriptionProvider>
    </QueryClientProvider>
  );
}

function Footer() {
  return (
    <footer className="border-t border-border bg-background px-6 py-8">
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-3">
        <img
          src={nexemLogo.url}
          alt="nexem"
          className="h-7 w-auto opacity-80"
        />
        <p className="text-center text-xs text-muted-foreground">
          Nexem — Estudo adaptativo para o ENEM. Pratique no seu ritmo e evolua todos os dias.
          <span className="mt-1 block">Versão {APP_VERSION}</span>
        </p>
      </div>
    </footer>
  );
}

