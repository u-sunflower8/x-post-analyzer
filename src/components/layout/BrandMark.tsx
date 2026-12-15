/**
 * The app's mark: three rising bars with a blue spark over the tallest one,
 * on a black rounded square. The same drawing is in src/app/icon.svg (browser tab) and
 * src/app/apple-icon.tsx (iPhone home screen): keep the three in step.
 */
export function BrandMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#000" />
      <rect x="14" y="36" width="9" height="14" rx="4.5" fill="#fff" />
      <rect x="27.5" y="27" width="9" height="23" rx="4.5" fill="#fff" />
      <rect x="41" y="20" width="9" height="30" rx="4.5" fill="#fff" />
      <path d="M45.5 6.5 L47.6 11.9 L53 14 L47.6 16.1 L45.5 21.5 L43.4 16.1 L38 14 L43.4 11.9 Z" fill="#1d9bf0" />
    </svg>
  );
}
