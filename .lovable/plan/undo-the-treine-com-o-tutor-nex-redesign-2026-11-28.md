# Undo the "Treine com o Tutor Nex" redesign

Put the app back exactly as it was before the redesign prompt (version "Simplifica resumo de gamificação no banner"). Everything made before that stays, including the welcome message and the XP/streak pills.

## What goes back
- "Treine com o Tutor Nex" page: old title, old intro text, no subject icons, no "Nível X de 3" label, no Pro window. Only Pro users can train there again.
- Free Level 1 access is removed, both on the page and in the server check that records answers.
- Today's two fixes (question-bank loading and blank-screen protection) are removed too, since they only existed for the redesign.

## Technical details
- Restore from commit da1cf4c, without rewriting history: `git restore --source=da1cf4c` on src/routes/simulado.tsx, src/lib/subscription.functions.ts, src/lib/activity.functions.ts, src/hooks/use-subscription.tsx, AGENTS.md.
- Remove the "Mastery Level 1 is free" rule from AGENTS.md (comes back with the restore) and update the freemium memory so Level 1 is Pro again.
- Check: build log OK, then open /simulado in the preview and confirm it loads with no errors.
