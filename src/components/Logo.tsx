interface LogoProps {
  className?: string
  title?: string
}

/**
 * Portfolio wordmark from codedbydaniel.vercel.app — `<Daniel./>`
 */
export function Logo({ className = 'brand-logo', title = 'Daniel' }: LogoProps) {
  return (
    <h1 className={className} aria-label={title}>
      <span className="brand-mark-bracket" aria-hidden>
        {'<'}
      </span>
      <span className="brand-mark-name">NanWinAung</span>
      <span className="brand-mark-slash">./</span>
      <span className="brand-mark-bracket" aria-hidden>
        {'>'}
      </span>
    </h1>
  )
}

/** Favicon-style Budget Tracker mark (black plate + rising bars + coin). */
export function AppIcon({
  className = 'brand-app-icon',
  title,
}: LogoProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 512 512"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role={title ? 'img' : 'presentation'}
      aria-hidden={title ? undefined : true}
    >
      {title ? <title>{title}</title> : null}
      <rect width="512" height="512" rx="96" fill="#000000" />
      <rect
        x="112"
        y="276"
        width="72"
        height="112"
        rx="20"
        fill="var(--accent, #dc2626)"
      />
      <rect
        x="208"
        y="208"
        width="72"
        height="180"
        rx="20"
        fill="var(--accent, #dc2626)"
      />
      <rect
        x="304"
        y="140"
        width="72"
        height="248"
        rx="20"
        fill="var(--accent, #dc2626)"
      />
      <circle cx="376" cy="140" r="64" fill="var(--accent, #dc2626)" />
      <rect x="352" y="128" width="48" height="24" rx="12" fill="#000000" />
    </svg>
  )
}
