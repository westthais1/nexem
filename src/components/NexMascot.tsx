export type NexMood = "neutral" | "thinking" | "celebrating" | "encouraging";

/** Nex: mascote original do Tutor, um "N" arredondado com dois olhos. Decorativo. */
export function NexMascot({ mood = "neutral", size = 72, className = "" }: { mood?: NexMood; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" className={`nex-${mood} shrink-0 ${className}`}>
      {/* sombra */}
      <ellipse cx="50" cy="94" rx="26" ry="4" fill="var(--foreground)" opacity="0.08" />
      {/* corpo em forma de N */}
      <path
        d="M22 84 V30 Q22 14 36 14 Q44 14 49 22 L62 44 V22 Q62 14 70 14 H72 Q80 14 80 22 V70 Q80 86 66 86 Q58 86 53 78 L40 56 V78 Q40 86 32 86 H30 Q22 86 22 84 Z"
        fill="var(--primary)"
      />
      <path d="M28 24 Q32 18 38 18" stroke="var(--primary-foreground)" strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round" fill="none" />
      {/* bochechas */}
      {(mood === "celebrating" || mood === "encouraging") && (
        <g fill="var(--highlight)" opacity="0.8">
          <circle cx="33" cy="56" r="4" />
          <circle cx="69" cy="56" r="4" />
        </g>
      )}
      <Eyes mood={mood} />
      {mood === "thinking" && (
        <g fill="var(--highlight)">
          <circle cx="86" cy="12" r="5" />
          <circle cx="92" cy="24" r="3" />
        </g>
      )}
      {mood === "celebrating" && (
        <g fill="var(--highlight)">
          <path d="M10 18 l3 6 6 1 -5 4 1 6 -5 -3 -5 3 1 -6 -5 -4 6 -1z" />
          <path d="M88 4 l2 4 4 1 -3 3 1 4 -4 -2 -4 2 1 -4 -3 -3 4 -1z" />
        </g>
      )}
    </svg>
  );
}

function Eyes({ mood }: { mood: NexMood }) {
  if (mood === "celebrating") {
    return (
      <g stroke="var(--primary-foreground)" strokeWidth="4" strokeLinecap="round" fill="none">
        <path d="M34 44 Q39 37 44 44" />
        <path d="M58 44 Q63 37 68 44" />
      </g>
    );
  }
  const look = mood === "thinking" ? { dx: 3, dy: -3 } : { dx: 0, dy: 0 };
  return (
    <g>
      <ellipse cx="39" cy="44" rx="7" ry="8.5" fill="var(--primary-foreground)" />
      <ellipse cx="63" cy="44" rx="7" ry="8.5" fill="var(--primary-foreground)" />
      <circle className="nex-eye" cx={40 + look.dx} cy={45 + look.dy} r="3.6" fill="var(--foreground)" />
      <circle className="nex-eye" cx={64 + look.dx} cy={45 + look.dy} r="3.6" fill="var(--foreground)" />
      {mood === "encouraging" && (
        <path d="M44 62 Q51 68 58 62" stroke="var(--primary-foreground)" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      )}
    </g>
  );
}

/** Nex com balão de fala. */
export function NexSays({ mood, children }: { mood: NexMood; children: React.ReactNode }) {
  return (
    <div className="flex items-end gap-3">
      <NexMascot mood={mood} />
      <p key={String(children)} role="status" className="nex-bubble relative mb-6 max-w-xs rounded-2xl rounded-bl-sm border border-border bg-card px-4 py-2.5 text-sm font-medium text-foreground shadow-sm">
        {children}
      </p>
    </div>
  );
}
