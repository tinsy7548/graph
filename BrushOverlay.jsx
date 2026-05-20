// ─────────────────────────────────────────────────────────────────────────────
// BrushOverlay.jsx
//
// Renders the translucent yellow rectangle that represents the user's
// currently selected (or in-progress drag) time range.
// Also draws the two edge handle lines.
// ─────────────────────────────────────────────────────────────────────────────

import { useSvgWidth } from "../hooks/useSvgWidth";

export default function BrushOverlay({
  brushStart,
  brushEnd,
  globalMin,
  globalMax,
  padding,
  chartHeight,
}) {
  const { ref, width } = useSvgWidth();

  if (brushStart === null || brushEnd === null || brushEnd <= brushStart) return null;

  const span  = globalMax - globalMin;
  const drawW = width - padding.left - padding.right;
  const toX   = (t) => padding.left + ((t - globalMin) / span) * drawW;

  const x1    = toX(brushStart);
  const x2    = toX(brushEnd);
  const rectW = Math.max(0, x2 - x1);
  const top   = padding.top;
  const h     = chartHeight - padding.top - padding.bottom;

  return (
    <g ref={ref}>
      {/* Fill */}
      <rect
        x={x1} y={top}
        width={rectW} height={h}
        fill="rgba(255,220,100,0.10)"
        stroke="rgba(255,220,100,0.55)"
        strokeWidth={1.5}
      />
      {/* Left handle */}
      <rect x={x1 - 1} y={top} width={2} height={h} fill="rgba(255,220,100,0.9)" />
      {/* Right handle */}
      <rect x={x2 - 1} y={top} width={2} height={h} fill="rgba(255,220,100,0.9)" />
    </g>
  );
}
