"use client";

import { useMemo } from "react";
import { motion, useReducedMotion } from "motion/react";
import DottedMap from "dotted-map";

import { cn } from "@/lib/utils";

interface MapProps {
  dots?: Array<{
    start: { lat: number; lng: number; label?: string };
    end: { lat: number; lng: number; label?: string };
  }>;
  className?: string;
  /** "dark" always draws the light-on-dark map, for panels that stay dark in both colour schemes. */
  tone?: "auto" | "dark";
}

// Aceternity World Map, adapted for PayFlow: colours come from CSS variables (--pf-map-dot, --pf-map-line) so the map
// follows the MUI light/dark scheme without next-themes, and all motion is skipped when the user prefers reduced motion.
// The map is decorative; the page that uses it must not rely on it to convey information.
const projectPoint = (lat: number, lng: number) => ({ x: (lng + 180) * (800 / 360), y: (90 - lat) * (400 / 180) });

const createCurvedPath = (start: { x: number; y: number }, end: { x: number; y: number }) => {
  const midX = (start.x + end.x) / 2;
  const midY = Math.min(start.y, end.y) - 50;
  return `M ${start.x} ${start.y} Q ${midX} ${midY} ${end.x} ${end.y}`;
};

/** One data-URI per scheme; CSS picks which is shown, so there is no theme flash or hydration mismatch. */
const mapUri = (color: string) => {
  const svg = new DottedMap({ height: 100, grid: "diagonal" }).getSVG({ radius: 0.22, color, shape: "circle", backgroundColor: "transparent" });
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

export default function WorldMap({ dots = [], className, tone = "auto" }: MapProps) {
  const reduce = useReducedMotion();
  const light = useMemo(() => mapUri("#0F172A47"), []);
  const dark = useMemo(() => mapUri("#FFFFFF38"), []);
  const mask = "[mask-image:linear-gradient(to_bottom,transparent,white_10%,white_90%,transparent)]";

  return (
    <div className={cn("relative aspect-[2/1] w-full font-sans", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {tone === "auto" && <img src={light} alt="" aria-hidden="true" className={cn("h-full w-full pointer-events-none select-none dark:hidden", mask)} height="495" width="1056" draggable={false} />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={dark} alt="" aria-hidden="true" className={cn("h-full w-full pointer-events-none select-none", tone === "auto" && "hidden dark:block", mask)} height="495" width="1056" draggable={false} />
      <svg viewBox="0 0 800 400" aria-hidden="true" focusable="false" className="pointer-events-none absolute inset-0 h-full w-full select-none">
        <defs>
          <linearGradient id="pf-path-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" style={{ stopColor: "var(--pf-map-line)" }} stopOpacity="0" />
            <stop offset="5%" style={{ stopColor: "var(--pf-map-line)" }} stopOpacity="1" />
            <stop offset="95%" style={{ stopColor: "var(--pf-map-line)" }} stopOpacity="1" />
            <stop offset="100%" style={{ stopColor: "var(--pf-map-line)" }} stopOpacity="0" />
          </linearGradient>
        </defs>

        {dots.map((dot, i) => (
          <motion.path
            key={`path-${i}`}
            d={createCurvedPath(projectPoint(dot.start.lat, dot.start.lng), projectPoint(dot.end.lat, dot.end.lng))}
            fill="none"
            stroke="url(#pf-path-gradient)"
            strokeWidth="1"
            initial={{ pathLength: reduce ? 1 : 0 }}
            animate={{ pathLength: 1 }}
            transition={reduce ? { duration: 0 } : { duration: 1, delay: 0.5 * i, ease: "easeOut" }}
          />
        ))}

        {dots.flatMap((dot, i) => [dot.start, dot.end].map((pt, j) => {
          const { x, y } = projectPoint(pt.lat, pt.lng);
          return (
            <g key={`pt-${i}-${j}`}>
              <circle cx={x} cy={y} r="2" style={{ fill: "var(--pf-map-line)" }} />
              {!reduce && (
                <circle cx={x} cy={y} r="2" opacity="0.5" style={{ fill: "var(--pf-map-line)" }}>
                  <animate attributeName="r" from="2" to="8" dur="1.5s" begin="0s" repeatCount="indefinite" />
                  <animate attributeName="opacity" from="0.5" to="0" dur="1.5s" begin="0s" repeatCount="indefinite" />
                </circle>
              )}
            </g>
          );
        }))}
      </svg>
    </div>
  );
}
