// ─────────────────────────────────────────────────────────────────────────────
// SelectionPage.jsx
//
// Page 1 of the app.
// Shows a table of all rows from SAMPLE_DATA.  The user clicks rows to
// toggle them into the selection set, then presses "View on Timeline".
// ─────────────────────────────────────────────────────────────────────────────

import { SAMPLE_DATA, getBookColor } from "../data/sampleData";
import { fonts, btnBase, colors } from "../utils/styles";

const ALL_BOOKS = [...new Set(SAMPLE_DATA.map((r) => r.bookName))];

const COLUMNS = ["", "ID", "BOOK NAME", "VOLUME", "START", "END"];

export default function SelectionPage({ selectedIds, onToggle, onNavigate }) {
  return (
    <div style={{ padding: "28px 28px 0" }}>

      {/* Page heading */}
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600, letterSpacing: 1, color: colors.textPrimary }}>
          Select Rows
        </h2>
        <p style={{ margin: "6px 0 0", fontSize: 12, color: colors.textMuted, letterSpacing: 1 }}>
          Choose the rows you want to analyze, then view on timeline
        </p>
      </div>

      {/* Book color legend */}
      <div style={{ display: "flex", gap: 18, flexWrap: "wrap", marginBottom: 20 }}>
        {ALL_BOOKS.map((b) => (
          <div key={b} style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{ width: 10, height: 10, borderRadius: 2, background: getBookColor(b), flexShrink: 0 }} />
            <span style={{ fontSize: 11, color: colors.textMuted, fontFamily: fonts.mono }}>{b}</span>
          </div>
        ))}
      </div>

      {/* Table */}
      <div style={{
        border: `1px solid ${colors.border}`,
        borderRadius: 6,
        overflow: "hidden",
        marginBottom: 22,
      }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "rgba(255,255,255,0.04)" }}>
              {COLUMNS.map((h) => (
                <th key={h} style={{
                  padding: "10px 14px",
                  textAlign: "left",
                  fontSize: 10,
                  letterSpacing: 2,
                  color: colors.textMuted,
                  fontWeight: 500,
                  fontFamily: fonts.mono,
                  borderBottom: `1px solid ${colors.border}`,
                }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SAMPLE_DATA.map((row, i) => {
              const selected = selectedIds.has(row.id);
              const color    = getBookColor(row.bookName);

              return (
                <tr
                  key={row.id}
                  onClick={() => onToggle(row.id)}
                  style={{
                    cursor: "pointer",
                    background: selected
                      ? "rgba(255,255,255,0.045)"
                      : i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.01)",
                    borderLeft: selected ? `3px solid ${color}` : "3px solid transparent",
                    transition: "background 0.1s",
                  }}
                >
                  {/* Checkbox cell */}
                  <td style={{ padding: "10px 14px" }}>
                    <div style={{
                      width: 16, height: 16, borderRadius: 3,
                      border: `1.5px solid ${selected ? color : "rgba(255,255,255,0.22)"}`,
                      background: selected ? color : "transparent",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      transition: "all 0.12s",
                    }}>
                      {selected && (
                        <span style={{ color: "#0d1117", fontSize: 10, fontWeight: 700, lineHeight: 1 }}>✓</span>
                      )}
                    </div>
                  </td>

                  {/* Data cells */}
                  {[row.id, row.bookName, row.volumeId, row.startTime, row.endTime].map((v, vi) => (
                    <td key={vi} style={{
                      padding: "10px 14px",
                      fontSize: 12,
                      fontFamily: fonts.mono,
                      color: vi === 0 ? "rgba(255,255,255,0.28)"
                           : vi === 1 ? color
                           : "rgba(255,255,255,0.72)",
                      borderBottom: `1px solid ${colors.borderLight}`,
                    }}>
                      {v}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Bottom action row */}
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <button
          onClick={onNavigate}
          disabled={selectedIds.size === 0}
          style={{
            ...btnBase,
            background: selectedIds.size > 0 ? "#E8825A" : "rgba(232,130,90,0.18)",
            color:      selectedIds.size > 0 ? "#0d1117" : "rgba(255,255,255,0.22)",
            fontSize: 12, letterSpacing: 2,
          }}
        >
          VIEW ON TIMELINE →
        </button>
        <span style={{ fontSize: 11, color: colors.textMuted, fontFamily: fonts.mono }}>
          {selectedIds.size} row{selectedIds.size !== 1 ? "s" : ""} selected
        </span>
      </div>
    </div>
  );
}
