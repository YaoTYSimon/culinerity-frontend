import { useEffect, useRef, type PointerEvent, type RefObject } from 'react';
import { MAP_VIEWBOX, panViewBox, zoomViewBoxAt, type ViewBox } from '@culinerity/core';

type Point = { x: number; y: number };
type Gesture = { from: Point; spread: number; vb: ViewBox; far: boolean };

const middle = ([a, b = a]: Point[]): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const spread = ([a, b = a]: Point[]) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * Drag to pan and pinch to zoom, from pointer events. One finger sliding up or down still scrolls the page (the box is
 * `touch-action: pan-y`); two fingers belong to the map. `wasDrag` says the last press moved, so it was not a tap.
 */
export function useMapGestures(box: RefObject<HTMLElement | null>, vb: ViewBox, set: (next: ViewBox) => void) {
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<Gesture | null>(null);
  const wasDrag = useRef(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    // Two fingers sliding together would otherwise scroll the page and cancel the pinch.
    const hold = (e: TouchEvent) => { if (e.touches.length > 1) e.preventDefault(); };
    el.addEventListener('touchmove', hold, { passive: false });
    return () => el.removeEventListener('touchmove', hold);
  }, [box]);

  const held = () => [...pointers.current.values()].slice(0, 2);
  const begin = (from: ViewBox, far: boolean) => {
    const p = held();
    gesture.current = p.length ? { from: middle(p), spread: spread(p), vb: from, far } : null;
  };

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    // A first finger or the mouse starts over, in case an earlier release was never heard.
    if (e.isPrimary) pointers.current.clear();
    if (pointers.current.size === 0) wasDrag.current = false;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    begin(vb, pointers.current.size > 1);
  };
  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const g = gesture.current;
    if (!g || !pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const p = held();
    const at = middle(p);
    const dx = at.x - g.from.x;
    const dy = at.y - g.from.y;
    const pinch = p.length > 1 && g.spread > 0 && spread(p) > 0;
    if (!g.far && Math.hypot(dx, dy) < 5) return;
    g.far = true;
    wasDrag.current = true;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = Math.min(rect.width, rect.height * (MAP_VIEWBOX.w / MAP_VIEWBOX.h)) || 1;
    const k = g.vb.w / px;
    // The map point first held between the fingers stays between them.
    const next = pinch
      ? zoomViewBoxAt(g.vb, g.spread / spread(p), g.vb.x + g.vb.w / 2 + (g.from.x - rect.left - rect.width / 2) * k, g.vb.y + g.vb.h / 2 + (g.from.y - rect.top - rect.height / 2) * k)
      : g.vb;
    set(panViewBox(next, (-dx * next.w) / px, (-dy * next.w) / px));
  };
  const onPointerEnd = (e: PointerEvent<HTMLElement>) => {
    if (!pointers.current.delete(e.pointerId)) return;
    // The finger that stays carries on dragging from where the map now is.
    begin(vb, true);
  };

  return {
    wasDrag,
    handlers: { onPointerDown, onPointerMove, onPointerUp: onPointerEnd, onPointerCancel: onPointerEnd, onPointerLeave: onPointerEnd },
  };
}
