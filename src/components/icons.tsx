/** Hand-written 24 × 24 line icons (stroke 1.8, round caps); decorative, so aria-hidden. */
import type { JSX, SVGAttributes } from 'preact';

type IconProps = { size?: number } & SVGAttributes<SVGSVGElement>;

function Svg({
  size = 24,
  children,
  ...rest
}: IconProps & { children: JSX.Element[] | JSX.Element }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

/** Karten: two stacked cards. */
export const IconCards = (p: IconProps) => (
  <Svg {...p}>
    <rect x="7" y="4" width="12" height="15" rx="2.5" />
    <path d="M4.5 7.5v10A2.5 2.5 0 0 0 7 20h8" />
  </Svg>
);

/** Wer bin ich?: card with a question mark. */
export const IconWho = (p: IconProps) => (
  <Svg {...p}>
    <rect x="5" y="3.5" width="14" height="17" rx="2.5" />
    <path d="M10 9.5a2 2 0 1 1 2.6 1.9c-.4.2-.6.5-.6.9v.7" />
    <path d="M12 16.2h.01" />
  </Svg>
);

/** Grösser?: a small and a tall bar. */
export const IconCompare = (p: IconProps) => (
  <Svg {...p}>
    <rect x="4.5" y="12" width="5.5" height="8" rx="1.5" />
    <rect x="14" y="4" width="5.5" height="16" rx="1.5" />
  </Svg>
);

/** Quiz: checklist. */
export const IconQuiz = (p: IconProps) => (
  <Svg {...p}>
    <path d="m4.5 7 1.5 1.5L9 5.5" />
    <path d="M12 7h7.5" />
    <path d="m4.5 15 1.5 1.5L9 13.5" />
    <path d="M12 15h7.5" />
  </Svg>
);

/** Übersicht: treemap. */
export const IconOverview = (p: IconProps) => (
  <Svg {...p}>
    <rect x="4" y="4" width="16" height="16" rx="2.5" />
    <path d="M12 4v16" />
    <path d="M12 11h8" />
    <path d="M16 11v9" />
  </Svg>
);

/** KI-Kette: linked nodes. */
export const IconChain = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="5.5" cy="12" r="2.5" />
    <circle cx="12" cy="6" r="2.5" />
    <circle cx="18.5" cy="12" r="2.5" />
    <circle cx="12" cy="18" r="2.5" />
    <path d="m7.4 10.3 2.8-2.6M13.8 7.7l2.8 2.6M16.6 13.7l-2.8 2.6M10.2 16.3l-2.8-2.6" />
  </Svg>
);

export const IconFilter = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
    <circle cx="16" cy="7" r="2" />
    <circle cx="8" cy="17" r="2" />
  </Svg>
);

export const IconUndo = (p: IconProps) => (
  <Svg {...p}>
    <path d="M9 7 5 11l4 4" />
    <path d="M5 11h9a5 5 0 0 1 0 10h-2" />
  </Svg>
);

export const IconFlip = (p: IconProps) => (
  <Svg {...p}>
    <path d="M20 8a8 8 0 0 0-14.5-2" />
    <path d="M5 2.5v3.8h3.8" />
    <path d="M4 16a8 8 0 0 0 14.5 2" />
    <path d="M19 21.5v-3.8h-3.8" />
  </Svg>
);

export const IconArrowLeft = (p: IconProps) => (
  <Svg {...p}>
    <path d="M19 12H5" />
    <path d="m11 6-6 6 6 6" />
  </Svg>
);

export const IconArrowRight = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 12h14" />
    <path d="m13 6 6 6-6 6" />
  </Svg>
);

export const IconClose = (p: IconProps) => (
  <Svg {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Svg>
);
