// ─────────────────────────────────────────────────────────────────────────────
// ValidationBanner.jsx
//
// Displays the result of auto-validation after the user selects a time range.
//
//  ✔  valid   → green banner showing path type, range, books, and a
//               "Fill Form" button
//  ✖  invalid → amber banner with a plain-English explanation of what
//               went wrong and what to do
// ─────────────────────────────────────────────────────────────────────────────

import { fonts, btnBase } from "../utils/styles";

export default function ValidationBanner({
  validation,    // object returned by validate() or null
  rangeStart,
  rangeEnd,
  onOpenForm,    // () => void
}) {
  if (!validation) return null;

  const { valid, error, path, books, overlapStart, overlapEnd } = validation;

  const borderColor = valid ? "rgba(110,196,122,0.35)" : "rgba(232,130,90,0.35)";
  const bgColor     = valid ? "rgba(110,196,122,0.06)" : "rgba(232,130,90,0.06)";
  const dotColor    = valid ? "#6EC47A" : "#E8825A";
  const labelColor  = valid ? "#6EC47A" : "#E8825A";

  const pathLabel = valid
    ? (path === 1 ? "PATH 1 · CONTINUOUS" : "PATH 2 · MULTI-SOURCE OVERLAP")
    : "INVALID SELECTION";

  return (
    <div style={{
      border: `1px solid ${borderColor}`,
      background: bgColor,
      borderRadius: 6,
      padding: "16px 20px",
      marginBottom: 20,
    }}>
      {/* Header row */}
      <div style={{ display: "flex", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>
        <div style={{ flex: 1 }}>

          {/* Status dot + label */}
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: dotColor, flexShrink: 0 }} />
            <span style={{ fontSize: 11, letterSpacing: 2, color: labelColor, fontFamily: fonts.mono }}>
              {pathLabel}
            </span>
          </div>

          {valid ? (
            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.55)", lineHeight: 1.8, fontFamily: fonts.mono }}>
              {/* Range */}
              <div>
                Range:{" "}
                <span style={{ color: "rgba(255,255,255,0.85)" }}>
                  {rangeStart.toFixed(2)} → {rangeEnd.toFixed(2)}
                </span>
              </div>

              {/* Overlap window (path 2 only) */}
              {path === 2 && (
                <div>
                  Overlap window:{" "}
                  <span style={{ color: "#6EC47A" }}>
                    {overlapStart.toFixed(2)} → {overlapEnd.toFixed(2)}
                  </span>
                </div>
              )}

              {/* Book tags */}
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                {books.map((b) => (
                  <span key={b} style={{
                    background: "rgba(110,196,122,0.12)",
                    border: "1px solid rgba(110,196,122,0.28)",
                    color: "#6EC47A",
                    padding: "2px 8px",
                    borderRadius: 3,
                    fontSize: 10,
                    fontFamily: fonts.mono,
                  }}>
                    {b.replace("__", " · ")}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.6)", lineHeight: 1.7, fontFamily: fonts.mono }}>
              {error}
            </div>
          )}
        </div>

        {/* CTA – only shown when valid */}
        {valid && (
          <button
            onClick={onOpenForm}
            style={{
              ...btnBase,
              background: "#6EC47A",
              color: "#0d1117",
              fontSize: 11,
              letterSpacing: 1,
              flexShrink: 0,
            }}
          >
            FILL FORM →
          </button>
        )}
      </div>
    </div>
  );
}
