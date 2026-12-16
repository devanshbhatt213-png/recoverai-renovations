export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true" className="logo-mark">
      <path d="M4.5 19.2 20 5.5l15.5 13.7" stroke="currentColor" strokeWidth="2.6" strokeLinecap="square" strokeLinejoin="miter" />
      <path d="M9.5 17.2v16.2h21V17.2" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="miter" />
      <path
        d="M28.8 23.4c0 4.2-3.2 6.8-7 6.8-3.3 0-5.8-1.7-6.6-4.6"
        stroke="#4D8BFF"
        strokeWidth="2.8"
        strokeLinecap="square"
      />
      <path d="m17.3 21.4-3.3 4 4.9 1.7" fill="#4D8BFF" />
    </svg>
  )
}

export function Logo({ compact = false, suffix = true }: { compact?: boolean; suffix?: boolean }) {
  return (
    <span className="logo">
      <LogoMark />
      {!compact && (
        <span className="logo-type">
          <span className="logo-word">
            Recover<span className="logo-ai">AI</span>
          </span>
          {suffix && <span className="logo-sub">Renovations</span>}
        </span>
      )}
    </span>
  )
}
