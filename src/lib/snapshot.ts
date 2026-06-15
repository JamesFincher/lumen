"use client";

import { toPng } from "html-to-image";

/**
 * Capture the living canvas as a high-quality PNG (FR-8.1–8.3). Adds a
 * temporary "Made with Lumen" watermark + board URL during capture, then
 * downloads the image. Falls back silently if html-to-image is unavailable.
 */
export async function captureBoard(opts?: {
  boardUrl?: string;
  filename?: string;
}): Promise<string | null> {
  const el = document.querySelector("[data-lumen-canvas]") as HTMLElement | null;
  if (!el) return null;

  const watermark = document.createElement("div");
  watermark.style.cssText =
    "position:absolute;left:24px;bottom:20px;z-index:50;" +
    "font:600 13px/1 system-ui,sans-serif;color:rgba(255,255,255,0.75);" +
    "text-shadow:0 1px 8px rgba(0,0,0,0.6);";
  watermark.textContent = `✦ Lumen${opts?.boardUrl ? `  ·  ${opts.boardUrl}` : ""}`;
  el.appendChild(watermark);

  try {
    const dataUrl = await toPng(el, {
      pixelRatio: 2,
      backgroundColor: "#0a0a1a",
      cacheBust: true,
    });
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = opts?.filename ?? "lumen-board.png";
    a.click();
    return dataUrl;
  } catch (err) {
    console.error("snapshot failed", err);
    return null;
  } finally {
    el.removeChild(watermark);
  }
}
