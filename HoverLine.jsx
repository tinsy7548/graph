// ─────────────────────────────────────────────────────────────────────────────
// HoverLine.jsx
//
// A dashed vertical line + small tooltip label that follows the mouse
// across the chart to show the current time value under the cursor.
// ─────────────────────────────────────────────────────────────────────────────

import { useSvgWidth } from "../hooks/useSvgWidth";
import { fonts } from "../utils/styles";

export default function HoverLine({ hoverTime, globalMin, globalMax, padding, chartHeight }) {
  const { ref, width } = useSvgWidth();

  if (hoverTime === null) return null;

  const span  = globalMax - globalMin;
  const drawW = width - padding.left - padding.right;
  const x     = padding.left + ((hoverTime - globalMin) / span) * drawW;
  const baseY = chartHeight - padding.bottom;

  return (
    <g ref={ref}>
      {/* Dashed guide line */}
      <line
        x1={x} y1={padding.top}
        x2={x} y2={baseY}
        stroke="rgba(255,255,255,0.18)"
        strokeWidth={1}
        strokeDasharray="3,3"
      />
      {/* Tooltip bubble */}
      <rect x={x - 22} y={baseY + 4} width={44} height={18} rx={3}
        fill="rgba(20,22,30,0.92)" />
      <text
        x={x} y={baseY + 16}
        textAnchor="middle"
        fill="rgba(255,255,255,0.75)"
        fontSize={10}
        fontFamily={fonts.mono}
      >
        {hoverTime.toFixed(1)}
      </text>
    </g>
  );
}
