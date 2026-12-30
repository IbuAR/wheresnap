import type { Shot } from '../types';

export type Point = { x: number; y: number };
export type Rect = { x: number; y: number; width: number; height: number };

export function rectFrom(a: Point, b: Point, view: { width: number; height: number }): Rect {
  const clamp = (v: number, max: number) => Math.min(max, Math.max(0, v));
  const x = clamp(Math.min(a.x, b.x), view.width);
  const y = clamp(Math.min(a.y, b.y), view.height);
  return { x, y, width: clamp(Math.max(a.x, b.x), view.width) - x, height: clamp(Math.max(a.y, b.y), view.height) - y };
}

export function cropShot(blob: Blob, rect: Rect, dpr: number): Shot {
  return { parts: [{ blob, x: -rect.x, y: -rect.y }], width: rect.width, height: rect.height, dpr, cut: false };
}

/** Runs in the page. Takes an unfinished selection layer off before anything else is captured. */
export function removeOverlay() {
  document.querySelector('wheresnap-overlay')?.dispatchEvent(new Event('wheresnap-remove'));
}

/**
 * Runs in the page, so it must not use anything outside itself. Draws the selection layer and,
 * once it is gone from the screen, tells the background what was dragged.
 */
export function selectionOverlay(accent: string) {
  const TAG = 'wheresnap-overlay';
  document.querySelector(TAG)?.dispatchEvent(new Event('wheresnap-remove'));

  const host = document.createElement(TAG);
  host.setAttribute('popover', 'manual');
  host.style.cssText = 'all:initial;position:fixed;inset:0;width:100vw;height:100vh;margin:0;padding:0;border:0;overflow:hidden;background:transparent;z-index:2147483647;cursor:crosshair;touch-action:none;display:block';
  const root = host.attachShadow({ mode: 'closed' });
  root.innerHTML = `<style>
    * { box-sizing: border-box; user-select: none; }
    .shade { position: fixed; inset: 0; background: rgb(10 20 32 / 0.5); }
    .box { position: fixed; display: none; border: 2px solid ${accent}; outline: 2px solid #fff; box-shadow: 0 0 0 200vmax rgb(10 20 32 / 0.5); }
    .size, .hint { position: fixed; background: ${accent}; color: #fff; font: 600 14px/20px Overpass, system-ui, sans-serif; white-space: nowrap; }
    .size { display: none; padding: 6px 12px; border-radius: 6px; }
    .hint { left: 50%; bottom: 26px; transform: translateX(-50%); padding: 12px 20px; border-radius: 999px; }
  </style>
  <div class="shade"></div><div class="box"></div><div class="size"></div>
  <div class="hint" role="status">Drag to select an area. Press Esc to cancel.</div>`;
  const part = (name: string) => root.querySelector<HTMLElement>('.' + name)!;

  let from: { x: number; y: number } | undefined;
  const remove = () => {
    window.removeEventListener('keydown', onKey, true);
    host.remove();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    remove();
  };
  host.addEventListener('wheresnap-remove', remove);
  window.addEventListener('keydown', onKey, true);

  host.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    host.setPointerCapture(e.pointerId);
    from = { x: e.clientX, y: e.clientY };
  });
  host.addEventListener('pointermove', (e) => {
    if (!from) return;
    const left = Math.min(from.x, e.clientX);
    const top = Math.min(from.y, e.clientY);
    const width = Math.abs(e.clientX - from.x);
    const height = Math.abs(e.clientY - from.y);
    part('shade').style.display = 'none';
    part('box').style.cssText = `display:block;left:${left - 2}px;top:${top - 2}px;width:${width + 4}px;height:${height + 4}px`;
    const size = part('size');
    size.textContent = `${Math.round(width)} × ${Math.round(height)}`;
    const below = top + height + 12;
    size.style.cssText = `display:block;left:${left}px;top:${below + 40 < innerHeight ? below : Math.max(8, top - 44)}px`;
    part('hint').textContent = 'Release to capture. Press Esc to cancel.';
  });
  host.addEventListener('pointerup', (e) => {
    if (!from) return;
    const start = from;
    const end = { x: e.clientX, y: e.clientY };
    from = undefined;
    if (Math.abs(end.x - start.x) < 4 || Math.abs(end.y - start.y) < 4) return;
    const view = { width: innerWidth, height: innerHeight, dpr: devicePixelRatio };
    remove();
    const g = globalThis as unknown as { browser?: typeof chrome; chrome: typeof chrome };
    // Two frames, so the layer is off the screen before the capture.
    requestAnimationFrame(() => requestAnimationFrame(() => void (g.browser ?? g.chrome).runtime.sendMessage({ type: 'area', start, end, view })));
  });

  document.documentElement.append(host);
  host.showPopover();
}
