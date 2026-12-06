import { useId } from 'react';

interface TrillisLogoProps {
  className?: string;
  decorative?: boolean;
}

export function TrillisLogo({
  className = 'h-[30px] w-[30px]',
  decorative = false,
}: TrillisLogoProps) {
  const uid = useId();
  const bgId = `${uid}-bg-light`;
  const slateId = `${uid}-slate-light`;
  const violetId = `${uid}-violet-light`;
  const amberId = `${uid}-amber-light`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
      fill="none"
      className={className}
      {...(decorative
        ? { 'aria-hidden': true as const }
        : { role: 'img' as const, 'aria-label': 'Trillis logo' })}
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

      <path
        d="M 61 65 Q 63 53 80 50"
        stroke={`url(#${violetId})`}
        strokeWidth="11"
        strokeLinecap="round"
      />

      <line
        x1="34"
        y1="82"
        x2="34"
        y2="23"
        stroke={`url(#${slateId})`}
        strokeWidth="12"
        strokeLinecap="round"
      />
      <line
        x1="61"
        y1="82"
        x2="61"
        y2="54"
        stroke={`url(#${slateId})`}
        strokeWidth="12"
        strokeLinecap="round"
      />

      <line
        x1="17"
        y1="37"
        x2="77"
        y2="22"
        stroke={`url(#${violetId})`}
        strokeWidth="12"
        strokeLinecap="round"
      />

      <circle cx="34" cy="32.75" r="9.5" fill={`url(#${violetId})`} />
      <circle cx="80" cy="50" r="8" fill={`url(#${violetId})`} />
      <circle cx="77" cy="22" r="10.5" fill={`url(#${amberId})`} />
    </svg>
  );
}
