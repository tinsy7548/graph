// ─────────────────────────────────────────────────────────────────────────────
// sampleData.js
// Replace SAMPLE_DATA with a fetch from your real API.
// Shape required: { id, bookName, volumeId, startTime, endTime }
// ─────────────────────────────────────────────────────────────────────────────

export const SAMPLE_DATA = [
  { id: 1, bookName: "Alpha Chronicles", volumeId: "V1", startTime: 0,  endTime: 40 },
  { id: 2, bookName: "Alpha Chronicles", volumeId: "V2", startTime: 38, endTime: 80 },
  { id: 3, bookName: "Beta Journals",    volumeId: "V1", startTime: 10, endTime: 55 },
  { id: 4, bookName: "Beta Journals",    volumeId: "V2", startTime: 53, endTime: 90 },
  { id: 5, bookName: "Gamma Records",   volumeId: "V1", startTime: 60, endTime: 100 },
  { id: 6, bookName: "Delta Files",     volumeId: "V1", startTime: 20, endTime: 70 },
  { id: 7, bookName: "Delta Files",     volumeId: "V2", startTime: 68, endTime: 95 },
  { id: 8, bookName: "Epsilon Notes",   volumeId: "V1", startTime: 5,  endTime: 30 },
];

export const GLOBAL_MIN = 0;
export const GLOBAL_MAX = 100;

export const PALETTE = [
  "#E8825A", // warm orange
  "#5A9BE8", // sky blue
  "#6EC47A", // mint green
  "#C45AE8", // violet
  "#E8C45A", // gold
  "#5AE8D4", // teal
  "#E85A7A", // rose
  "#A0E85A", // lime
];

/** Returns the hex color assigned to a given book name */
export function getBookColor(bookName) {
  const allBooks = [...new Set(SAMPLE_DATA.map((r) => r.bookName))];
  const idx = allBooks.indexOf(bookName);
  return PALETTE[idx % PALETTE.length];
}
