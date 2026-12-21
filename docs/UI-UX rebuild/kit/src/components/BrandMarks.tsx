import { useId } from "react"
import { cn } from "@/lib/utils"

interface BrandMarkProps {
  className?: string
  title?: string
}

/**
 * 1. Dark-Tile Logo for Light Surfaces
 * Canonical SVG source: trillis-logo-dark-tile-for-light-surfaces.svg
 */
export function TrillisLogoDarkTile({ className, title = "Trillis logo" }: BrandMarkProps) {
  const uid = useId()
  const bgId = `${uid}-bg-dark`
  const slateId = `${uid}-slate-dark`
  const violetId = `${uid}-violet-dark`
  const amberId = `${uid}-amber-dark`

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
      fill="none"
      role="img"
      aria-label={title}
      className={cn("shrink-0", className)}
    >
      <defs>
        <radialGradient id={bgId} cx="50" cy="50" r="65" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1b2538" />
          <stop offset="55%" stopColor="#121926" />
          <stop offset="100%" stopColor="#0b0f17" />
        </radialGradient>

        <linearGradient id={slateId} x1="34" y1="20" x2="34" y2="85" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fdfcfa" />
          <stop offset="55%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>

        <linearGradient id={violetId} x1="17" y1="45" x2="80" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#c4b5fd" />
          <stop offset="50%" stopColor="#a78bfa" />
          <stop offset="100%" stopColor="#7c3aed" />
        </linearGradient>

        <linearGradient id={amberId} x1="69" y1="13" x2="85" y2="31" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="50%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
      </defs>

      <rect x="0" y="0" width="100" height="100" rx="22" fill={`url(#${bgId})`} />
      <path d="M 61 65 Q 63 53 80 50" stroke={`url(#${violetId})`} strokeWidth="11" strokeLinecap="round" />
      <line x1="34" y1="82" x2="34" y2="23" stroke={`url(#${slateId})`} strokeWidth="12" strokeLinecap="round" />
      <line x1="61" y1="82" x2="61" y2="54" stroke={`url(#${slateId})`} strokeWidth="12" strokeLinecap="round" />
      <line x1="17" y1="37" x2="77" y2="22" stroke={`url(#${violetId})`} strokeWidth="12" strokeLinecap="round" />
      <circle cx="34" cy="32.75" r="9.5" fill={`url(#${violetId})`} />
      <circle cx="80" cy="50" r="8" fill={`url(#${violetId})`} />
      <circle cx="77" cy="22" r="10.5" fill={`url(#${amberId})`} />
    </svg>
  )
}

/**
 * 2. Dark Wordmark for Light Surfaces
 * Canonical SVG source: trillis-wordmark-dark-for-light-surfaces.svg
 */
