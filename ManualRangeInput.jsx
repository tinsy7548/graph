// ─────────────────────────────────────────────────────────────────────────────
// ManualRangeInput.jsx
//
// Two text inputs (start / end) that let the user type a time range directly
// instead of dragging on the chart.  Pressing "Apply" fires onApply(s, e).
//
// The parent keeps `manualStart` and `manualEnd` in state so the inputs stay
// in sync when the chart brush updates them via onRangeSelect.
// ─────────────────────────────────────────────────────────────────────────────

import { inputStyle, btnBase, fonts, colors } from "../utils/styles";

export default function ManualRangeInput({
  manualStart, setManualStart,
  manualEnd,   setManualEnd,
  onApply,
}) {
  const handleApply = () => {
    const s = parseFloat(manualStart);
    const e = parseFloat(manualEnd);
    if (!isNaN(s) && !isNaN(e) && e > s) onApply(s, e);
  };

  return (
    <div style={{
      background: colors.surface,
      border: `1px solid ${colors.border}`,
      borderRadius: 6,
      padding: 16,
      marginBottom: 20,
    }}>
      {/* Section title */}
      <div style={{
        fontSize: 10, letterSpacing: 2,
        color: colors.textMuted,
        fontFamily: fonts.mono,
        marginBottom: 14,
      }}>
        MANUAL RANGE INPUT
      </div>

      <div style={{ display: "flex", gap: 10, alignItems: "flex-end", flexWrap: "wrap" }}>
        {/* Start */}
        <div>
          <label style={{
            display: "block", fontSize: 10,
            color: colors.textMuted, fontFamily: fonts.mono, marginBottom: 5,
          }}>
            START
          </label>
          <input
            value={manualStart}
            onChange={(e) => setManualStart(e.target.value)}
            placeholder="0.00"
            style={{ ...inputStyle, width: 100 }}
          />
        </div>

        {/* Arrow separator */}
        <div style={{ color: colors.textDim, fontFamily: fonts.mono, paddingBottom: 10 }}>→</div>

        {/* End */}
        <div>
          <label style={{
            display: "block", fontSize: 10,
            color: colors.textMuted, fontFamily: fonts.mono, marginBottom: 5,
          }}>
            END
          </label>
          <input
            value={manualEnd}
            onChange={(e) => setManualEnd(e.target.value)}
            placeholder="100.00"
            style={{ ...inputStyle, width: 100 }}
          />
        </div>

        {/* Apply button */}
        <button
          onClick={handleApply}
          style={{
            ...btnBase,
            background: "rgba(255,255,255,0.07)",
            color: "rgba(255,255,255,0.7)",
            fontSize: 11,
            letterSpacing: 1,
            border: `1px solid rgba(255,255,255,0.12)`,
          }}
        >
          APPLY
        </button>
      </div>
    </div>
  );
}
