export type NexMood = "neutral" | "thinking" | "celebrating" | "encouraging";

const MOOD_LABELS = { neutral: 'tranquilo', thinking: 'pensando', celebrating: 'comemorando', encouraging: 'incentivando' };

/** Original rounded N sticker; the same mood API is shared by study screens. */
export function NexMascot({ mood = "neutral", size = 72, className = "" }: { mood?: NexMood; size?: number; className?: string }) {
  return (
    <svg key={mood} role="img" aria-label={`Nex ${MOOD_LABELS[mood]}`} data-mood={mood} width={size} height={size} viewBox="0 0 140 140" className={`nex-${mood} shrink-0 ${className}`}>
      <path d="M30 102V30Q30 16 44 16Q52 16 58 26L84 66V30Q84 16 98 16Q112 16 112 30V102Q112 116 98 116Q90 116 84 106L58 65V102Q58 116 44 116Q30 116 30 102Z" className="fill-primary stroke-mascot-paper" strokeWidth="7" strokeLinejoin="round" />
      <g className="nex-eye">
        <ellipse cx="47" cy="46" rx="13" ry="16" className="fill-mascot-paper" />
        <ellipse cx="96" cy="46" rx="13" ry="16" className="fill-mascot-paper" />
        <circle cx={mood === 'thinking' ? 51 : 48} cy={mood === 'thinking' ? 42 : 48} r="4.5" className="fill-mascot-ink" />
        {mood === 'encouraging' ? <path d="M91 48Q96 43 101 48" className="fill-none stroke-mascot-ink" strokeWidth="3" strokeLinecap="round" /> : <circle cx={mood === 'thinking' ? 100 : 97} cy={mood === 'thinking' ? 42 : 48} r="4.5" className="fill-mascot-ink" />}
      </g>
      {mood === 'celebrating' ? <path d="M68 79Q77 85 85 79Q82 94 74 90Q69 86 68 79Z" className="fill-mascot-ink" /> : <path d={mood === 'thinking' ? 'M70 82Q76 78 82 82' : 'M68 80Q76 88 84 81'} className="fill-none stroke-mascot-ink" strokeWidth="3" strokeLinecap="round" />}
    </svg>
  );
}

/** Nex com balão de fala. */
export function NexSays({ mood, children }: { mood: NexMood; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <NexMascot mood={mood} />
      <p key={String(children)} role="status" className="nex-bubble relative min-w-0 max-w-xs flex-1 rounded-lg rounded-bl-sm border border-border bg-card px-4 py-2.5 text-sm font-medium text-foreground shadow-sm">
        {children}
      </p>
    </div>
  );
}

export function ChallengeNex({ phase }: { phase: 'ready' | 'active' | 'done' }) {
  return <NexSays mood={phase === 'done' ? 'celebrating' : phase === 'active' ? 'thinking' : 'neutral'}>
    {phase === 'ready' ? 'O chefe de hoje tá te esperando. Bora?' : phase === 'active' ? 'Faltam poucas, segura o ritmo!' : 'Baú aberto! Volta amanhã pra manter a sequência 🔥'}
  </NexSays>;
}
