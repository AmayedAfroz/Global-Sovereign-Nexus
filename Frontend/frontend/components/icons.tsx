import { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

const base = "h-[18px] w-[18px] stroke-current";

export const NexusIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.4" className={base} {...p}>
    <circle cx="12" cy="12" r="3" />
    <circle cx="12" cy="12" r="8" strokeDasharray="2 3" />
    <path d="M12 4v3M12 17v3M4 12h3M17 12h3" />
  </svg>
);

export const SensoryIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.4" className={base} {...p}>
    <path d="M3 12c2-4 4-6 6-6s2 12 4 12 2-12 4-12 2 4 4 4" />
  </svg>
);

export const WargameIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.4" className={base} {...p}>
    <path d="M4 8h16M4 12h11M4 16h6" />
    <circle cx="19" cy="16" r="2" />
  </svg>
);

export const InterceptIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.4" className={base} {...p}>
    <path d="M12 3v10m0 0l-4-4m4 4l4-4" />
    <path d="M4 17v3h16v-3" />
  </svg>
);

export const NeuralIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.4" className={base} {...p}>
    <circle cx="6" cy="6" r="2" />
    <circle cx="18" cy="6" r="2" />
    <circle cx="12" cy="12" r="2.5" />
    <circle cx="6" cy="18" r="2" />
    <circle cx="18" cy="18" r="2" />
    <path d="M7.5 7.5l3 3M16.5 7.5l-3 3M7.5 16.5l3-3M16.5 16.5l-3-3" />
  </svg>
);

export const DiagIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.4" className={base} {...p}>
    <rect x="3" y="3" width="8" height="8" />
    <rect x="13" y="3" width="8" height="8" />
    <rect x="3" y="13" width="8" height="8" />
    <rect x="13" y="13" width="8" height="8" />
  </svg>
);

export const PowerIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.4" className={base} {...p}>
    <path d="M8 6a8 8 0 108 0M12 3v9" />
  </svg>
);

export const LockIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.4" className={base} {...p}>
    <rect x="5" y="11" width="14" height="10" />
    <path d="M8 11V7a4 4 0 018 0v4" />
  </svg>
);

export const UploadIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.4" className={base} {...p}>
    <path d="M12 17V5m0 0l-5 5m5-5l5 5" />
    <path d="M5 19h14" />
  </svg>
);

export const PlayIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.4" className={base} {...p}>
    <path d="M7 5l12 7-12 7V5z" fill="currentColor" />
  </svg>
);

export const TriangleAlertIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.6" className={base} {...p}>
    <path d="M12 3l10 18H2L12 3z" />
    <path d="M12 10v5M12 18v.01" strokeLinecap="round" />
  </svg>
);

export const EyeIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.4" className={base} {...p}>
    <path d="M2 12c3.5-5 8-7 10-7s6.5 2 10 7c-3.5 5-8 7-10 7s-6.5-2-10-7z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

export const EyeOffIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.4" className={base} {...p}>
    <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
    <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
    <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
    <line x1="2" y1="2" x2="22" y2="22" />
  </svg>
);