export function TrillisWordmarkDark({ className, title = "Trillis" }: BrandMarkProps) {
  const uid = useId()
  const slateId = `${uid}-slate-grad`
  const violetTId = `${uid}-violet-t`
  const violetRId = `${uid}-violet-r`
  const violetSTopId = `${uid}-violet-s-top`
  const violetSBotId = `${uid}-violet-s-bot`
  const amberId = `${uid}-amber-grad`
  const peachId = `${uid}-peach-grad`
  const tealId = `${uid}-teal-grad`

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="6 8 224 86"
      fill="none"
      role="img"
      aria-label={title}
      className={cn("shrink-0", className)}
    >
      <defs>
        <linearGradient id={slateId} x1="0" y1="22" x2="0" y2="88" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#243044" />
          <stop offset="45%" stopColor="#121926" />
          <stop offset="100%" stopColor="#0b0f17" />
        </linearGradient>

        <linearGradient id={violetTId} x1="12" y1="39" x2="77" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#c4b5fd" />
          <stop offset="48%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#6d28d9" />
        </linearGradient>

        <linearGradient id={violetRId} x1="59" y1="66" x2="87" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#c4b5fd" />
          <stop offset="45%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#5b21b6" />
        </linearGradient>

        <linearGradient id={violetSTopId} x1="186" y1="51" x2="223" y2="55" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#c4b5fd" />
          <stop offset="45%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#5b21b6" />
        </linearGradient>
        <linearGradient id={violetSBotId} x1="183" y1="80" x2="219" y2="82" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#c4b5fd" />
          <stop offset="45%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#5b21b6" />
        </linearGradient>

        <linearGradient id={amberId} x1="69" y1="13" x2="85" y2="31" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="48%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>

        <linearGradient id={peachId} x1="97" y1="29" x2="109" y2="43" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f6a68d" />
          <stop offset="48%" stopColor="#e97451" />
          <stop offset="100%" stopColor="#ad3c1a" />
        </linearGradient>

        <linearGradient id={tealId} x1="160" y1="29" x2="172" y2="43" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#5eead4" />
          <stop offset="48%" stopColor="#14b8a6" />
          <stop offset="100%" stopColor="#0d9488" />
        </linearGradient>
      </defs>

      <path d="M 61 65 Q 63 53 80 50" stroke={`url(#${violetRId})`} strokeWidth="11" strokeLinecap="round" />
      <line x1="34" y1="82" x2="34" y2="23" stroke={`url(#${slateId})`} strokeWidth="12" strokeLinecap="round" />
      <line x1="61" y1="82" x2="61" y2="54" stroke={`url(#${slateId})`} strokeWidth="12" strokeLinecap="round" />
      <line x1="17" y1="37" x2="77" y2="22" stroke={`url(#${violetTId})`} strokeWidth="12" strokeLinecap="round" />
      <circle cx="34" cy="32.75" r="9.5" fill={`url(#${violetTId})`} />
      <circle cx="80" cy="50" r="8" fill={`url(#${violetRId})`} />
      <circle cx="77" cy="22" r="10.5" fill={`url(#${amberId})`} />
      <line x1="103" y1="82" x2="103" y2="54" stroke={`url(#${slateId})`} strokeWidth="12" strokeLinecap="round" />
      <circle cx="103" cy="36" r="7.5" fill={`url(#${peachId})`} />
      <line x1="124" y1="82" x2="124" y2="34.5" stroke={`url(#${slateId})`} strokeWidth="12" strokeLinecap="round" />
      <line x1="145" y1="82" x2="145" y2="34.5" stroke={`url(#${slateId})`} strokeWidth="12" strokeLinecap="round" />
      <line x1="166" y1="82" x2="166" y2="54" stroke={`url(#${slateId})`} strokeWidth="12" strokeLinecap="round" />
      <circle cx="166" cy="36" r="7.5" fill={`url(#${tealId})`} />
      <path d="M 189 55 Q 202 47 215 53.5" stroke={`url(#${violetSTopId})`} strokeWidth="11" strokeLinecap="round" />
      <circle cx="215" cy="53.5" r="7.5" fill={`url(#${violetSTopId})`} />
      <path d="M 215 80 Q 203 87.5 191 80.5" stroke={`url(#${violetSBotId})`} strokeWidth="11" strokeLinecap="round" />
      <circle cx="191" cy="80.5" r="7.5" fill={`url(#${violetSBotId})`} />
      <line x1="188" y1="54" x2="217" y2="81" stroke={`url(#${slateId})`} strokeWidth="12" strokeLinecap="round" />
    </svg>
  )
}

/**
 * 3. White-Tile Logo for Dark Surfaces
 * Canonical SVG source: trillis-logo-light-tile-for-dark-surfaces.svg
 */
export function TrillisLogoLightTile({ className, title = "Trillis logo" }: BrandMarkProps) {
  const uid = useId()
  const bgId = `${uid}-bg-light`
  const slateId = `${uid}-slate-light`
  const violetId = `${uid}-violet-light`
  const amberId = `${uid}-amber-light`

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
      fill="none"
      role="img"
      aria-label={title}
      className={cn("shrink-0", className)}
    >
      <defs>
        <radialGradient id={bgId} cx="50" cy="50" r="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="42%" stopColor="#faf8f4" />
          <stop offset="100%" stopColor="#d9d4c9" />
        </radialGradient>

        <linearGradient id={slateId} x1="34" y1="20" x2="34" y2="85" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1e293b" />
          <stop offset="50%" stopColor="#121926" />
          <stop offset="100%" stopColor="#0b0f17" />
        </linearGradient>

        <linearGradient id={violetId} x1="17" y1="45" x2="80" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#a78bfa" />
          <stop offset="55%" stopColor="#7c3aed" />
          <stop offset="100%" stopColor="#6d28d9" />
        </linearGradient>

        <linearGradient id={amberId} x1="69" y1="13" x2="85" y2="31" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fbbf24" />
          <stop offset="55%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>

      <rect x="0" y="0" width="100" height="100" rx="22" fill={`url(#${bgId})`} />
      <path d="M 61 65 Q 63 53 80 50" stroke={`url(#${violetId})`} strokeWidth="11" strokeLinecap="round" />
      <line x1="34" y1="82" x2="34" y2="23" stroke={`url(#${slateId})`} strokeWidth="12" strokeLinecap="round" />
      <line x1="61" y1="82" x2="61" y2="54" stroke={`url(#${slateId})`} strokeWidth="12" strokeLinecap="round" />
      <line x1="17" y1="37" x2="77" y2="22" stroke={`url(#${violetId})`} strokeWidth="12" strokeLinecap="round" />
      <circle cx="34" cy="32.75" r="9.5" fill={`url(#${violetId})`} />
      <circle cx="80" cy="50" r="8" fill={`url(#${violetId})`} />
      <circle cx="77" cy="22" r="10.5" fill={`url(#${amberId})`} />
    </svg>
  )
}

/**
 * 4. Light Wordmark for Dark Surfaces
 * Canonical SVG source: trillis-wordmark-light-for-dark-surfaces.svg
 */
