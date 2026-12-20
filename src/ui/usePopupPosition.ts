import {useLayoutEffect, type RefObject} from 'react';

/** Pick the roomier side of the trigger, clipped by every scrolling ancestor. */
export function usePopupPosition(
  open: boolean, anchor: RefObject<HTMLElement | null>, popup: RefObject<HTMLElement | null>,
  limit: number, itemCount: number, measureContents = true,
) {
  useLayoutEffect(() => {
    if (!open) return;
    function fit(event?: Event) {
      const control = anchor.current;
      const panel = popup.current;
      if (!control || !panel || (event?.target instanceof Node && panel.contains(event.target))) return;
      const rect = control.getBoundingClientRect();
      let top = 0;
      let bottom = window.innerHeight;
      for (let parent = control.parentElement; parent; parent = parent.parentElement) {
        if (!/(auto|scroll|hidden|clip)/.test(getComputedStyle(parent).overflowY)) continue;
        const bounds = parent.getBoundingClientRect();
        top = Math.max(top, bounds.top + parent.clientTop);
        bottom = Math.min(bottom, bounds.top + parent.clientTop + parent.clientHeight);
      }
      const below = bottom - rect.bottom - 8;
      const above = rect.top - top - 8;
      const height = measureContents ? Math.min(limit, panel.scrollHeight + 2) : limit;
      const up = below < height && above > below;
      panel.dataset.side = up ? 'top' : 'bottom';
      panel.style.setProperty('--momo-picker-height', Math.max(0, Math.min(limit, up ? above : below)) + 'px');
    }
    fit();
    window.addEventListener('resize', fit);
    document.addEventListener('scroll', fit, true);
    return () => {
      window.removeEventListener('resize', fit);
      document.removeEventListener('scroll', fit, true);
    };
  }, [open, anchor, popup, limit, itemCount, measureContents]);
}
