// ─────────────────────────────────────────────────────────────────────────────
// ChartPage.jsx
//
// Page 2 of the app.  Contains:
//   – TimelineChart   (drag-to-select brush, renders selected rows)
//   – ManualRangeInput (text inputs to type a range directly)
//   – ValidationBanner (auto-validation result after every range change)
//   – SubmitForm       (shown when validation is successful)
// ─────────────────────────────────────────────────────────────────────────────

import { useState } from "react";
import TimelineChart    from "./TimelineChart";
import ManualRangeInput from "./ManualRangeInput";
import ValidationBanner from "./ValidationBanner";
import SubmitForm       from "./SubmitForm";
import { validate }     from "../utils/validation";
import { GLOBAL_MIN, GLOBAL_MAX } from "../data/sampleData";
import { fonts, colors, card } from "../utils/styles";

export default function ChartPage({ selectedRows }) {
  // Committed time range (null until user makes a selection)
  const [rangeStart, setRangeStart] = useState(null);
  const [rangeEnd,   setRangeEnd]   = useState(null);

  // Mirror the range in text inputs so the user can also edit manually
  const [manualStart, setManualStart] = useState("");
  const [manualEnd,   setManualEnd]   = useState("");

  // Result from validate() — null until a range is chosen
  const [validation, setValidation] = useState(null);

  // Whether to show the submission form below the banner
  const [showForm, setShowForm] = useState(false);

  // ── Range update (from either chart drag or manual input) ────────────────
  const applyRange = (s, e) => {
    setRangeStart(s);
    setRangeEnd(e);
    setManualStart(s.toFixed(2));
    setManualEnd(e.toFixed(2));
    setValidation(validate(selectedRows, s, e));
    setShowForm(false); // reset form when range changes
  };

  return (
    <div style={{ padding: "28px 28px 0" }}>

      {/* Page heading */}
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600, letterSpacing: 1, color: colors.textPrimary }}>
          Timeline View
        </h2>
        <p style={{ margin: "6px 0 0", fontSize: 12, color: colors.textMuted, letterSpacing: 1 }}>
          Drag on the chart to select a time range · release to validate instantly
        </p>
      </div>

      {/* ── Chart ──────────────────────────────────────────────────────────── */}
      <div style={{ ...card, padding: "16px 0", marginBottom: 20 }}>
        <TimelineChart
          rows={selectedRows}
          globalMin={GLOBAL_MIN}
          globalMax={GLOBAL_MAX}
          rangeStart={rangeStart}
          rangeEnd={rangeEnd}
          onRangeSelect={applyRange}
        />
      </div>

      {/* ── Manual text input ───────────────────────────────────────────────── */}
      <ManualRangeInput
        manualStart={manualStart} setManualStart={setManualStart}
        manualEnd={manualEnd}     setManualEnd={setManualEnd}
        onApply={applyRange}
      />

      {/* ── Validation result ───────────────────────────────────────────────── */}
      <ValidationBanner
        validation={validation}
        rangeStart={rangeStart}
        rangeEnd={rangeEnd}
        onOpenForm={() => setShowForm(true)}
      />

      {/* ── Submission form (only when valid & user clicked Fill Form) ──────── */}
      {showForm && validation?.valid && (
        <div style={{ ...card, padding: 24, marginBottom: 20 }}>
          <div style={{ fontSize: 10, letterSpacing: 2, color: colors.textMuted, fontFamily: fonts.mono, marginBottom: 20 }}>
            SUBMISSION FORM
          </div>
          <SubmitForm
            validation={validation}
            rangeStart={rangeStart}
            rangeEnd={rangeEnd}
            onClose={() => setShowForm(false)}
          />
        </div>
      )}
    </div>
  );
}
