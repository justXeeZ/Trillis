import { useId } from "react";

interface TrillisWordmarkProps {
  className?: string;
  decorative?: boolean;
}

export function TrillisWordmark({
  className = "h-12 w-auto",
  decorative = false,
}: TrillisWordmarkProps) {
  const uid = useId().replace(/:/g, "");

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="6 8 224 86"
      fill="none"
      className={className}
      {...(decorative
        ? { "aria-hidden": true }
        : { role: "img", "aria-label": "Trillis" })}
    >
      <defs>
        <linearGradient
          id={`${uid}-slate`}
          x1="0"
          y1="22"
          x2="0"
          y2="88"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="var(--logo-slate-1)" />
          <stop offset="45%" stopColor="var(--logo-slate-2)" />
          <stop offset="100%" stopColor="var(--logo-slate-3)" />
        </linearGradient>
        <linearGradient
          id={`${uid}-violet-t`}
          x1="12"
          y1="39"
          x2="77"
          y2="22"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="var(--logo-violet-1)" />
          <stop offset="48%" stopColor="var(--logo-violet-2)" />
          <stop offset="100%" stopColor="var(--logo-violet-3)" />
        </linearGradient>
        <linearGradient
          id={`${uid}-violet-r`}
          x1="59"
          y1="66"
          x2="87"
          y2="46"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="var(--logo-violet-1)" />
          <stop offset="45%" stopColor="var(--logo-violet-2)" />
          <stop offset="100%" stopColor="var(--logo-violet-3)" />
        </linearGradient>
        <linearGradient
          id={`${uid}-violet-s-top`}
          x1="186"
          y1="51"
          x2="223"
          y2="55"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="var(--logo-violet-1)" />
          <stop offset="45%" stopColor="var(--logo-violet-2)" />
          <stop offset="100%" stopColor="var(--logo-violet-3)" />
        </linearGradient>
        <linearGradient
          id={`${uid}-violet-s-bot`}
          x1="183"
          y1="80"
          x2="219"
          y2="82"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="var(--logo-violet-1)" />
          <stop offset="45%" stopColor="var(--logo-violet-2)" />
          <stop offset="100%" stopColor="var(--logo-violet-3)" />
        </linearGradient>
        <linearGradient
          id={`${uid}-amber`}
          x1="69"
          y1="13"
          x2="85"
          y2="31"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="var(--logo-amber-1)" />
          <stop offset="48%" stopColor="var(--logo-amber-2)" />
          <stop offset="100%" stopColor="var(--logo-amber-3)" />
        </linearGradient>
        <linearGradient
          id={`${uid}-peach`}
          x1="97"
          y1="29"
          x2="109"
          y2="43"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="var(--logo-peach-1)" />
          <stop offset="48%" stopColor="var(--logo-peach-2)" />
          <stop offset="100%" stopColor="var(--logo-peach-3)" />
        </linearGradient>
        <linearGradient
          id={`${uid}-teal`}
          x1="160"
          y1="29"
          x2="172"
          y2="43"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="var(--logo-teal-1)" />
          <stop offset="48%" stopColor="var(--logo-teal-2)" />
          <stop offset="100%" stopColor="var(--logo-teal-3)" />
        </linearGradient>
      </defs>
      <path
        d="M 61 65 Q 63 53 80 50"
        stroke={`url(#${uid}-violet-r)`}
        strokeWidth="11"
        strokeLinecap="round"
      />
      <line
        x1="34"
        y1="82"
        x2="34"
        y2="23"
        stroke={`url(#${uid}-slate)`}
        strokeWidth="12"
        strokeLinecap="round"
      />
      <line
        x1="61"
        y1="82"
        x2="61"
        y2="54"
        stroke={`url(#${uid}-slate)`}
        strokeWidth="12"
        strokeLinecap="round"
      />
      <line
        x1="17"
        y1="37"
        x2="77"
        y2="22"
        stroke={`url(#${uid}-violet-t)`}
        strokeWidth="12"
        strokeLinecap="round"
      />
      <circle cx="34" cy="32.75" r="9.5" fill={`url(#${uid}-violet-t)`} />
      <circle cx="80" cy="50" r="8" fill={`url(#${uid}-violet-r)`} />
      <circle cx="77" cy="22" r="10.5" fill={`url(#${uid}-amber)`} />
      <line
        x1="103"
        y1="82"
        x2="103"
        y2="54"
        stroke={`url(#${uid}-slate)`}
        strokeWidth="12"
        strokeLinecap="round"
      />
      <circle cx="103" cy="36" r="7.5" fill={`url(#${uid}-peach)`} />
      <line
        x1="124"
        y1="82"
        x2="124"
        y2="34.5"
        stroke={`url(#${uid}-slate)`}
        strokeWidth="12"
        strokeLinecap="round"
      />
      <line
        x1="145"
        y1="82"
        x2="145"
        y2="34.5"
        stroke={`url(#${uid}-slate)`}
        strokeWidth="12"
        strokeLinecap="round"
      />
      <line
        x1="166"
        y1="82"
        x2="166"
        y2="54"
        stroke={`url(#${uid}-slate)`}
        strokeWidth="12"
        strokeLinecap="round"
      />
      <circle cx="166" cy="36" r="7.5" fill={`url(#${uid}-teal)`} />
      <path
        d="M 189 55 Q 202 47 215 53.5"
        stroke={`url(#${uid}-violet-s-top)`}
        strokeWidth="11"
        strokeLinecap="round"
      />
      <circle cx="215" cy="53.5" r="7.5" fill={`url(#${uid}-violet-s-top)`} />
      <path
        d="M 215 80 Q 203 87.5 191 80.5"
        stroke={`url(#${uid}-violet-s-bot)`}
        strokeWidth="11"
        strokeLinecap="round"
      />
      <circle cx="191" cy="80.5" r="7.5" fill={`url(#${uid}-violet-s-bot)`} />
      <line
        x1="188"
        y1="54"
        x2="217"
        y2="81"
        stroke={`url(#${uid}-slate)`}
        strokeWidth="12"
        strokeLinecap="round"
      />
    </svg>
  );
}
