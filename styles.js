// ─────────────────────────────────────────────────────────────────────────────
// styles.js  –  shared inline-style tokens used across components
// ─────────────────────────────────────────────────────────────────────────────

export const colors = {
  bg:          "#0d1117",
  surface:     "rgba(255,255,255,0.02)",
  border:      "rgba(255,255,255,0.08)",
  borderLight: "rgba(255,255,255,0.05)",
  textPrimary: "rgba(255,255,255,0.85)",
  textMuted:   "rgba(255,255,255,0.4)",
  textDim:     "rgba(255,255,255,0.25)",
  accent:      "#E8825A",
  success:     "#6EC47A",
  error:       "#E8825A",
};

export const fonts = {
  mono: "'IBM Plex Mono', monospace",
};

export const inputStyle = {
  width: "100%",
  background: "rgba(255,255,255,0.05)",
  border: `1px solid rgba(255,255,255,0.12)`,
  borderRadius: 4,
  padding: "9px 12px",
  color: "rgba(255,255,255,0.85)",
  fontFamily: fonts.mono,
  fontSize: 13,
  outline: "none",
  boxSizing: "border-box",
};

export const btnBase = {
  padding: "10px 20px",
  borderRadius: 4,
  border: "none",
  cursor: "pointer",
  fontFamily: fonts.mono,
  fontSize: 12,
  letterSpacing: 1,
  transition: "all 0.15s",
};

export const card = {
  background: colors.surface,
  border: `1px solid ${colors.border}`,
  borderRadius: 6,
  padding: 16,
};
