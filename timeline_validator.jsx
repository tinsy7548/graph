import { useState, useRef, useEffect, useCallback } from "react";

// ── Sample Data ──────────────────────────────────────────────────────────────
const SAMPLE_DATA = [
  { id: 1, bookName: "Alpha Chronicles", volumeId: "V1", startTime: 0,   endTime: 40  },
  { id: 2, bookName: "Alpha Chronicles", volumeId: "V2", startTime: 38,  endTime: 80  },
  { id: 3, bookName: "Beta Journals",    volumeId: "V1", startTime: 10,  endTime: 55  },
  { id: 4, bookName: "Beta Journals",    volumeId: "V2", startTime: 53,  endTime: 90  },
  { id: 5, bookName: "Gamma Records",   volumeId: "V1", startTime: 60,  endTime: 100 },
  { id: 6, bookName: "Delta Files",     volumeId: "V1", startTime: 20,  endTime: 70  },
  { id: 7, bookName: "Delta Files",     volumeId: "V2", startTime: 68,  endTime: 95  },
  { id: 8, bookName: "Epsilon Notes",   volumeId: "V1", startTime: 5,   endTime: 30  },
];

// ── Color palette per unique book ────────────────────────────────────────────
const PALETTE = [
  "#E8825A","#5A9BE8","#6EC47A","#C45AE8","#E8C45A","#5AE8D4","#E85A7A","#A0E85A"
];

function getBookColor(bookName, allBooks) {
  const idx = allBooks.indexOf(bookName);
  return PALETTE[idx % PALETTE.length];
}

// ── Validation Logic ─────────────────────────────────────────────────────────
function validate(selectedRows, rangeStart, rangeEnd) {
  // Filter rows that overlap the selected time range
  const inRange = selectedRows.filter(
    r => r.startTime < rangeEnd && r.endTime > rangeStart
  );

  if (inRange.length === 0) return { valid: false, error: "No data in selected range." };

  // Clip to range
  const clipped = inRange.map(r => ({
    ...r,
    key: `${r.bookName}__${r.volumeId}`,
    clippedStart: Math.max(r.startTime, rangeStart),
    clippedEnd: Math.min(r.endTime, rangeEnd),
  }));

  const uniqueKeys = [...new Set(clipped.map(c => c.key))];

  // PATH 1: Single book+volume combo — check for gaps
  if (uniqueKeys.length === 1) {
    // Sort segments by start
    const segs = clipped.sort((a, b) => a.clippedStart - b.clippedStart);
    let cursor = rangeStart;
    for (const seg of segs) {
      if (seg.clippedStart > cursor + 0.001) {
        return { valid: false, error: `Gap detected between ${cursor.toFixed(1)} and ${seg.clippedStart.toFixed(1)}. Reduce range or add a book to fill the gap.` };
      }
      cursor = Math.max(cursor, seg.clippedEnd);
    }
    if (cursor < rangeEnd - 0.001) {
      return { valid: false, error: `Gap at end: coverage ends at ${cursor.toFixed(1)} but range ends at ${rangeEnd.toFixed(1)}.` };
    }
    return {
      valid: true,
      path: 1,
      label: "Continuous Single Path",
      books: uniqueKeys,
      overlapStart: null,
      overlapEnd: null,
    };
  }

  // PATH 2: Multiple book+volume combos — find single overlap window
  // Build intervals per key
  const byKey = {};
  for (const seg of clipped) {
    if (!byKey[seg.key]) byKey[seg.key] = [];
    byKey[seg.key].push([seg.clippedStart, seg.clippedEnd]);
  }

  // Find intersection of all keys' coverage
  // For each key, merge its intervals
  function mergeIntervals(intervals) {
    const sorted = [...intervals].sort((a, b) => a[0] - b[0]);
    const merged = [sorted[0]];
    for (let i = 1; i < sorted.length; i++) {
      const last = merged[merged.length - 1];
      if (sorted[i][0] <= last[1]) last[1] = Math.max(last[1], sorted[i][1]);
      else merged.push(sorted[i]);
    }
    return merged;
  }

  const mergedByKey = {};
  for (const k of uniqueKeys) mergedByKey[k] = mergeIntervals(byKey[k]);

  // Find overlaps: iterate over all pairs of keys and collect overlap segments
  // Strategy: find time segments where ALL keys have coverage
  // Collect all endpoints
  const allPoints = new Set([rangeStart, rangeEnd]);
  for (const k of uniqueKeys) for (const [s, e] of mergedByKey[k]) { allPoints.add(s); allPoints.add(e); }
  const sortedPoints = [...allPoints].sort((a, b) => a - b);

  const overlapSegments = [];
  for (let i = 0; i < sortedPoints.length - 1; i++) {
    const mid = (sortedPoints[i] + sortedPoints[i + 1]) / 2;
    const allCover = uniqueKeys.every(k =>
      mergedByKey[k].some(([s, e]) => s <= mid && mid <= e)
    );
    if (allCover) overlapSegments.push([sortedPoints[i], sortedPoints[i + 1]]);
  }

  // Merge adjacent overlap segments
  const mergedOverlap = mergeIntervals(overlapSegments.length ? overlapSegments : []);

  if (mergedOverlap.length === 0) {
    return { valid: false, error: "No overlapping time found between all selected books/volumes. They must share a common time window." };
  }

  if (mergedOverlap.length > 1) {
    return {
      valid: false,
      error: `Multiple overlap windows found (${mergedOverlap.length}). There should be exactly one contiguous overlap. Reduce the time range or fill the gaps between overlaps.`,
    };
  }

  return {
    valid: true,
    path: 2,
    label: "Multi-Source Overlap Path",
    books: uniqueKeys,
    overlapStart: mergedOverlap[0][0],
    overlapEnd: mergedOverlap[0][1],
  };
}

