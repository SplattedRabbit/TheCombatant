/**
 * @module    useAnchoredPopover
 * @summary   Shared hook for header-anchored popovers: handles outside-click dismissal and
 *            viewport-aware left/right alignment accounting for `--app-scale`.
 * @exports   useAnchoredPopover
 */

import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const DEFAULT_VIEWPORT_MARGIN = 8;

export function useAnchoredPopover(
  popoverWidth: number,
  isOpen: boolean,
  onClose: () => void,
  viewportMargin: number = DEFAULT_VIEWPORT_MARGIN
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [align, setAlign] = useState<'left' | 'right'>('right');
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Close popover on outside click
  useEffect(() => {
    if (!isOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onCloseRef.current();
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isOpen]);

  // Keep popover within viewport bounds
  useLayoutEffect(() => {
    if (!isOpen || !containerRef.current) return;

    const updateAlignment = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const rawScale = parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue('--app-scale')
      );
      const scale = Number.isFinite(rawScale) && rawScale > 0 ? rawScale : 1;
      const scaledWidth = popoverWidth * scale;

      const fitsRightAligned = rect.right - scaledWidth >= viewportMargin;
      const fitsLeftAligned = rect.left + scaledWidth <= window.innerWidth - viewportMargin;

      if (!fitsRightAligned && fitsLeftAligned) {
        setAlign('left');
      } else if (fitsRightAligned) {
        setAlign('right');
      } else {
        const spaceIfLeftAligned = window.innerWidth - rect.left;
        setAlign(spaceIfLeftAligned > rect.right ? 'left' : 'right');
      }
    };

    updateAlignment();
    window.addEventListener('resize', updateAlignment);
    return () => window.removeEventListener('resize', updateAlignment);
  }, [isOpen, popoverWidth, viewportMargin]);

  return { containerRef, align };
}
