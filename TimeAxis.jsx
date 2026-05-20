// ─────────────────────────────────────────────────────────────────────────────
// TimeAxis.jsx
//
// Renders the horizontal time axis at the bottom of the chart:
//   – a baseline rule
//   – evenly spaced tick marks with numeric labels
//   – a centered "TIME" label
// ─────────────────────────────────────────────────────────────────────────────

import { useSvgWidth } from "../hooks/useSvgWidth";
import { fonts } from "../utils/styles";

const TICK_COUNT = 11; // 0 … 100 in steps of 10

export default function TimeAxis({ globalMin, globalMax, padding, chartHeight }) {
  const { ref, width } = useSvgWidth();

  const span  = globalMax - globalMin;
  const drawW = width - padding.left - padding.right;
  const baseY = chartHeight - padding.bottom;

  const ticks = Array.from({ length: TICK_COUNT }, (_, i) => ({
    time: globalMin + (i / (TICK_COUNT - 1)) * span,
    x:    padding.left + (i / (TICK_COUNT - 1)) * drawW,
  }));

  return (
    <g ref={ref}>
      {/* Baseline */}
      <line
        x1={padding.left} y1={baseY}
        x2={width - padding.right} y2={baseY}
        stroke="rgba(255,255,255,0.15)"
        strokeWidth={1}
      />

      {ticks.map(({ time, x }, i) => (
        <g key={i}>
          {/* Tick mark */}
          <line
            x1={x} y1={baseY}
            x2={x} y2={baseY + 5}
            stroke="rgba(255,255,255,0.25)"
            strokeWidth={1}
          />
          {/* Tick label */}
          <text
            x={x} y={baseY + 18}
            textAnchor="middle"
            fill="rgba(255,255,255,0.4)"
            fontSize={10}
            fontFamily={fonts.mono}
          >
            {time.toFixed(0)}
          </text>
        </g>
      ))}

      {/* Axis title */}
      <text
        x={padding.left + drawW / 2}
        y={chartHeight - 4}
        textAnchor="middle"
        fill="rgba(255,255,255,0.2)"
        fontSize={10}
        fontFamily={fonts.mono}
        letterSpacing={3}
      >
        TIME
      </text>
    </g>
  );
}