// ── Chart Component ──────────────────────────────────────────────────────────
function TimelineChart({ rows, onRangeSelect, rangeStart, rangeEnd, globalMin, globalMax }) {
  const svgRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState(null);
  const [dragEnd, setDragEnd] = useState(null);
  const [hoverTime, setHoverTime] = useState(null);

  const allBooks = [...new Set(SAMPLE_DATA.map(r => r.bookName))];
  const PADDING = { left: 180, right: 30, top: 20, bottom: 50 };
  const ROW_H = 38;
  const CHART_H = rows.length * ROW_H + PADDING.top + PADDING.bottom;

  const timeToX = useCallback((t, width) => {
    const span = globalMax - globalMin;
    return PADDING.left + ((t - globalMin) / span) * (width - PADDING.left - PADDING.right);
  }, [globalMin, globalMax]);

  const xToTime = useCallback((x, width) => {
    const span = globalMax - globalMin;
    return globalMin + ((x - PADDING.left) / (width - PADDING.left - PADDING.right)) * span;
  }, [globalMin, globalMax]);

  const getSvgX = (e) => {
    const rect = svgRef.current.getBoundingClientRect();
    return e.clientX - rect.left;
  };

  const handleMouseDown = (e) => {
    const x = getSvgX(e);
    const width = svgRef.current.getBoundingClientRect().width;
    const t = Math.max(globalMin, Math.min(globalMax, xToTime(x, width)));
    setDragging(true);
    setDragStart(t);
    setDragEnd(t);
  };

  const handleMouseMove = (e) => {
    const x = getSvgX(e);
    const width = svgRef.current.getBoundingClientRect().width;
    const t = Math.max(globalMin, Math.min(globalMax, xToTime(x, width)));
    setHoverTime(t);
    if (dragging) setDragEnd(t);
  };

  const handleMouseUp = () => {
    if (dragging && dragStart !== null && dragEnd !== null) {
      const s = Math.min(dragStart, dragEnd);
      const e = Math.max(dragStart, dragEnd);
      if (e - s > 0.5) onRangeSelect(s, e);
    }
    setDragging(false);
  };

  const handleMouseLeave = () => {
    setHoverTime(null);
    if (dragging) {
      setDragging(false);
    }
  };

  const brushStart = dragging ? Math.min(dragStart, dragEnd) : rangeStart;
  const brushEnd = dragging ? Math.max(dragStart, dragEnd) : rangeEnd;

  return (
    <div style={{ width: "100%", overflowX: "auto" }}>
      <svg
        ref={svgRef}
        width="100%"
        height={CHART_H}
        style={{ cursor: "crosshair", userSelect: "none", display: "block" }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
      >
        {/* Grid lines */}
        {Array.from({ length: 11 }, (_, i) => {
          const t = globalMin + (i / 10) * (globalMax - globalMin);
          return (
            <line
              key={i}
              x1={`${(PADDING.left + (i / 10) * 100)}%`}
              x2={`${(PADDING.left + (i / 10) * 100)}%`}
              y1={PADDING.top}
              y2={CHART_H - PADDING.bottom}
              stroke="rgba(255,255,255,0.06)"
              strokeWidth={1}
            />
          );
        })}

        {/* Rows */}
        {rows.map((row, idx) => {
          const y = PADDING.top + idx * ROW_H;
          const color = getBookColor(row.bookName, allBooks);
          return (
            <g key={row.id}>
              {/* Row bg */}
              <rect
                x={0}
                y={y + 2}
                width="100%"
                height={ROW_H - 4}
                fill={idx % 2 === 0 ? "rgba(255,255,255,0.02)" : "transparent"}
              />
              {/* Label */}
              <text
                x={PADDING.left - 10}
                y={y + ROW_H / 2 + 1}
                textAnchor="end"
                dominantBaseline="middle"
                fill="rgba(255,255,255,0.75)"
                fontSize={11}
                fontFamily="'IBM Plex Mono', monospace"
              >
                {row.bookName.split(" ").slice(-1)[0]} {row.volumeId}
              </text>
              {/* Bar — rendered with % won't work cleanly so we use a foreignObject trick;
                  instead use a viewBox-agnostic approach with a pattern */}
              <TimeBar row={row} idx={idx} y={y} color={color} ROW_H={ROW_H}
                globalMin={globalMin} globalMax={globalMax} PADDING={PADDING} />
            </g>
          );
        })}

        {/* Brush / selected range */}
        {brushStart !== null && brushEnd !== null && brushEnd > brushStart && (
          <BrushOverlay
            brushStart={brushStart} brushEnd={brushEnd}
            globalMin={globalMin} globalMax={globalMax}
            PADDING={PADDING} CHART_H={CHART_H}
          />
        )}

        {/* Hover time line */}
        {hoverTime !== null && (
          <HoverLine hoverTime={hoverTime} globalMin={globalMin} globalMax={globalMax}
            PADDING={PADDING} CHART_H={CHART_H} />
        )}

        {/* Time axis */}
        <TimeAxis globalMin={globalMin} globalMax={globalMax} PADDING={PADDING} CHART_H={CHART_H} />
      </svg>
    </div>
  );
}

// Sub-components that use percentage-based positioning via foreignObject workaround
// Actually let's use a simpler approach: render with useLayoutEffect to get real width
function TimeBar({ row, idx, y, color, ROW_H, globalMin, globalMax, PADDING }) {
  const ref = useRef(null);
  const [width, setWidth] = useState(800);

  useEffect(() => {
    const svg = ref.current?.ownerSVGElement;
    if (!svg) return;
    const obs = new ResizeObserver(() => setWidth(svg.getBoundingClientRect().width));
    obs.observe(svg);
    return () => obs.disconnect();
  }, []);

  const span = globalMax - globalMin;
  const x1 = PADDING.left + ((row.startTime - globalMin) / span) * (width - PADDING.left - PADDING.right);
  const x2 = PADDING.left + ((row.endTime - globalMin) / span) * (width - PADDING.left - PADDING.right);

  return (
    <g ref={ref}>
      <rect
        x={x1}
        y={y + 6}
        width={Math.max(2, x2 - x1)}
        height={ROW_H - 12}
        fill={color}
        rx={3}
        opacity={0.85}
      />
      <rect
        x={x1}
        y={y + 6}
        width={Math.max(2, x2 - x1)}
        height={4}
        fill="rgba(255,255,255,0.3)"
        rx={3}
      />
    </g>
  );
}

function BrushOverlay({ brushStart, brushEnd, globalMin, globalMax, PADDING, CHART_H }) {
  const ref = useRef(null);
  const [width, setWidth] = useState(800);

  useEffect(() => {
    const svg = ref.current?.ownerSVGElement;
    if (!svg) return;
    const obs = new ResizeObserver(() => setWidth(svg.getBoundingClientRect().width));
    obs.observe(svg);
    return () => obs.disconnect();
  }, []);

  const span = globalMax - globalMin;
  const x1 = PADDING.left + ((brushStart - globalMin) / span) * (width - PADDING.left - PADDING.right);
  const x2 = PADDING.left + ((brushEnd - globalMin) / span) * (width - PADDING.left - PADDING.right);

  return (
    <g ref={ref}>
      <rect
        x={x1} y={PADDING.top}
        width={Math.max(0, x2 - x1)}
        height={CHART_H - PADDING.top - PADDING.bottom}
        fill="rgba(255,220,100,0.12)"
        stroke="rgba(255,220,100,0.6)"
        strokeWidth={1.5}
      />
      {/* handles */}
      {[x1, x2].map((x, i) => (
        <rect key={i} x={x - 1} y={PADDING.top} width={2}
          height={CHART_H - PADDING.top - PADDING.bottom}
          fill="rgba(255,220,100,0.9)" />
      ))}
    </g>
  );
}

function HoverLine({ hoverTime, globalMin, globalMax, PADDING, CHART_H }) {
  const ref = useRef(null);
  const [width, setWidth] = useState(800);

  useEffect(() => {
    const svg = ref.current?.ownerSVGElement;
    if (!svg) return;
    const obs = new ResizeObserver(() => setWidth(svg.getBoundingClientRect().width));
    obs.observe(svg);
    return () => obs.disconnect();
  }, []);

  const span = globalMax - globalMin;
  const x = PADDING.left + ((hoverTime - globalMin) / span) * (width - PADDING.left - PADDING.right);

  return (
    <g ref={ref}>
      <line x1={x} x2={x} y1={PADDING.top} y2={CHART_H - PADDING.bottom}
        stroke="rgba(255,255,255,0.2)" strokeWidth={1} strokeDasharray="3,3" />
      <rect x={x - 22} y={CHART_H - PADDING.bottom + 4} width={44} height={18} rx={3}
        fill="rgba(30,30,40,0.9)" />
      <text x={x} y={CHART_H - PADDING.bottom + 16} textAnchor="middle"
        fill="rgba(255,255,255,0.8)" fontSize={10} fontFamily="'IBM Plex Mono', monospace">
        {hoverTime.toFixed(1)}
      </text>
    </g>
  );
}

function TimeAxis({ globalMin, globalMax, PADDING, CHART_H }) {
  const ref = useRef(null);
  const [width, setWidth] = useState(800);

  useEffect(() => {
    const svg = ref.current?.ownerSVGElement;
    if (!svg) return;
    const obs = new ResizeObserver(() => setWidth(svg.getBoundingClientRect().width));
    obs.observe(svg);
    return () => obs.disconnect();
  }, []);

  const ticks = Array.from({ length: 11 }, (_, i) => globalMin + (i / 10) * (globalMax - globalMin));
  const span = globalMax - globalMin;

  return (
    <g ref={ref}>
      <line
        x1={PADDING.left} x2={width - PADDING.right}
        y1={CHART_H - PADDING.bottom} y2={CHART_H - PADDING.bottom}
        stroke="rgba(255,255,255,0.15)" strokeWidth={1}
      />
      {ticks.map((t, i) => {
        const x = PADDING.left + (i / 10) * (width - PADDING.left - PADDING.right);
        return (
          <g key={i}>
            <line x1={x} x2={x} y1={CHART_H - PADDING.bottom} y2={CHART_H - PADDING.bottom + 5}
              stroke="rgba(255,255,255,0.25)" strokeWidth={1} />
            <text x={x} y={CHART_H - PADDING.bottom + 18} textAnchor="middle"
              fill="rgba(255,255,255,0.45)" fontSize={10} fontFamily="'IBM Plex Mono', monospace">
              {t.toFixed(0)}
            </text>
          </g>
        );
      })}
      <text x={(width - PADDING.left - PADDING.right) / 2 + PADDING.left}
        y={CHART_H - 5} textAnchor="middle"
        fill="rgba(255,255,255,0.3)" fontSize={11} fontFamily="'IBM Plex Mono', monospace">
        TIME
      </text>
    </g>
  );
}

// ── Form Component ───────────────────────────────────────────────────────────
function SubmitForm({ result, rangeStart, rangeEnd, onClose }) {
  const [form, setForm] = useState({ name: "", email: "", notes: "" });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = () => {
    if (!form.name.trim()) return;
    setSubmitted(true);
  };

  if (submitted) return (
    <div style={{ textAlign: "center", padding: "2rem" }}>
      <div style={{ fontSize: 40, marginBottom: 12 }}>✓</div>
      <div style={{ color: "#6EC47A", fontSize: 18, fontFamily: "'IBM Plex Mono', monospace", marginBottom: 8 }}>
        Submitted successfully
      </div>
      <div style={{ color: "rgba(255,255,255,0.4)", fontSize: 12 }}>
        {result.label} · {rangeStart.toFixed(1)} → {rangeEnd.toFixed(1)}
      </div>
      <button onClick={onClose} style={btnStyle}>Close</button>
    </div>
  );

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <div style={{ color: "#6EC47A", fontSize: 11, fontFamily: "'IBM Plex Mono', monospace", marginBottom: 4, letterSpacing: 2 }}>
          {result.path === 1 ? "PATH 1 · CONTINUOUS" : "PATH 2 · MULTI-SOURCE OVERLAP"}
        </div>
        <div style={{ color: "rgba(255,255,255,0.5)", fontSize: 12, fontFamily: "'IBM Plex Mono', monospace" }}>
          Range: {rangeStart.toFixed(2)} → {rangeEnd.toFixed(2)}
          {result.path === 2 && ` · Overlap: ${result.overlapStart.toFixed(2)} → ${result.overlapEnd.toFixed(2)}`}
        </div>
        <div style={{ marginTop: 8, display: "flex", flexWrap: "wrap", gap: 6 }}>
          {result.books.map(b => (
            <span key={b} style={{
              background: "rgba(110,196,122,0.15)", border: "1px solid rgba(110,196,122,0.3)",
              color: "#6EC47A", padding: "2px 8px", borderRadius: 3,
              fontSize: 11, fontFamily: "'IBM Plex Mono', monospace"
            }}>{b.replace("__", " · ")}</span>
          ))}
        </div>
      </div>

      {[
        { key: "name", label: "FULL NAME", placeholder: "Enter your name" },
        { key: "email", label: "EMAIL", placeholder: "your@email.com" },
        { key: "notes", label: "NOTES", placeholder: "Additional notes..." },
      ].map(f => (
        <div key={f.key} style={{ marginBottom: 14 }}>
          <label style={{ display: "block", fontSize: 10, letterSpacing: 2, color: "rgba(255,255,255,0.4)", fontFamily: "'IBM Plex Mono', monospace", marginBottom: 5 }}>
            {f.label}
          </label>
          {f.key === "notes"
            ? <textarea value={form[f.key]} onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                placeholder={f.placeholder}
                style={{ ...inputStyle, height: 70, resize: "vertical" }} />
            : <input value={form[f.key]} onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                placeholder={f.placeholder} style={inputStyle} />
          }
        </div>
      ))}

      <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
        <button onClick={handleSubmit} disabled={!form.name.trim()}
          style={{ ...btnStyle, background: form.name.trim() ? "#6EC47A" : "rgba(110,196,122,0.2)", color: form.name.trim() ? "#0d1117" : "rgba(255,255,255,0.3)", flex: 1 }}>
          Submit
        </button>
        <button onClick={onClose} style={{ ...btnStyle, background: "transparent", border: "1px solid rgba(255,255,255,0.15)" }}>
          Cancel
        </button>
      </div>
    </div>
  );
}

