import { hyperionLogo } from "./hyperion-logo";

/** The Hyperion mark for React islands, coloured by CSS; decorative, the name is always written. */
export function HyperionMark({ size = 18 }: { size?: number }) {
  return (
    <svg
      viewBox={hyperionLogo.viewBox}
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      <path d={hyperionLogo.d} fill="currentColor" />
    </svg>
  );
}
