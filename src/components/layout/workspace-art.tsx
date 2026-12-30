export type WorkspaceArtVariant = "solar" | "battery" | "inverter" | "schedule" | "network";

export function WorkspaceArt({ variant = "solar", className = "" }: { variant?: WorkspaceArtVariant; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 180 120" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" className={`h-full w-full overflow-visible text-[var(--workspace-art)] ${className}`}>
      <ellipse cx="91" cy="103" rx="56" ry="7" className="fill-current opacity-[0.06] stroke-none" />
      {variant === "solar" && <>
        <ellipse cx="91" cy="62" rx="75" ry="33" className="opacity-20" strokeDasharray="3 7" />
        <g className="origin-[91px_62px] motion-safe:animate-spin motion-safe:[animation-duration:30s]"><circle cx="159" cy="47" r="3" className="fill-current stroke-none" /><circle cx="24" cy="78" r="2" className="fill-current stroke-none opacity-40" /></g>
        <path d="m42 43 85-12 23 52-87 14Z" strokeWidth="1.5" className="fill-current/5" />
        <path d="m48 48 75-11 19 42-76 12Z M72 45l19 42 M99 41l19 41 M58 69l75-11" className="opacity-60" />
        <path d="m65 99 3 5 82-13" className="opacity-30" />
        <path d="m53 57 6 13M82 45l3 7M111 49l6 15" strokeWidth="3" className="opacity-50 motion-safe:animate-pulse motion-safe:[animation-duration:5s]" />
      </>}
      {variant === "battery" && <>
        <path d="M27 76h29M125 45h24v25h-12" className="opacity-30" strokeDasharray="3 5" />
        <rect x="60" y="22" width="61" height="78" rx="13" className="fill-current/5" strokeWidth="1.5" />
        <path d="M81 21v-5h20v5 M122 30l5 5v59l-6 5" className="opacity-50" />
        <rect x="70" y="34" width="40" height="55" rx="7" className="opacity-25" />
        <rect x="76" y="75" width="28" height="8" rx="2" className="fill-current stroke-none opacity-70 motion-safe:animate-pulse motion-safe:[animation-duration:5s]" />
        <rect x="76" y="59" width="28" height="8" rx="2" className="fill-current stroke-none opacity-50 motion-safe:animate-pulse motion-safe:[animation-delay:-1.6s] motion-safe:[animation-duration:5s]" />
        <rect x="76" y="43" width="28" height="8" rx="2" className="fill-current stroke-none opacity-30 motion-safe:animate-pulse motion-safe:[animation-delay:-3.2s] motion-safe:[animation-duration:5s]" />
        <circle cx="27" cy="76" r="3" className="fill-current stroke-none motion-safe:animate-pulse motion-safe:[animation-duration:4s]" />
      </>}
      {variant === "inverter" && <>
        <rect x="56" y="17" width="70" height="85" rx="13" className="fill-current/5" strokeWidth="1.5" />
        <path d="M127 25l7 7v61l-7 8M70 102v7M83 102v7M109 102v7" className="opacity-40" />
        <rect x="68" y="32" width="46" height="24" rx="5" className="opacity-40" />
        <path d="M74 44h8l4-6 6 12 5-7h11" strokeWidth="1.5" className="motion-safe:animate-pulse motion-safe:[animation-duration:4s]" />
        <path d="M73 75h35M73 81h35M73 87h35" className="opacity-25" />
        <circle cx="91" cy="65" r="2" className="fill-current stroke-none" />
        <path d="M33 36v43h15M149 45v30h-9" className="opacity-20" strokeDasharray="3 5" />
      </>}
      {variant === "schedule" && <>
        <rect x="42" y="26" width="95" height="74" rx="12" className="fill-current/5" strokeWidth="1.5" />
        <path d="M42 48h95M65 18v16M114 18v16" className="opacity-60" />
        <path d="M57 61h10M79 61h10M57 76h10M79 76h10M57 89h10" className="opacity-30" />
        <circle cx="124" cy="80" r="23" className="fill-[var(--workspace-hero)]" strokeWidth="1.5" />
        <g className="origin-[124px_80px] motion-safe:animate-spin motion-safe:[animation-duration:30s]"><path d="M124 80V65" strokeWidth="2" /></g>
        <path d="m124 80 10 5" className="opacity-60" /><circle cx="124" cy="80" r="2" className="fill-current stroke-none" />
      </>}
      {variant === "network" && <>
        <path d="m52 47 42 27 42-33M94 74v25" className="opacity-30" strokeDasharray="3 5" />
        <circle cx="52" cy="41" r="23" className="fill-current/5" /><circle cx="136" cy="36" r="18" className="fill-current/5" /><circle cx="94" cy="82" r="26" className="fill-current/5" />
        <circle cx="52" cy="35" r="6" /><path d="M41 51c0-12 22-12 22 0" />
        <circle cx="136" cy="32" r="5" /><path d="M127 45c0-10 18-10 18 0" />
        <circle cx="94" cy="75" r="7" /><path d="M80 94c0-15 28-15 28 0" />
        <circle cx="75" cy="58" r="2.5" className="fill-current stroke-none motion-safe:animate-pulse motion-safe:[animation-duration:4s]" /><circle cx="117" cy="56" r="2.5" className="fill-current stroke-none motion-safe:animate-pulse motion-safe:[animation-delay:-2s] motion-safe:[animation-duration:4s]" />
      </>}
    </svg>
  );
}
