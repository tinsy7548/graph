// ─────────────────────────────────────────────────────────────────────────────
// validation.js
//
// TWO valid paths:
//   PATH 1 – single book+volume key in range, no time gaps  → show form
//   PATH 2 – multiple book+volume keys → find exactly ONE overlapping window
//            across all of them → show form
//            zero or multiple overlap windows → error
// ─────────────────────────────────────────────────────────────────────────────

/** Merge an array of [start, end] intervals into non-overlapping sorted intervals */
function mergeIntervals(intervals) {
  if (!intervals.length) return [];
  const sorted = [...intervals].sort((a, b) => a[0] - b[0]);
  const merged = [sorted[0]];
  for (let i = 1; i < sorted.length; i++) {
    const last = merged[merged.length - 1];
    if (sorted[i][0] <= last[1]) {
      last[1] = Math.max(last[1], sorted[i][1]);
    } else {
      merged.push([...sorted[i]]);
    }
  }
  return merged;
}

/**
 * validate(selectedRows, rangeStart, rangeEnd)
 *
 * Returns an object:
 *   { valid: false, error: string }
 *   { valid: true, path: 1, books: string[], label: string }
 *   { valid: true, path: 2, books: string[], label: string,
 *     overlapStart: number, overlapEnd: number }
 */
export function validate(selectedRows, rangeStart, rangeEnd) {
  // 1. Filter rows that intersect the selected range
  const inRange = selectedRows.filter(
    (r) => r.startTime < rangeEnd && r.endTime > rangeStart
  );

  if (inRange.length === 0) {
    return { valid: false, error: "No selected rows fall within this time range." };
  }

  // Clip each row to the selected range and build a unique key
  const clipped = inRange.map((r) => ({
    ...r,
    key: `${r.bookName}__${r.volumeId}`,
    clippedStart: Math.max(r.startTime, rangeStart),
    clippedEnd:   Math.min(r.endTime,   rangeEnd),
  }));

  const uniqueKeys = [...new Set(clipped.map((c) => c.key))];

  // ── PATH 1: single book+volume ───────────────────────────────────────────
  if (uniqueKeys.length === 1) {
    const segs = clipped.sort((a, b) => a.clippedStart - b.clippedStart);
    let cursor = rangeStart;

    for (const seg of segs) {
      if (seg.clippedStart > cursor + 0.001) {
        return {
          valid: false,
          error: `Gap detected between ${cursor.toFixed(1)} and ${seg.clippedStart.toFixed(1)}. ` +
                 `Reduce the range or add another row to fill the gap.`,
        };
      }
      cursor = Math.max(cursor, seg.clippedEnd);
    }

    if (cursor < rangeEnd - 0.001) {
      return {
        valid: false,
        error: `Coverage ends at ${cursor.toFixed(1)} but range ends at ${rangeEnd.toFixed(1)}. ` +
               `Reduce the end of the range.`,
      };
    }

    return {
      valid: true,
      path: 1,
      label: "Continuous Single Path",
      books: uniqueKeys,
      overlapStart: null,
      overlapEnd:   null,
    };
  }

  // ── PATH 2: multiple book+volume combos ──────────────────────────────────
  // Group clipped intervals by key, then merge each key's intervals
  const byKey = {};
  for (const seg of clipped) {
    if (!byKey[seg.key]) byKey[seg.key] = [];
    byKey[seg.key].push([seg.clippedStart, seg.clippedEnd]);
  }
  const mergedByKey = {};
  for (const k of uniqueKeys) mergedByKey[k] = mergeIntervals(byKey[k]);

  // Collect all unique time-boundary points across every key
  const allPoints = new Set([rangeStart, rangeEnd]);
  for (const k of uniqueKeys) {
    for (const [s, e] of mergedByKey[k]) {
      allPoints.add(s);
      allPoints.add(e);
    }
  }
  const sortedPoints = [...allPoints].sort((a, b) => a - b);

  // Find sub-intervals where EVERY key has coverage
  const overlapSegs = [];
  for (let i = 0; i < sortedPoints.length - 1; i++) {
    const mid = (sortedPoints[i] + sortedPoints[i + 1]) / 2;
    const allCover = uniqueKeys.every((k) =>
      mergedByKey[k].some(([s, e]) => s <= mid && mid <= e)
    );
    if (allCover) overlapSegs.push([sortedPoints[i], sortedPoints[i + 1]]);
  }

  const mergedOverlap = mergeIntervals(overlapSegs);

  if (mergedOverlap.length === 0) {
    return {
      valid: false,
      error: "No overlapping time window found among all selected book/volume combinations. " +
             "They must share a common time period.",
    };
  }

  if (mergedOverlap.length > 1) {
    return {
      valid: false,
      error: `${mergedOverlap.length} separate overlap windows found — there should be exactly one. ` +
             `Reduce the time range or add a row to bridge the gap between overlaps.`,
    };
  }

  return {
    valid: true,
    path: 2,
    label: "Multi-Source Overlap Path",
    books: uniqueKeys,
    overlapStart: mergedOverlap[0][0],
    overlapEnd:   mergedOverlap[0][1],
  };
}
