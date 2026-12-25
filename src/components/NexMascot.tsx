import foxAsset from '@/assets/daily/fox.png.asset.json';

export type NexMood = "neutral" | "thinking" | "celebrating" | "encouraging";

const MOOD_LABELS = { neutral: 'tranquilo', thinking: 'pensando', celebrating: 'comemorando', encouraging: 'incentivando' };

/** Shared fox mascot; mood animations and speech remain presentation-only. */
export function NexMascot({ mood = "neutral", size = 72, className = "" }: { mood?: NexMood; size?: number; className?: string }) {
  return (
    <img key={mood} src={foxAsset.url} alt={`Nex, a raposa, ${MOOD_LABELS[mood]}`} data-mood={mood} width={size} height={size} className={`fox-anim nex-${mood} shrink-0 object-contain ${className}`} />
  );
}

/** Nex com balão de fala. */
export function NexSays({ mood, children }: { mood: NexMood; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <NexMascot mood={mood} />
      <p key={String(children)} role="status" className="nex-bubble relative min-w-0 max-w-xs flex-1 rounded-lg rounded-bl-sm border border-fox/35 bg-fox/5 px-4 py-2.5 text-sm font-medium text-foreground shadow-sm">
        {children}
      </p>
    </div>
  );
}

export function ChallengeNex({ phase, answered = 0 }: { phase: 'ready' | 'active' | 'done'; answered?: number }) {
  return <NexSays mood={phase === 'done' ? 'celebrating' : phase === 'active' ? 'thinking' : 'neutral'}>
    {phase === 'ready' ? 'O chefe de hoje tá te esperando. Bora?' : phase === 'active' ? answered < 5 ? 'Uma de cada vez. Tô aqui contigo.' : answered < 8 ? 'Metade já foi. Segura o ritmo!' : 'Agora é o chefe final. Respira e vai!' : 'Baú aberto! Volta amanhã pra manter a sequência 🔥'}
  </NexSays>;
}