export function TrillisWordmarkLight({ className, title = "Trillis" }: BrandMarkProps) {
  const uid = useId()
  const slateId = `${uid}-slate-grad-dark`
  const violetTId = `${uid}-violet-t-dark`
  const violetRId = `${uid}-violet-r-dark`
  const violetSTopId = `${uid}-violet-s-top-dark`
  const violetSBotId = `${uid}-violet-s-bot-dark`
  const amberId = `${uid}-amber-grad-dark`
  const peachId = `${uid}-peach-grad-dark`
  const tealId = `${uid}-teal-grad-dark`

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="6 8 224 86"
      fill="none"
      role="img"
      aria-label={title}
      className={cn("shrink-0", className)}
    >
      <defs>
        <linearGradient id={slateId} x1="0" y1="22" x2="0" y2="88" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fdfcfa" />
          <stop offset="50%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>

        <linearGradient id={violetTId} x1="12" y1="39" x2="77" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ddd6fe" />
          <stop offset="48%" stopColor="#a78bfa" />
          <stop offset="100%" stopColor="#7c3aed" />
        </linearGradient>

        <linearGradient id={violetRId} x1="59" y1="66" x2="87" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ddd6fe" />
          <stop offset="45%" stopColor="#a78bfa" />
          <stop offset="100%" stopColor="#7c3aed" />
        </linearGradient>

        <linearGradient id={violetSTopId} x1="186" y1="51" x2="223" y2="55" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ddd6fe" />
          <stop offset="45%" stopColor="#a78bfa" />
          <stop offset="100%" stopColor="#7c3aed" />
        </linearGradient>
        <linearGradient id={violetSBotId} x1="183" y1="80" x2="219" y2="82" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ddd6fe" />
          <stop offset="45%" stopColor="#a78bfa" />
          <stop offset="100%" stopColor="#7c3aed" />
        </linearGradient>

        <linearGradient id={amberId} x1="69" y1="13" x2="85" y2="31" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="50%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>

        <linearGradient id={peachId} x1="97" y1="29" x2="109" y2="43" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fad2c6" />
          <stop offset="48%" stopColor="#f39a7d" />
          <stop offset="100%" stopColor="#e97451" />
        </linearGradient>

        <linearGradient id={tealId} x1="160" y1="29" x2="172" y2="43" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ccfbf1" />
          <stop offset="48%" stopColor="#2dd4bf" />
          <stop offset="100%" stopColor="#14b8a6" />
        </linearGradient>
      </defs>

      <path d="M 61 65 Q 63 53 80 50" stroke={`url(#${violetRId})`} strokeWidth="11" strokeLinecap="round" />
      <line x1="34" y1="82" x2="34" y2="23" stroke={`url(#${slateId})`} strokeWidth="12" strokeLinecap="round" />
      <line x1="61" y1="82" x2="61" y2="54" stroke={`url(#${slateId})`} strokeWidth="12" strokeLinecap="round" />
      <line x1="17" y1="37" x2="77" y2="22" stroke={`url(#${violetTId})`} strokeWidth="12" strokeLinecap="round" />
      <circle cx="34" cy="32.75" r="9.5" fill={`url(#${violetTId})`} />
      <circle cx="80" cy="50" r="8" fill={`url(#${violetRId})`} />
      <circle cx="77" cy="22" r="10.5" fill={`url(#${amberId})`} />
      <line x1="103" y1="82" x2="103" y2="54" stroke={`url(#${slateId})`} strokeWidth="12" strokeLinecap="round" />
      <circle cx="103" cy="36" r="7.5" fill={`url(#${peachId})`} />
      <line x1="124" y1="82" x2="124" y2="34.5" stroke={`url(#${slateId})`} strokeWidth="12" strokeLinecap="round" />
      <line x1="145" y1="82" x2="145" y2="34.5" stroke={`url(#${slateId})`} strokeWidth="12" strokeLinecap="round" />
      <line x1="166" y1="82" x2="166" y2="54" stroke={`url(#${slateId})`} strokeWidth="12" strokeLinecap="round" />
      <circle cx="166" cy="36" r="7.5" fill={`url(#${tealId})`} />
      <path d="M 189 55 Q 202 47 215 53.5" stroke={`url(#${violetSTopId})`} strokeWidth="11" strokeLinecap="round" />
      <circle cx="215" cy="53.5" r="7.5" fill={`url(#${violetSTopId})`} />
      <path d="M 215 80 Q 203 87.5 191 80.5" stroke={`url(#${violetSBotId})`} strokeWidth="11" strokeLinecap="round" />
      <circle cx="191" cy="80.5" r="7.5" fill={`url(#${violetSBotId})`} />
      <line x1="188" y1="54" x2="217" y2="81" stroke={`url(#${slateId})`} strokeWidth="12" strokeLinecap="round" />
    </svg>
  )
}
