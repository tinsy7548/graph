// ─────────────────────────────────────────────────────────────────────────────
// SubmitForm.jsx
//
// Shown after a valid time-range selection.  Displays:
//   – a summary of the validation result (path type, range, book tags)
//   – name / email / notes fields
//   – Submit + Cancel buttons
//   – A success state after submission
// ─────────────────────────────────────────────────────────────────────────────

import { useState } from "react";
import { inputStyle, btnBase, fonts, colors } from "../utils/styles";

export default function SubmitForm({ validation, rangeStart, rangeEnd, onClose }) {
  const [form, setForm]           = useState({ name: "", email: "", notes: "" });
  const [submitted, setSubmitted] = useState(false);

  const update = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));
  const canSubmit = form.name.trim().length > 0;

  if (submitted) {
    return (
      <div style={{ textAlign: "center", padding: "28px 0" }}>
        <div style={{ fontSize: 38, marginBottom: 12 }}>✓</div>
        <div style={{ color: "#6EC47A", fontSize: 16, fontFamily: fonts.mono, letterSpacing: 1, marginBottom: 6 }}>
          Submitted successfully
        </div>
        <div style={{ color: colors.textMuted, fontSize: 11, fontFamily: fonts.mono, marginBottom: 24 }}>
          {validation.label} · {rangeStart.toFixed(2)} → {rangeEnd.toFixed(2)}
        </div>
        <button onClick={onClose} style={{ ...btnBase, background: "rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.7)" }}>
          Close
        </button>
      </div>
    );
  }

  return (
    <div>
      {/* Summary */}
      <div style={{ marginBottom: 22 }}>
        <div style={{ fontSize: 10, letterSpacing: 2, color: "#6EC47A", fontFamily: fonts.mono, marginBottom: 4 }}>
          {validation.path === 1 ? "PATH 1 · CONTINUOUS" : "PATH 2 · MULTI-SOURCE OVERLAP"}
        </div>
        <div style={{ fontSize: 11, color: colors.textMuted, fontFamily: fonts.mono, marginBottom: 8 }}>
          Range: {rangeStart.toFixed(2)} → {rangeEnd.toFixed(2)}
          {validation.path === 2 && (
            <span style={{ marginLeft: 12, color: "#6EC47A" }}>
              Overlap: {validation.overlapStart.toFixed(2)} → {validation.overlapEnd.toFixed(2)}
            </span>
          )}
        </div>

        {/* Book tags */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {validation.books.map((b) => (
            <span key={b} style={{
              background: "rgba(110,196,122,0.12)",
              border: "1px solid rgba(110,196,122,0.28)",
              color: "#6EC47A",
              padding: "2px 8px", borderRadius: 3,
              fontSize: 10, fontFamily: fonts.mono,
            }}>
              {b.replace("__", " · ")}
            </span>
          ))}
        </div>
      </div>

      {/* Fields */}
      {[
        { key: "name",  label: "FULL NAME", placeholder: "Enter your name",       type: "text"     },
        { key: "email", label: "EMAIL",     placeholder: "your@email.com",        type: "email"    },
        { key: "notes", label: "NOTES",     placeholder: "Additional notes…",     type: "textarea" },
      ].map(({ key, label, placeholder, type }) => (
        <div key={key} style={{ marginBottom: 14 }}>
          <label style={{
            display: "block", fontSize: 10, letterSpacing: 2,
            color: colors.textMuted, fontFamily: fonts.mono, marginBottom: 5,
          }}>
            {label}
          </label>
          {type === "textarea" ? (
            <textarea
              value={form[key]}
              onChange={update(key)}
              placeholder={placeholder}
              style={{ ...inputStyle, height: 72, resize: "vertical" }}
            />
          ) : (
            <input
              type={type}
              value={form[key]}
              onChange={update(key)}
              placeholder={placeholder}
              style={inputStyle}
            />
          )}
        </div>
      ))}

      {/* Actions */}
      <div style={{ display: "flex", gap: 10, marginTop: 22 }}>
        <button
          onClick={() => setSubmitted(true)}
          disabled={!canSubmit}
          style={{
            ...btnBase,
            flex: 1,
            background: canSubmit ? "#6EC47A" : "rgba(110,196,122,0.15)",
            color:      canSubmit ? "#0d1117" : "rgba(255,255,255,0.25)",
            fontSize: 11, letterSpacing: 1,
          }}
        >
          Submit
        </button>
        <button
          onClick={onClose}
          style={{
            ...btnBase,
            background: "transparent",
            border: `1px solid rgba(255,255,255,0.14)`,
            color: colors.textMuted,
          }}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
