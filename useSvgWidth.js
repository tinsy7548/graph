// ─────────────────────────────────────────────────────────────────────────────
// useSvgWidth.js
//
// Custom hook: watches the parent <svg> element and returns its current
// pixel width.  Used by all chart sub-components so they can convert
// time values to pixel positions responsively.
// ─────────────────────────────────────────────────────────────────────────────

import { useRef, useState, useEffect } from "react";

export function useSvgWidth(fallback = 800) {
  const ref = useRef(null);
  const [width, setWidth] = useState(fallback);

  useEffect(() => {
    const svg = ref.current?.ownerSVGElement ?? ref.current;
    if (!svg) return;

    const obs = new ResizeObserver(() => {
      setWidth(svg.getBoundingClientRect().width);
    });
    obs.observe(svg);
    // Read immediately in case ResizeObserver fires late
    setWidth(svg.getBoundingClientRect().width);

    return () => obs.disconnect();
  }, []);

  return { ref, width };
}