// ── Styles ───────────────────────────────────────────────────────────────────
const inputStyle = {
  width: "100%", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.12)",
  borderRadius: 4, padding: "9px 12px", color: "rgba(255,255,255,0.85)",
  fontFamily: "'IBM Plex Mono', monospace", fontSize: 13, outline: "none",
  boxSizing: "border-box",
};
const btnStyle = {
  padding: "10px 20px", borderRadius: 4, border: "none", cursor: "pointer",
  fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, letterSpacing: 1,
  transition: "all 0.15s",
};

// ── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [page, setPage] = useState("select"); // "select" | "chart"
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [rangeStart, setRangeStart] = useState(null);
  const [rangeEnd, setRangeEnd] = useState(null);
  const [manualStart, setManualStart] = useState("");
  const [manualEnd, setManualEnd] = useState("");
  const [validation, setValidation] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const selectedRows = SAMPLE_DATA.filter(r => selectedIds.has(r.id));
  const globalMin = 0;
  const globalMax = 100;

  const toggleRow = (id) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const handleRangeSelect = (s, e) => {
    setRangeStart(s);
    setRangeEnd(e);
    setManualStart(s.toFixed(2));
    setManualEnd(e.toFixed(2));
    const result = validate(selectedRows, s, e);
    setValidation(result);
    setShowForm(false);
  };

  const handleManualApply = () => {
    const s = parseFloat(manualStart);
    const e = parseFloat(manualEnd);
    if (isNaN(s) || isNaN(e) || e <= s) return;
    handleRangeSelect(s, e);
  };

  const allBooks = [...new Set(SAMPLE_DATA.map(r => r.bookName))];

  const pageStyle = {
    minHeight: "100vh",
    background: "#0d1117",
    color: "rgba(255,255,255,0.85)",
    fontFamily: "'IBM Plex Mono', monospace",
    padding: "0 0 60px 0",
  };

  const headerStyle = {
    borderBottom: "1px solid rgba(255,255,255,0.08)",
    padding: "18px 28px",
    display: "flex",
    alignItems: "center",
    gap: 16,
    background: "rgba(255,255,255,0.02)",
  };

  return (
    <div style={pageStyle}>
      <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@300;400;500;600&family=Space+Mono:wght@400;700&display=swap" rel="stylesheet" />

      {/* Header */}
      <div style={headerStyle}>
        <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#E8825A" }} />
        <span style={{ fontSize: 13, letterSpacing: 3, color: "rgba(255,255,255,0.5)" }}>
          TIMELINE VALIDATOR
        </span>
        {page === "chart" && (
          <button onClick={() => { setPage("select"); setValidation(null); setRangeStart(null); setRangeEnd(null); }}
            style={{ ...btnStyle, marginLeft: "auto", background: "transparent", border: "1px solid rgba(255,255,255,0.12)", color: "rgba(255,255,255,0.5)", fontSize: 11 }}>
            ← Back to Selection
          </button>
        )}
      </div>

      {page === "select" && (
        <div style={{ padding: "28px 28px 0" }}>
          <div style={{ marginBottom: 24 }}>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600, letterSpacing: 1 }}>Select Rows</h2>
            <p style={{ margin: "6px 0 0", fontSize: 12, color: "rgba(255,255,255,0.35)", letterSpacing: 1 }}>
              Choose the rows you want to analyze, then view on timeline
            </p>
          </div>

          {/* Legend */}
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 20 }}>
            {allBooks.map(b => (
              <div key={b} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <div style={{ width: 10, height: 10, borderRadius: 2, background: getBookColor(b, allBooks) }} />
                <span style={{ fontSize: 11, color: "rgba(255,255,255,0.4)" }}>{b}</span>
              </div>
            ))}
          </div>

          {/* Table */}
          <div style={{ border: "1px solid rgba(255,255,255,0.08)", borderRadius: 6, overflow: "hidden" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: "rgba(255,255,255,0.04)" }}>
                  {["", "ID", "BOOK NAME", "VOLUME", "START", "END"].map(h => (
                    <th key={h} style={{ padding: "10px 14px", textAlign: "left", fontSize: 10, letterSpacing: 2, color: "rgba(255,255,255,0.35)", fontWeight: 500, borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {SAMPLE_DATA.map((row, i) => {
                  const selected = selectedIds.has(row.id);
                  const color = getBookColor(row.bookName, allBooks);
                  return (
                    <tr key={row.id}
                      onClick={() => toggleRow(row.id)}
                      style={{
                        cursor: "pointer",
                        background: selected ? "rgba(255,255,255,0.05)" : i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.01)",
                        transition: "background 0.1s",
                        borderLeft: selected ? `3px solid ${color}` : "3px solid transparent",
                      }}>
                      <td style={{ padding: "10px 14px" }}>
                        <div style={{
                          width: 16, height: 16, borderRadius: 3,
                          border: `1.5px solid ${selected ? color : "rgba(255,255,255,0.2)"}`,
                          background: selected ? color : "transparent",
                          display: "flex", alignItems: "center", justifyContent: "center",
                        }}>
                          {selected && <span style={{ color: "#0d1117", fontSize: 10, fontWeight: 700 }}>✓</span>}
                        </div>
                      </td>
                      {[row.id, row.bookName, row.volumeId, row.startTime, row.endTime].map((v, vi) => (
                        <td key={vi} style={{ padding: "10px 14px", fontSize: 12, color: vi === 0 ? "rgba(255,255,255,0.3)" : vi === 1 ? color : "rgba(255,255,255,0.7)", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                          {v}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 16 }}>
            <button
              onClick={() => { if (selectedIds.size > 0) setPage("chart"); }}
              disabled={selectedIds.size === 0}
              style={{
                ...btnStyle,
                background: selectedIds.size > 0 ? "#E8825A" : "rgba(232,130,90,0.2)",
                color: selectedIds.size > 0 ? "#0d1117" : "rgba(255,255,255,0.2)",
                fontSize: 12, letterSpacing: 2,
              }}>
              VIEW ON TIMELINE →
            </button>
            <span style={{ fontSize: 11, color: "rgba(255,255,255,0.3)" }}>
              {selectedIds.size} row{selectedIds.size !== 1 ? "s" : ""} selected
            </span>
          </div>
        </div>
      )}

      {page === "chart" && (
        <div style={{ padding: "28px 28px 0" }}>
          <div style={{ marginBottom: 20 }}>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600, letterSpacing: 1 }}>Timeline View</h2>
            <p style={{ margin: "6px 0 0", fontSize: 12, color: "rgba(255,255,255,0.35)", letterSpacing: 1 }}>
              Drag on the chart to select a time range · release to validate
            </p>
          </div>

          {/* Chart */}
          <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 6, padding: "16px 0", marginBottom: 20 }}>
            <TimelineChart
              rows={selectedRows}
              onRangeSelect={handleRangeSelect}
              rangeStart={rangeStart}
              rangeEnd={rangeEnd}
              globalMin={globalMin}
              globalMax={globalMax}
            />
          </div>

          {/* Manual time input */}
          <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 6, padding: 16, marginBottom: 20 }}>
            <div style={{ fontSize: 10, letterSpacing: 2, color: "rgba(255,255,255,0.3)", marginBottom: 12 }}>MANUAL RANGE INPUT</div>
            <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
              <div>
                <label style={{ display: "block", fontSize: 10, color: "rgba(255,255,255,0.35)", marginBottom: 4 }}>START</label>
                <input value={manualStart} onChange={e => setManualStart(e.target.value)}
                  placeholder="0.00" style={{ ...inputStyle, width: 100 }} />
              </div>
              <div style={{ color: "rgba(255,255,255,0.2)", marginTop: 18 }}>→</div>
              <div>
                <label style={{ display: "block", fontSize: 10, color: "rgba(255,255,255,0.35)", marginBottom: 4 }}>END</label>
                <input value={manualEnd} onChange={e => setManualEnd(e.target.value)}
                  placeholder="100.00" style={{ ...inputStyle, width: 100 }} />
              </div>
              <button onClick={handleManualApply}
                style={{ ...btnStyle, background: "rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.7)", marginTop: 18, fontSize: 11, letterSpacing: 1 }}>
                APPLY
              </button>
            </div>
          </div>

          {/* Validation result */}
          {validation && (
            <div style={{
              border: `1px solid ${validation.valid ? "rgba(110,196,122,0.3)" : "rgba(232,130,90,0.3)"}`,
              background: validation.valid ? "rgba(110,196,122,0.06)" : "rgba(232,130,90,0.06)",
              borderRadius: 6, padding: 18, marginBottom: 20,
            }}>
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                    <div style={{
                      width: 8, height: 8, borderRadius: "50%",
                      background: validation.valid ? "#6EC47A" : "#E8825A",
                    }} />
                    <span style={{ fontSize: 11, letterSpacing: 2, color: validation.valid ? "#6EC47A" : "#E8825A" }}>
                      {validation.valid ? (validation.path === 1 ? "PATH 1 · CONTINUOUS VALID" : "PATH 2 · OVERLAP VALID") : "INVALID SELECTION"}
                    </span>
                  </div>

                  {validation.valid ? (
                    <div style={{ fontSize: 12, color: "rgba(255,255,255,0.55)", lineHeight: 1.7 }}>
                      <div>Range: <span style={{ color: "rgba(255,255,255,0.8)" }}>{rangeStart.toFixed(2)} → {rangeEnd.toFixed(2)}</span></div>
                      {validation.path === 2 && (
                        <div>Overlap window: <span style={{ color: "#6EC47A" }}>{validation.overlapStart.toFixed(2)} → {validation.overlapEnd.toFixed(2)}</span></div>
                      )}
                      <div style={{ marginTop: 6, display: "flex", flexWrap: "wrap", gap: 5 }}>
                        {validation.books.map(b => (
                          <span key={b} style={{ background: "rgba(110,196,122,0.12)", border: "1px solid rgba(110,196,122,0.25)", color: "#6EC47A", padding: "2px 7px", borderRadius: 3, fontSize: 10 }}>
                            {b.replace("__", " · ")}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div style={{ fontSize: 12, color: "rgba(255,255,255,0.55)", lineHeight: 1.6 }}>
                      {validation.error}
                    </div>
                  )}
                </div>

                {validation.valid && !showForm && (
                  <button onClick={() => setShowForm(true)}
                    style={{ ...btnStyle, background: "#6EC47A", color: "#0d1117", fontSize: 11, letterSpacing: 1 }}>
                    FILL FORM →
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Form */}
          {showForm && validation?.valid && (
            <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 6, padding: 24, marginBottom: 20 }}>
              <div style={{ fontSize: 10, letterSpacing: 2, color: "rgba(255,255,255,0.3)", marginBottom: 20 }}>SUBMISSION FORM</div>
              <SubmitForm result={validation} rangeStart={rangeStart} rangeEnd={rangeEnd} onClose={() => setShowForm(false)} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
