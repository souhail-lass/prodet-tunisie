'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/**
 * Horizontally scrolling chip row that brings its `.is-active` chip into view
 * on mount. Sets scrollLeft directly rather than calling scrollIntoView, which
 * would also scroll the page vertically.
 */
export function ChipRail({ children, label }: { children: ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const rail = ref.current;
    const active = rail?.querySelector<HTMLElement>('.is-active');
    if (!rail || !active) return;
    const offset = active.offsetLeft - (rail.clientWidth - active.offsetWidth) / 2;
    rail.scrollLeft = Math.max(0, offset);
  }, []);

  return (
    <div className="chip-rail" ref={ref} role="navigation" aria-label={label}>
      {children}
    </div>
  );
}
