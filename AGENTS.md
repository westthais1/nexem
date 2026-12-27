<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep `/landing?preview=true` accessible without session redirects so signed-in users can review the public presentation without logging out; normal landing visits retain onboarding redirects.
- Study calendar sessions and topic mastery are account-owned persistent records; the shared deterministic planner is the only scheduling policy, atomic database functions replace planned sessions, and managed weekly callbacks use cron authentication. AI may explain but never decide the plan; legacy subject evidence must not be presented as measured topic accuracy.
- Material achievement paths store generated subject levels and final exam questions inside the existing path JSON and owner-scoped quiz attempts inside step_status; shared browser-safe grading keeps progression and analytics consistent without changing legacy material records until explicitly regenerated.
- Subscription state is owner-readable and service-role writable in a separate entitlement table; never trust browser storage or profile metadata for paid access.
- Use SubscriptionProvider for workspace paywalls and authenticated premium question/attempt server functions for paid actions; keep all legacy full-exam entry points behind PremiumGate to prevent alternate-route bypasses.
- Tutor consultation reservations use an authenticated atomic database function with a per-user transaction lock, and only the server may finish or refund transactions; concurrent devices must share the same usage budget.
- Gate all existing study pages in the root shell on student_profiles.onboarding_completed before mounting content; the separate challenge onboarding must not bypass the student profile gate.
- Keep onboarding schemas, summary and schedule calculations browser-safe and shared; authenticated server functions validate each transition, grade diagnostics and complete onboarding only after explicit summary confirmation.
- Store resumable onboarding answers and schedules in owner-scoped student_profiles, not browser storage; mirror legacy profile fields only after confirmation so older consumers stay compatible.
- Use onboarding-derived area levels only as the daily challenge's initial estimate before any completed challenge; preserve measured progress and keep mastery achievements starting at zero.
- Keep daily challenge diagnosis in a pure browser-safe module shared by the results UI, rewards and saved consistency metric so these cannot disagree; test it without database dependencies.
- Keep the uploaded question mascot and speech bubble in a daily-challenge-only presentation component so other practice modules retain their layouts.
- Landing navigation uses a shared link list for desktop and mobile (closable mobile menu); "Como funciona" is a same-page anchor, while Entenda a TRI, Guia do ENEM, Perguntas frequentes and Nexem Pro are separate public routes (/entenda-tri, /guia-enem, /perguntas-frequentes, /nexem-pro) rendered inside PublicPageShell and whitelisted in the root session guard like /landing.
- XP, streak, study days and area levels are account-owned records (student_xp, study_activity_days, student_area_progress); every finished activity goes through the single recordActivity server function, browser storage is only a display cache, and XP-awarding database functions are service-role only so clients cannot mint XP.
- Daily runs are selected and graded by authenticated server functions and committed atomically through service-only SQL using record_activity; daily rewards, chests, missions, achievements and path jumps are idempotent and never authorized by client randomness or client scores.
- Streak shields are earned every seven active streak days and automatically consume one shield for exactly one missed day in record_activity; protected days are not fake study days, and all displays use the account streak.
- Browser XP imports are retired without removing existing records; browser storage caches only committed server snapshots, and saved essay/exam results authorize their own rewards.
- Keep shared pure gamification rules in gamification.ts with unit tests, server entry points in gamification.functions.ts, and reusable account summaries in GameProgress; reward evidence comes from server-graded runs and saved results, never profile metadata.
- Keep the challenge week tracker and its calendar/disclosure helpers presentation-only, receiving committed account values from GameProgress; this isolates display changes from scheduling and reward rules.
- Cross-feature "next step" decisions (today card, weakest subject/area, weakest essay competency) live in the pure browser-safe src/lib/next-steps.ts with tests, fed by owner-scoped read-only server data (getDashboardData); AI never decides them.
- Keep gamification motion in global CSS and shared presentation helpers; animate only committed component values, respect reduced motion, and never block navigation or award rewards from an animation.
- Align transitive React and React DOM versions with the app through package overrides; the legacy auth UI otherwise bundles a second dispatcher and cannot open.
- Use the shared Motion-based `Reveal` components for scroll entrances; enable motion only after hydration, with native observation available and reduced motion off, so server-rendered content stays readable.
- Landing-only pointer and scroll effects (progress bar, hero spotlight and chips, velocity marquee, tilt cards, step line, orbit rings) live in src/components/landing/LandingMotion.tsx and use `useRevealMotion`; they are decorative, pointer-only where hover is involved, and render static without motion.
- Reuse NexMascot's asset/mood API and shared streak/mission presentation; animate only confirmed values, keeping the question/path fox and activity rules intact.
- Keep SidebarAccount presentational; the root supplies account identity, shared streak and existing plan/profile/logout actions so sidebar polish cannot change account rules.
- Keep app progress outside workspace scrolling; public pages retain document scrolling so progress stays visible without changing landing motion.
- The student learning profile (strengths, what to train, per-subject and per-difficulty accuracy) is computed by the pure src/lib/learning-profile.ts from server-graded daily_challenge_runs only; it never stores its own copy, and the daily challenge uses its `foco` subjects for FOCUS_SLOTS without changing the reward rules.
- The Caderno de Erros schedule lives only in the pure src/lib/mistakes.ts (intervals 1/3/7 days, tested) and is derived from daily_challenge_runs, wrong answers from material paths (`material:` attempts, src/lib/material-mistakes.ts) and review attempts stored in enem_user_attempts with the `revisao:` prefix; reviews are server-graded, award no XP or streak, and every performance query (stats, TRI, tutor weak subjects) must exclude that prefix.
- The dashboard opens with MissionPanel (today's 15 minutes) as the only solid highlighted action, followed by at most: review + plan cards, WeekCard and DailyFoxPath. An account with no answers (`primeiroDia` in getDashboardData) sees only MissionPanel and the first-day steps. Do not repeat streak, XP or level there because StatPills already shows them on every page. The challenge results reuse the same `NextAction`, so both screens always suggest the same step.
- The essay model does not accept forced tool_choice or sampling parameters; when changing ESSAY_MODEL, check the provider's migration guide and retirement date first.
- Public URLs (canonical, sharing, sitemap, og:image) use SITE_URL from src/lib/site.ts.
- The student menu is the five groups in src/lib/nav.ts (tested); sidebar, mobile shortcuts and the section tabs all read from it. Add new pages to a group instead of adding menu items.
- Flashcard scheduling lives only in the pure src/lib/flashcards.ts, stored in study_materials.card_status by card index; it must keep reading the legacy "got"/"review" values. Cards are self-assessed, so they never award XP or feed statistics.
- Material pages use one route: `/materiais?material=<id>&secao=resumo|cartoes|trilha&etapa=<n>`, parsed by `parseMaterialSearch`. Progress and the "Continuar" target come only from the pure src/lib/material-progress.ts. Lists use the light `getMaterialIndex` server function (no questions or answer keys); only the opened material loads its content. All material queries share the MATERIALS_KEY prefix so one invalidation updates them all.
- Linking a question to a student's material goes only through the pure, tested src/lib/material-match.ts. It is conservative on purpose: exactly one certain subject, consistent with the question's area, or no link. Add false friends as phrases with tests; do not fall back to the area.
- Tutor Nex may receive an excerpt of the student's own summary: owner-scoped read, built by `tutorExcerpt` (on-topic lines only, size-capped, lines that repeat an alternative removed) and sent as a user-role message between `<anotacoes>` tags, never inside the system prompt. Path questions and flashcards are never sent. A failure here must not block the hint.
- The weekly recap is computed by the pure src/lib/weekly-recap.ts (Monday to Sunday, São Paulo time) from the student's own runs and reviews; it stores nothing.
- App pages scroll inside `#conteudo` (src/lib/scroll.ts), not the window: use `scrollContentTop()` and never `window.scrollTo` in signed-in pages.
- Section choices (menu group pages, parts of a material) share the large button style in src/components/section-button.ts; primary choices must be obvious, not thin grey text.
