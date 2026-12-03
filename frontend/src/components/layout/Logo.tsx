// FixTrack işareti: mürekkep kare, altında turuncu şerit (servis etiketi gibi), ortada anahtar.
export function LogoMark({ className = 'size-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="4" fill="#1d1f22" />
      <rect x="0" y="25" width="32" height="7" fill="#d24a0f" />
      <rect x="0.5" y="0.5" width="31" height="31" rx="3.5" fill="none" stroke="#ffffff" strokeOpacity="0.12" />
      <path
        d="M19.6 7.4a5 5 0 0 0-6.6 6.3L7 19.7a1.9 1.9 0 0 0 2.7 2.7l6-6a5 5 0 0 0 6.3-6.6l-3 3-2.6-.7-.7-2.6z"
        fill="none"
        stroke="#fff"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark />
      <div className="leading-none">
        <span className={`block font-condensed text-[17px] font-bold tracking-tight ${inverted ? 'text-white' : 'text-fg'}`}>FixTrack</span>
        <span className={`mt-0.5 block font-mono text-[9.5px] tracking-[0.18em] uppercase ${inverted ? 'text-ink-muted' : 'text-subtle'}`}>
          Servis takip
        </span>
      </div>
    </div>
  )
}
