import foxAsset from "@/assets/daily/fox.png.asset.json";

export type NexMood = "neutral" | "thinking" | "celebrating" | "encouraging";

/** Reuse the supplied fox with the Tutor's existing mood API. Decorative. */
export function NexMascot({ mood = "neutral", size = 72, className = "" }: { mood?: NexMood; size?: number; className?: string }) {
  return (
    <img
      key={mood}
      src={foxAsset.url}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      className={`fox-anim nex-${mood} shrink-0 object-contain ${className}`}
    />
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
