import { useId } from 'react'

interface PinoraLogoProps {
  compact?: boolean
  onClick?: () => void
}

export function PinoraLogo({ compact = false, onClick }: PinoraLogoProps) {
  const uid = useId().replace(/:/g, '')
  const bgId = `pinora-bg-${uid}`
  const shineId = `pinora-shine-${uid}`

  const content = (
    <span className="inline-flex items-center gap-2.5 text-left">
      <svg
        width={compact ? 32 : 36}
        height={compact ? 32 : 36}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="shrink-0 drop-shadow-[0_6px_14px_rgba(124,58,237,0.3)]"
      >
        <defs>
          <linearGradient id={bgId} x1="8" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8B5CF6" />
            <stop offset="55%" stopColor="#7C3AED" />
            <stop offset="100%" stopColor="#6D28D9" />
          </linearGradient>
          <linearGradient id={shineId} x1="12" y1="8" x2="40" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="18" fill={`url(#${bgId})`} />
        <rect x="2" y="2" width="60" height="60" rx="16" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="2" />
        <path d="M10 22C10 14 16 10 24 10H40C28 16 18 26 10 38V22Z" fill={`url(#${shineId})`} />
        <path
          d="M32 16C24.268 16 18 22.044 18 29.5C18 35.14 21.6 39.96 26.72 41.96L30.78 48.2C31.34 49.06 32.66 49.06 33.22 48.2L37.28 41.96C42.4 39.96 46 35.14 46 29.5C46 22.044 39.732 16 32 16Z"
          fill="#FFFFFF"
          fillOpacity="0.96"
        />
        <circle cx="32" cy="29.5" r="5.5" fill="#7C3AED" />
        <circle cx="30" cy="27.5" r="1.6" fill="#EDE9FE" />
      </svg>
      <span className="flex flex-col leading-none">
        <span className="text-[19px] font-bold tracking-[-0.03em] text-ink">Pinora</span>
        {!compact && (
          <span className="mt-1 text-[11px] font-medium tracking-[0.01em] text-ink-muted">
            Save it. Keep it. Find it.
          </span>
        )}
      </span>
    </span>
  )

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="rounded-xl transition-opacity hover:opacity-90 cursor-pointer"
        aria-label="กลับไปหน้าหลัก Pinora"
      >
        {content}
      </button>
    )
  }

  return content
}
