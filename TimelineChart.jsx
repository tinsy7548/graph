// ─────────────────────────────────────────────────────────────────────────────
// TimelineChart.jsx
//
// The main chart component.  It:
//   – renders one RowBar per selected row
//   – shows row labels on the left Y-axis
//   – draws a BrushOverlay for the current/in-progress selection
//   – shows a HoverLine as the mouse moves
//   – fires onRangeSelect(start, end) when the user releases the drag
// ─────────────────────────────────────────────────────────────────────────────

import { useRef, useState, useCallback } from "react";
import RowBar       from "./RowBar";
import TimeAxis     from "./TimeAxis";
import BrushOverlay from "./BrushOverlay";
import HoverLine    from "./HoverLine";
import { fonts }    from "../utils/styles";

const PADDING   = { left: 180, right: 30, top: 20, bottom: 50 };
const ROW_HEIGHT = 38;

export default function TimelineChart({
  rows,
  globalMin,
  globalMax,
  rangeStart,    // committed range (null until user selects)
  rangeEnd,
  onRangeSelect, // (start, end) => void
}) {
  const svgRef   = useRef(null);

  // Live drag state — separate from committed range so the chart updates
  // fluidly while dragging without triggering validation on every pixel.
  const [dragging,   setDragging]   = useState(false);
  const [dragStart,  setDragStart]  = useState(null);
  const [dragEnd,    setDragEnd]    = useState(null);
  const [hoverTime,  setHoverTime]  = useState(null);

  const chartHeight = rows.length * ROW_HEIGHT + PADDING.top + PADDING.bottom;

  // ── Helpers ──────────────────────────────────────────────────────────────

  /** Convert a mouse clientX into a clamped time value */
  const clientXToTime = useCallback((clientX) => {
    const rect  = svgRef.current.getBoundingClientRect();
    const width = rect.width;
    const drawW = width - PADDING.left - PADDING.right;
    const x     = clientX - rect.left;
    const raw   = globalMin + ((x - PADDING.left) / drawW) * (globalMax - globalMin);
    return Math.max(globalMin, Math.min(globalMax, raw));
  }, [globalMin, globalMax]);

  // ── Mouse handlers ───────────────────────────────────────────────────────

  const handleMouseDown = (e) => {
    const t = clientXToTime(e.clientX);
    setDragging(true);
    setDragStart(t);
    setDragEnd(t);
  };

  const handleMouseMove = (e) => {
    const t = clientXToTime(e.clientX);
    setHoverTime(t);
    if (dragging) setDragEnd(t);
  };

  const handleMouseUp = () => {
    if (dragging && dragStart !== null && dragEnd !== null) {
      const s = Math.min(dragStart, dragEnd);
      const e = Math.max(dragStart, dragEnd);
      if (e - s > 0.5) onRangeSelect(s, e); // ignore tiny accidental drags
    }
    setDragging(false);
  };

  const handleMouseLeave = () => {
    setHoverTime(null);
    setDragging(false);
  };

  // While dragging show the live drag brush; otherwise show committed range
  const brushStart = dragging ? Math.min(dragStart, dragEnd) : rangeStart;
  const brushEnd   = dragging ? Math.max(dragStart, dragEnd) : rangeEnd;

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <div style={{ width: "100%", overflowX: "auto" }}>
      <svg
        ref={svgRef}
        width="100%"
        height={chartHeight}
        style={{ cursor: "crosshair", userSelect: "none", display: "block" }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
      >
        {/* Subtle row banding */}
        {rows.map((_, i) => (
          <rect
            key={i}
            x={0}
            y={PADDING.top + i * ROW_HEIGHT + 2}
            width="100%"
            height={ROW_HEIGHT - 4}
            fill={i % 2 === 0 ? "rgba(255,255,255,0.015)" : "transparent"}
          />
        ))}

        {/* Y-axis row labels */}
        {rows.map((row, i) => (
          <text
            key={row.id}
            x={PADDING.left - 10}
            y={PADDING.top + i * ROW_HEIGHT + ROW_HEIGHT / 2 + 1}
            textAnchor="end"
            dominantBaseline="middle"
            fill="rgba(255,255,255,0.65)"
            fontSize={11}
            fontFamily={fonts.mono}
          >
            {/* Abbreviate to last word of bookName + volumeId */}
            {row.bookName.split(" ").slice(-1)[0]} {row.volumeId}
          </text>
        ))}

        {/* One bar per row */}
        {rows.map((row, i) => (
          <RowBar
            key={row.id}
            row={row}
            rowIndex={i}
            rowHeight={ROW_HEIGHT}
            padding={PADDING}
            globalMin={globalMin}
            globalMax={globalMax}
          />
        ))}

        {/* Selected / in-progress time range brush */}
        <BrushOverlay
          brushStart={brushStart}
          brushEnd={brushEnd}
          globalMin={globalMin}
          globalMax={globalMax}
          padding={PADDING}
          chartHeight={chartHeight}
        />

        {/* Mouse position indicator */}
        <HoverLine
          hoverTime={hoverTime}
          globalMin={globalMin}
          globalMax={globalMax}
          padding={PADDING}
          chartHeight={chartHeight}
        />

        {/* Bottom time axis */}
        <TimeAxis
          globalMin={globalMin}
          globalMax={globalMax}
          padding={PADDING}
          chartHeight={chartHeight}
        />
      </svg>
    </div>
  );
}
