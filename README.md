# Timeline Validator

A React app for selecting book/volume rows, visualizing them on a Gantt-style
timeline, drag-selecting a time range, and auto-validating that range against
two possible paths.

---

## File Structure

```
src/
├── App.jsx                        ← Root: page routing + shared selectedIds state
│
├── data/
│   └── sampleData.js              ← SAMPLE_DATA array, color palette, getBookColor()
│                                     → swap this for a real API fetch
│
├── utils/
│   ├── validation.js              ← Pure validation logic (no React)
│   │                                 validate(selectedRows, start, end) → result
│   └── styles.js                  ← Shared inline-style tokens (colors, fonts, etc.)
│
├── hooks/
│   └── useSvgWidth.js             ← ResizeObserver hook: returns live SVG pixel width
│
└── components/
    ├── SelectionPage.jsx          ← Page 1: table of all rows, checkboxes, "View" btn
    ├── ChartPage.jsx              ← Page 2: chart + manual input + banner + form
    │
    ├── TimelineChart.jsx          ← SVG chart shell + drag-to-select logic
    ├── RowBar.jsx                 ← One horizontal colored bar per selected row
    ├── TimeAxis.jsx               ← Bottom time axis (ticks + labels)
    ├── BrushOverlay.jsx           ← Yellow translucent selected-range rectangle
    ├── HoverLine.jsx              ← Dashed cursor-following time indicator
    │
    ├── ValidationBanner.jsx       ← Green (valid) or amber (invalid) result panel
    ├── ManualRangeInput.jsx       ← START / END text inputs + Apply button
    └── SubmitForm.jsx             ← Name / email / notes form + success state
```

---

## Validation Logic  (`utils/validation.js`)

**Path 1 — Continuous single source**
- Only ONE unique `bookName + volumeId` combination overlaps the range
- No time gaps within that range
- → Valid: show form

**Path 2 — Multi-source overlap**
- TWO OR MORE unique `bookName + volumeId` combos overlap the range
- Find sub-intervals where ALL combos have simultaneous coverage
- Exactly ONE such overlap window → Valid: show form
- Zero overlap windows → Error: "no shared time window"
- More than one overlap window → Error: "gap between overlap windows"

---

## Connecting Your Real Database

Replace `SAMPLE_DATA` in `src/data/sampleData.js` with a fetch:

```js
export async function fetchRows() {
  const res = await fetch("/api/rows");
  return res.json(); // must return [{ id, bookName, volumeId, startTime, endTime }]
}
```

Then in `App.jsx`, call `fetchRows()` inside a `useEffect` and store the result
in state instead of importing `SAMPLE_DATA` directly.

---

## Setup

```bash
npm create vite@latest timeline-validator -- --template react
cd timeline-validator
# copy the src/ folder here
npm install
npm run dev
```
