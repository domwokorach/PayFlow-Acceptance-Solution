import type { ComponentProps } from "react";

/**
 * Clock Ring from the @loading-ui registry (`npx shadcn@latest add @loading-ui/clock-ring`), adapted for this repo:
 * Tailwind here is scoped to the sign-in page (no preflight, limited @source), so the utility classes became inline
 * styles, and the spin stops under `prefers-reduced-motion` (the ring is then a static, still-labelled indicator).
 * It inherits `currentColor`, so it follows light and dark mode with its parent.
 */
function ClockRing({ style, ...props }: ComponentProps<"span">) {
  return (
    <>
      <style>{`
        @keyframes loading-ui-clock-ring-rotation { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        @media (prefers-reduced-motion: reduce) { .loading-ui-clock-ring { animation: none !important; } }
      `}</style>
      <span
        role="status"
        className="loading-ui-clock-ring"
        style={{
          position: "relative", display: "inline-block", boxSizing: "border-box", borderRadius: "9999px", border: "2px solid currentColor",
          animation: "loading-ui-clock-ring-rotation var(--duration, 1.5s) linear infinite", ...style,
        }}
        {...props}
      >
        <span aria-hidden="true" style={{ position: "absolute", top: 0, left: "50%", width: "6.25%", height: "50%", background: "currentColor", transform: "translateX(-50%)" }} />
        <span style={{ position: "absolute", width: 1, height: 1, margin: -1, padding: 0, overflow: "hidden", clip: "rect(0,0,0,0)", whiteSpace: "nowrap", border: 0 }}>Loading</span>
      </span>
    </>
  );
}

export { ClockRing };
