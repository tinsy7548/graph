// ─────────────────────────────────────────────────────────────────────────────
// App.jsx  –  root component
//
// Responsibilities:
//   1. Track which page is active ("select" | "chart")
//   2. Track the set of selected row IDs
//   3. Pass the right props down to SelectionPage and ChartPage
//   4. Render the persistent top header / nav bar
// ─────────────────────────────────────────────────────────────────────────────

import { useState } from "react";
import SelectionPage from "./components/SelectionPage";
import ChartPage     from "./components/ChartPage";
import { SAMPLE_DATA } from "./data/sampleData";
import { fonts, btnBase, colors } from "./utils/styles";

export default function App() {
  const [page, setPage]           = useState("select"); // "select" | "chart"
  const [selectedIds, setSelectedIds] = useState(new Set());

  // Toggle a row ID in / out of the selection set
  const toggleRow = (id) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  // Rows whose IDs are in selectedIds
  const selectedRows = SAMPLE_DATA.filter((r) => selectedIds.has(r.id));

  // Navigate to chart page (guard: must have at least one row)
  const goToChart = () => { if (selectedIds.size > 0) setPage("chart"); };

  // Navigate back and reset validation state
  const goToSelect = () => setPage("select");

  return (
    <div style={{
      minHeight: "100vh",
      background: colors.bg,
      color: colors.textPrimary,
      fontFamily: fonts.mono,
      paddingBottom: 60,
    }}>
      {/* Google Fonts */}
      <link
        href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@300;400;500;600&display=swap"
        rel="stylesheet"
      />

      {/* ── Top header bar ──────────────────────────────────────────────────── */}
      <div style={{
        borderBottom: `1px solid ${colors.border}`,
        padding: "16px 28px",
        display: "flex",
        alignItems: "center",
        gap: 14,
        background: "rgba(255,255,255,0.02)",
      }}>
        {/* Brand dot */}
        <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#E8825A", flexShrink: 0 }} />

        <span style={{ fontSize: 12, letterSpacing: 3, color: "rgba(255,255,255,0.45)" }}>
          TIMELINE VALIDATOR
        </span>

        {/* Breadcrumb */}
        <span style={{ fontSize: 11, color: "rgba(255,255,255,0.2)", marginLeft: 4 }}>
          {page === "select" ? "/ select rows" : "/ timeline + validation"}
        </span>

        {/* Back button — only on chart page */}
        {page === "chart" && (
          <button
            onClick={goToSelect}
            style={{
              ...btnBase,
              marginLeft: "auto",
              background: "transparent",
              border: `1px solid rgba(255,255,255,0.12)`,
              color: "rgba(255,255,255,0.45)",
              fontSize: 11,
              letterSpacing: 1,
            }}
          >
            ← Back to Selection
          </button>
        )}
      </div>

      {/* ── Page content ────────────────────────────────────────────────────── */}
      {page === "select" && (
        <SelectionPage
          selectedIds={selectedIds}
          onToggle={toggleRow}
          onNavigate={goToChart}
        />
      )}

      {page === "chart" && (
        <ChartPage selectedRows={selectedRows} />
      )}
    </div>
  );
}
