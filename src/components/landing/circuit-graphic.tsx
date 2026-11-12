import { cn } from "@/lib/utils";

/** Circuit traces radiating from the central "AI" chip (viewBox 560×520). */
const TRACES = [
  // right
  { d: "M360 210H420V150H520", end: [520, 150] },
  { d: "M360 245H470", end: [470, 245] },
  { d: "M360 280H430V340H530", end: [530, 340] },
  { d: "M360 315H400V420H490", end: [490, 420] },
  // left
  { d: "M200 210H140V140H40", end: [40, 140] },
  { d: "M200 245H90", end: [90, 245] },
  { d: "M200 280H130V350H30", end: [30, 350] },
  { d: "M200 315H160V430H70", end: [70, 430] },
  // top
  { d: "M235 180V110H180V50", end: [180, 50] },
  { d: "M280 180V40", end: [280, 40] },
  { d: "M325 180V120H400V60", end: [400, 60] },
  // bottom
  { d: "M235 340V420H190V490", end: [190, 490] },
  { d: "M280 340V480", end: [280, 480] },
  { d: "M325 340V400H380V470", end: [380, 470] },
] as const;

const NEON = new Set([1, 6, 9, 13]);

export function CircuitGraphic({ className }: { className?: string }) {
  return (
    <div className={cn("relative", className)}>
      {/* glow */}
      <div
        aria-hidden
        className="absolute inset-[12%] rounded-full bg-[radial-gradient(circle,rgba(31,123,255,0.45),rgba(34,211,238,0.12)_45%,transparent_70%)] blur-2xl"
      />
      <svg viewBox="0 0 560 520" className="relative h-auto w-full" aria-hidden fill="none">
        <defs>
          <linearGradient id="fm-chip" x1="200" y1="180" x2="360" y2="340" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#22d3ee" />
            <stop offset="1" stopColor="#1f6bff" />
          </linearGradient>
          <linearGradient id="fm-ai" x1="240" y1="230" x2="320" y2="290" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="1" stopColor="#7dd3fc" />
          </linearGradient>
          <radialGradient id="fm-ring" cx="280" cy="260" r="200" gradientUnits="userSpaceOnUse">
            <stop offset="0.55" stopColor="#1f6bff" stopOpacity="0" />
            <stop offset="0.56" stopColor="#1f6bff" stopOpacity="0.25" />
            <stop offset="0.6" stopColor="#1f6bff" stopOpacity="0" />
          </radialGradient>
          <filter id="fm-blur" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" />
          </filter>
        </defs>

        {/* orbit rings */}
        <circle cx="280" cy="260" r="200" fill="url(#fm-ring)" />
        <circle cx="280" cy="260" r="150" stroke="#1f6bff" strokeOpacity=".18" strokeDasharray="2 8" />
        <circle cx="280" cy="260" r="235" stroke="#22d3ee" strokeOpacity=".1" strokeDasharray="1 10" />

        {/* base traces */}
        {TRACES.map((t, i) => (
          <path key={`b${i}`} d={t.d} stroke="#1f6bff" strokeOpacity=".35" strokeWidth="1.6" strokeLinejoin="round" />
        ))}

        {/* travelling light pulses */}
        {TRACES.map((t, i) => (
          <path
            key={`p${i}`}
            d={t.d}
            stroke={NEON.has(i) ? "#39ff88" : "#22d3ee"}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="28 212"
            style={{ animation: `fm-trace ${2.4 + (i % 5) * 0.45}s linear ${(i * 0.37) % 2.6}s infinite` }}
          />
        ))}

        {/* endpoint nodes */}
        {TRACES.map((t, i) => (
          <g key={`n${i}`}>
            <circle
              cx={t.end[0]}
              cy={t.end[1]}
              r="7"
              fill={NEON.has(i) ? "#39ff88" : "#22d3ee"}
              opacity=".25"
              filter="url(#fm-blur)"
            />
            <circle
              cx={t.end[0]}
              cy={t.end[1]}
              r="4"
              fill="#081127"
              stroke={NEON.has(i) ? "#39ff88" : "#22d3ee"}
              strokeWidth="1.8"
              style={{ animation: `fm-pulse ${2 + (i % 3)}s ease-in-out ${i * 0.2}s infinite` }}
            />
          </g>
        ))}

        {/* chip pins */}
        {[0, 1, 2, 3].map((k) => (
          <g key={`pin${k}`} stroke="#22d3ee" strokeOpacity=".6" strokeWidth="2">
            <path d={`M${216 + k * 36} 172v8M${216 + k * 36} 340v8`} />
            <path d={`M192 ${208 + k * 36}h8M360 ${208 + k * 36}h8`} />
          </g>
        ))}

        {/* chip */}
        <rect x="200" y="180" width="160" height="160" rx="22" fill="#081127" stroke="url(#fm-chip)" strokeWidth="2" />
        <rect x="214" y="194" width="132" height="132" rx="14" fill="#0b1836" stroke="#1f6bff" strokeOpacity=".35" />
        <g fill="#22d3ee" opacity=".12">
          {Array.from({ length: 36 }).map((_, i) => (
            <rect key={i} x={224 + (i % 6) * 20} y={204 + Math.floor(i / 6) * 20} width="10" height="10" rx="2" />
          ))}
        </g>
        <text
          x="280"
          y="276"
          textAnchor="middle"
          fill="url(#fm-ai)"
          className="font-heading"
          style={{ fontSize: 52, fontWeight: 700, letterSpacing: "-0.02em" }}
        >
          AI
        </text>
        <circle cx="330" cy="208" r="4" fill="#39ff88" style={{ animation: "fm-pulse 1.6s ease-in-out infinite" }} />
      </svg>

      {/* floating capability chips */}
      {[
        { label: "Neural Networks", cls: "left-[2%] top-[14%]", delay: "0s" },
        { label: "LLMs & GenAI", cls: "right-[0%] top-[6%]", delay: "1.2s" },
        { label: "Computer Vision", cls: "right-[2%] bottom-[16%]", delay: "0.6s" },
        { label: "Research & Data", cls: "left-[4%] bottom-[8%]", delay: "1.8s" },
      ].map((c) => (
        <span
          key={c.label}
          className={cn(
            "glass absolute hidden items-center gap-1.5 rounded-full border border-primary/30 px-3 py-1.5 font-mono text-[11px] text-cyber shadow-glow sm:inline-flex",
            c.cls
          )}
          style={{ animation: `ug-float 6s ease-in-out ${c.delay} infinite` }}
        >
          <span className="size-1.5 rounded-full bg-neon shadow-[0_0_8px_#39ff88]" />
          {c.label}
        </span>
      ))}
    </div>
  );
}
