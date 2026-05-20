// ─────────────────────────────────────────────────────────────────────────────
// RowBar.jsx
//
// Renders ONE horizontal bar for a single selected row.
// Positions itself using real SVG pixel width (via useSvgWidth).
// ─────────────────────────────────────────────────────────────────────────────

import { useSvgWidth } from "../hooks/useSvgWidth";
import { getBookColor } from "../data/sampleData";

export default function RowBar({ row, rowIndex, rowHeight, padding, globalMin, globalMax }) {
  const { ref, width } = useSvgWidth();

  const span   = globalMax - globalMin;
  const drawW  = width - padding.left - padding.right;
  const x1     = padding.left + ((row.startTime - globalMin) / span) * drawW;
  const x2     = padding.left + ((row.endTime   - globalMin) / span) * drawW;
  const barW   = Math.max(2, x2 - x1);
  const y      = padding.top + rowIndex * rowHeight;
  const color  = getBookColor(row.bookName);

  return (
    <g ref={ref}>
      {/* Main bar */}
      <rect
        x={x1}
        y={y + 6}
        width={barW}
        height={rowHeight - 12}
        fill={color}
        rx={3}
        opacity={0.85}
      />
      {/* Gloss highlight strip */}
      <rect
        x={x1}
        y={y + 6}
        width={barW}
        height={4}
        fill="rgba(255,255,255,0.28)"
        rx={3}
      />
    </g>
  );
}
