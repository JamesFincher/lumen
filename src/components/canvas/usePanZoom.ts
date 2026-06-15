"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { clamp } from "@/lib/utils";

const MIN_SCALE = 0.35;
const MAX_SCALE = 2.4;
const PAN_THRESHOLD = 4; // px movement before a pointer-down becomes a pan

export interface Transform {
  scale: number;
  tx: number;
  ty: number;
}

/**
 * Pan + zoom for the world layer. Single-finger/mouse drag pans; wheel and
 * two-finger pinch zoom toward the gesture focal point. Exposes whether a
 * gesture exceeded the pan threshold so orb taps can be suppressed.
 */
export function usePanZoom(
  worldRef: React.RefObject<HTMLDivElement>,
  onCursorMove?: (worldX: number, worldY: number) => void,
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const tf = useRef<Transform>({ scale: 1, tx: 0, ty: 0 });
  const [zoomPct, setZoomPct] = useState(100);
  /** Distance the current pointer has travelled — callers check this on click. */
  const dragDistance = useRef(0);
  const pointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchPrev = useRef<number | null>(null);
  const lastCursorEmit = useRef(0);

  const apply = useCallback(() => {
    const el = worldRef.current;
    if (!el) return;
    el.style.transform = `translate3d(${tf.current.tx}px, ${tf.current.ty}px, 0) scale(${tf.current.scale})`;
    setZoomPct(Math.round(tf.current.scale * 100));
  }, [worldRef]);

  /** Center the world (0,0) in the viewport. Call after mount + on resize. */
  const recenter = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    tf.current.tx = el.clientWidth / 2;
    tf.current.ty = el.clientHeight / 2;
    apply();
  }, [apply]);

  useEffect(() => {
    recenter();
    const onResize = () => recenter();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [recenter]);

  const zoomAt = useCallback(
    (cx: number, cy: number, factor: number) => {
      const { scale, tx, ty } = tf.current;
      const next = clamp(scale * factor, MIN_SCALE, MAX_SCALE);
      if (next === scale) return;
      const wx = (cx - tx) / scale;
      const wy = (cy - ty) / scale;
      tf.current.tx = cx - wx * next;
      tf.current.ty = cy - wy * next;
      tf.current.scale = next;
      apply();
    },
    [apply],
  );

  // ---- Wheel zoom (desktop) ----
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const factor = Math.exp(-e.deltaY * 0.0014);
      zoomAt(e.clientX - rect.left, e.clientY - rect.top, factor);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  // ---- Pointer pan + pinch ----
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const localPoint = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    const onDown = (e: PointerEvent) => {
      // If the press landed on an orb, leave the pointer alone so the orb
      // receives its click. (Capturing here would redirect pointerup to the
      // container and swallow the orb's click entirely.)
      if ((e.target as HTMLElement | null)?.closest(".orb-node")) return;
      el.setPointerCapture(e.pointerId);
      pointers.current.set(e.pointerId, localPoint(e));
      dragDistance.current = 0;
      if (pointers.current.size === 2) {
        pinchPrev.current = pinchDistance();
      }
    };

    const onMove = (e: PointerEvent) => {
      if (!pointers.current.has(e.pointerId)) return;
      const prev = pointers.current.get(e.pointerId)!;
      const cur = localPoint(e);
      pointers.current.set(e.pointerId, cur);

      if (pointers.current.size >= 2 && pinchPrev.current != null) {
        // Pinch zoom around the midpoint.
        const dist = pinchDistance();
        if (pinchPrev.current > 0) {
          const mid = midpoint();
          zoomAt(mid.x, mid.y, dist / pinchPrev.current);
        }
        pinchPrev.current = dist;
        return;
      }

      const dx = cur.x - prev.x;
      const dy = cur.y - prev.y;
      dragDistance.current += Math.abs(dx) + Math.abs(dy);
      tf.current.tx += dx;
      tf.current.ty += dy;
      apply();
    };

    const onUp = (e: PointerEvent) => {
      pointers.current.delete(e.pointerId);
      if (pointers.current.size < 2) pinchPrev.current = null;
    };

    const pinchDistance = () => {
      const [a, b] = Array.from(pointers.current.values());
      if (!a || !b) return 0;
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
    const midpoint = () => {
      const [a, b] = Array.from(pointers.current.values());
      if (!a || !b) return { x: 0, y: 0 };
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    };

    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    return () => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
    };
  }, [apply, zoomAt]);

  const zoomBy = useCallback(
    (factor: number) => {
      const el = containerRef.current;
      if (!el) return;
      zoomAt(el.clientWidth / 2, el.clientHeight / 2, factor);
    },
    [zoomAt],
  );

  /** Fit a world-space bounding box inside the viewport with padding. */
  const fitToBounds = useCallback(
    (b: { minX: number; minY: number; maxX: number; maxY: number }, pad = 90) => {
      const el = containerRef.current;
      if (!el) return;
      const viewW = el.clientWidth;
      const viewH = el.clientHeight;
      const w = Math.max(1, b.maxX - b.minX);
      const h = Math.max(1, b.maxY - b.minY);
      const cx = (b.minX + b.maxX) / 2;
      const cy = (b.minY + b.maxY) / 2;
      const scale = clamp(
        Math.min((viewW - pad) / w, (viewH - pad) / h),
        MIN_SCALE,
        MAX_SCALE,
      );
      tf.current = {
        scale,
        tx: viewW / 2 - cx * scale,
        ty: viewH / 2 - cy * scale,
      };
      apply();
    },
    [apply],
  );

  // ---- Cursor broadcast (world coords) for presence — throttled ~5/sec ----
  useEffect(() => {
    if (!onCursorMove) return;
    const el = containerRef.current;
    if (!el) return;
    const onMove = (e: PointerEvent) => {
      const now = Date.now();
      if (now - lastCursorEmit.current < 200) return;
      lastCursorEmit.current = now;
      const rect = el.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      const { scale, tx, ty } = tf.current;
      onCursorMove((cx - tx) / scale, (cy - ty) / scale);
    };
    el.addEventListener("pointermove", onMove);
    return () => el.removeEventListener("pointermove", onMove);
  }, [onCursorMove]);

  /** Did the current gesture move enough to be a pan (not a click)? */
  const wasDrag = useCallback(() => dragDistance.current > PAN_THRESHOLD, []);

  return { containerRef, recenter, zoomBy, zoomPct, wasDrag, fitToBounds };
}
