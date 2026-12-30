<script lang="ts">
  import Konva from 'konva';
  import { onMount, tick, untrack } from 'svelte';
  import { shownAs, visible } from '../../lib/editor/bar';
  import { boundsOf, hits, inside, moveMark, rectOf, reshape, type BarAreas, type Doc, type Mark, type Point, type Rect, type Text } from '../../lib/editor/model';
  import { covers } from '../../lib/editor/render';
  import { shapeFor, textBox } from '../../lib/editor/shapes';
  import { COLORS } from '../../lib/compose/colors';
  import type { Settings, Tool } from './tools';

  type Props = {
    doc: Doc;
    tool: Tool;
    settings: Settings;
    selected: string | null;
    /** Size of the image and where the page's top-left is in it, in CSS pixels. */
    size: { width: number; height: number };
    origin: Point;
    zoom: number;
    /** The crop in effect, which hides marks outside it. */
    clip: Rect | null;
    /** The info bar in the image, and what a cover becomes when drawn or moved there. */
    bar?: BarAreas;
    place: (mark: Mark) => Mark;
    /** The composed image and its pixels per CSS pixel, which pixel covers are made from. */
    base: HTMLCanvasElement;
    dpr: number;
    /** The crop being chosen, while the crop tool is in use. */
    crop: Rect | null;
    /** The whole page, which a crop can't leave. */
    bounds: Rect;
    oncrop: (rect: Rect) => void;
    onselect: (id: string | null) => void;
    onadd: (mark: Mark) => void;
    onedit: (mark: Mark) => void;
    onremove: (id: string) => void;
  };
  let { doc, tool, settings, selected, size, origin, zoom, clip, bar, place, base, dpr, crop, bounds, oncrop, onselect, onadd, onedit, onremove }: Props = $props();

  type Drag =
    | { kind: 'crop'; start: Point; handle?: { x: number; y: number }; box: Rect; mark?: undefined }
    | { kind: 'draw'; start: Point; mark?: Mark }
    | { kind: 'write'; start: Point; mark?: undefined }
    | { kind: 'move'; start: Point; from: Mark; mark?: Mark }
    | { kind: 'resize'; handle: { x: number; y: number }; box: Rect; from: Mark; mark?: Mark };

  let holder = $state() as HTMLDivElement;
  let stage: Konva.Stage;
  let layer: Konva.Layer;
  let page: Konva.Group;
  let drag: Drag | undefined;
  let mounted = $state(false);
  /** The words being typed: a new mark, or a copy of the one being edited. */
  let editing = $state<{ mark: Text; isNew: boolean } | null>(null);
  let field = $state() as HTMLTextAreaElement | undefined;

  /** A large image gets a coarser preview, so the browser doesn't run out of canvas memory. */
  const MOST_PIXELS = 16_000_000;
  /** Room around the image, so handles on its edges are whole. */
  const EDGE = 8;
  /** The eight handles, as fractions of the box. */
  const HANDLES = [0, 0.5, 1].flatMap((x) => [0, 0.5, 1].map((y) => ({ x, y }))).filter((h) => h.x !== 0.5 || h.y !== 0.5);

  function pointer(): Point {
    const p = page.getRelativePointerPosition()!;
    return { x: p.x, y: p.y };
  }

  /** Where a mark is on screen: a cover over the bar is redrawn by a crop, and is picked up there. */
  const onScreen = (mark: Mark) => shownAs(mark, clip, bar, origin);
  /** The marks that can be picked: those the crop has not put out of sight. */
  const inView = () => doc.marks.filter((m) => visible(m, clip, bar, origin));
  const chosen = () => {
    const mark = inView().find((m) => m.id === selected);
    return mark && onScreen(mark);
  };

  function newMark(from: Point, to: Point): Mark | undefined {
    const id = crypto.randomUUID();
    if (tool === 'arrow') return { id, type: 'arrow', from, to, colour: settings.colours.arrow, width: settings.thickness };
    if (tool === 'hide') return { id, type: 'hide', style: settings.cover, ...rectOf(from, to) };
    if (tool === 'highlight') return { id, type: 'highlight', colour: settings.colours.highlight, ...rectOf(from, to) };
  }

  async function type(mark: Text, isNew: boolean) {
    editing = { mark, isNew };
    onselect(null);
    await tick();
    field?.focus();
  }

  /** Keeps what was typed. Emptying a mark removes it. */
  function commit(keep = true) {
    if (!editing) return;
    const { mark, isNew } = editing;
    const text = field?.value.trimEnd() ?? '';
    editing = null;
    if (!keep) return;
    if (!text) {
      if (!isNew) onremove(mark.id);
      return;
    }
    const next = { ...mark, text, ...textBox(text, mark.fontSize) };
    if (isNew) {
      onadd(next);
      // Left selected like any other new mark, unless another tool was chosen meanwhile.
      if (tool === 'text') onselect(next.id);
    } else if (text !== mark.text) onedit(next);
  }

  /** Draws the marks, with the one being dragged in its new shape, and the handles of the chosen one. */
  function paint() {
    const moving = drag?.mark;
    const marks = doc.marks.filter((m) => m.id !== editing?.mark.id).map((m) => (moving && m.id === moving.id ? place(moving) : m));
    if (drag?.kind === 'draw' && moving) marks.push(place(moving));
    page.destroyChildren();
    const drawn = new Konva.Group(clip ? { clipX: clip.x, clipY: clip.y, clipWidth: clip.width, clipHeight: clip.height } : {});
    // Covers go underneath, as they do in the export.
    // They reach the bar, which the clip would leave out.
    const covered = new Konva.Group();
    for (const { patch, rect } of covers(base, marks, origin, dpr, clip, bar)) {
      covered.add(new Konva.Image({ image: patch, x: rect.x / dpr - origin.x, y: rect.y / dpr - origin.y, width: rect.width / dpr, height: rect.height / dpr }));
    }
    for (const mark of marks) if (mark.type !== 'hide') drawn.add(shapeFor(mark));
    page.add(covered);
    page.add(drawn);
    if (crop) return paintCrop(crop);
    const mark = drag?.kind === 'draw' ? undefined : marks.find((m) => m.id === selected && visible(m, clip, bar, origin));
    if (mark) paintHandles(boundsOf(onScreen(mark)));
    layer.batchDraw();
  }

  function paintHandles(box: Rect) {
    const line = { stroke: COLORS.primary, strokeWidth: 2 / zoom, listening: false };
    page.add(new Konva.Rect({ ...box, ...line }));
    const side = 8 / zoom;
    for (const h of HANDLES) {
      page.add(new Konva.Rect({ x: box.x + box.width * h.x - side / 2, y: box.y + box.height * h.y - side / 2, width: side, height: side, fill: '#ffffff', ...line }));
    }
  }

  /** Shades what will be cut away. */
  function paintCrop(box: Rect) {
    const shade = (x: number, y: number, width: number, height: number) => page.add(new Konva.Rect({ x, y, width, height, fill: '#14181b', opacity: 0.5 }));
    const right = box.x + box.width;
    const bottom = box.y + box.height;
    shade(0, 0, bounds.width, box.y);
    shade(0, bottom, bounds.width, bounds.height - bottom);
    shade(0, box.y, box.x, box.height);
    shade(right, box.y, bounds.width - right, box.height);
    paintHandles(box);
    layer.batchDraw();
  }

  const handleAt = (box: Rect, at: Point) => HANDLES.find((h) => Math.hypot(at.x - box.x - box.width * h.x, at.y - box.y - box.height * h.y) <= 8 / zoom);

  /** The box after a handle is dragged to a point. */
  function stretch(box: Rect, handle: { x: number; y: number }, at: Point): Rect {
    const x0 = handle.x === 0 ? at.x : box.x;
    const x1 = handle.x === 1 ? at.x : box.x + box.width;
    const y0 = handle.y === 0 ? at.y : box.y;
    const y1 = handle.y === 1 ? at.y : box.y + box.height;
    return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
  }

  function press() {
    // Pressing elsewhere finishes the words being typed.
    if (editing) {
      commit();
      if (tool === 'text') return;
    }
    const at = pointer();
    if (crop) return void (drag = { kind: 'crop', start: at, handle: handleAt(crop, at), box: crop });
    const current = chosen();
    if (current) {
      const box = boundsOf(current);
      const handle = handleAt(box, at);
      if (handle) return void (drag = { kind: 'resize', handle, box, from: current });
    }
    // Drawing tools move only the mark just drawn; the select tool picks up any of them.
    const reachable = tool === 'select' ? inView().reverse().map(onScreen) : current ? [current] : [];
    const under = reachable.find((m) => hits(m, at, 8 / zoom));
    if (under) {
      onselect(under.id);
      drag = { kind: 'move', start: at, from: under };
      return;
    }
    onselect(null);
    // The field opens on release: Firefox takes the focus back from one opened during the press.
    if (tool === 'text') {
      drag = { kind: 'write', start: at };
    } else if (tool !== 'select') {
      drag = { kind: 'draw', start: at };
    }
  }

  function move() {
    if (!drag || drag.kind === 'write') return;
    const at = pointer();
    if (drag.kind === 'crop') {
      const { handle, box, start } = drag;
      let next: Rect;
      if (handle) {
        const s = stretch(box, handle, at);
        next = rectOf(s, { x: s.x + s.width, y: s.y + s.height });
      }
      else if (inside(box, start)) next = { ...box, x: Math.max(0, Math.min(box.x + at.x - start.x, bounds.width - box.width)), y: Math.max(0, Math.min(box.y + at.y - start.y, bounds.height - box.height)) };
      else next = rectOf(start, at);
      const x = Math.max(0, next.x);
      const y = Math.max(0, next.y);
      const width = Math.min(bounds.width, next.x + next.width) - x;
      const height = Math.min(bounds.height, next.y + next.height) - y;
      // Small enough to be a slip of the hand is ignored.
      if (width >= 16 && height >= 16) oncrop({ x, y, width, height });
      return;
    }
    if (drag.kind === 'draw') {
      const mark = newMark(drag.start, at);
      if (mark) drag.mark = { ...mark, id: drag.mark?.id ?? mark.id };
    } else if (drag.kind === 'move') {
      drag.mark = moveMark(drag.from, at.x - drag.start.x, at.y - drag.start.y);
    } else {
      drag.mark = reshape(drag.from, drag.box, stretch(drag.box, drag.handle, at));
    }
    paint();
  }

  function release() {
    if (!drag) return;
    const done = drag;
    drag = undefined;
    if (done.kind === 'write') {
      const mark = { id: crypto.randomUUID(), type: 'text', ...done.start, text: '', colour: settings.colours.text, fontSize: settings.fontSize } as const;
      return void type({ ...mark, ...textBox(' ', mark.fontSize) }, true);
    }
    const mark = done.mark;
    // A press without a real drag draws nothing and changes nothing.
    if (mark && done.kind === 'draw') {
      const box = boundsOf(mark);
      if (Math.hypot(box.width, box.height) >= 4) {
        onadd(mark);
        onselect(mark.id);
      }
    } else if (mark && (done.kind === 'move' || done.kind === 'resize') && JSON.stringify(mark) !== JSON.stringify(done.from)) {
      onedit(mark);
    }
    paint();
  }

  onMount(() => {
    stage = new Konva.Stage({ container: holder, width: 1, height: 1 });
    layer = new Konva.Layer();
    page = new Konva.Group();
    layer.add(page);
    stage.add(layer);
    stage.on('pointerdown', press);
    stage.on('pointermove', move);
    stage.on('pointerup', release);
    // Konva's own double-click needs the same shape twice, and each click redraws the shapes.
    holder.addEventListener('dblclick', (e) => {
      stage.setPointersPositions(e);
      const at = pointer();
      const mark = inView().reverse().find((m) => m.type === 'text' && hits(m, at, 0));
      if (mark?.type === 'text') void type(mark, false);
    });
    window.addEventListener('pointerup', release);
    mounted = true;
    return () => {
      window.removeEventListener('pointerup', release);
      stage.destroy();
    };
  });

  $effect(() => {
    if (!mounted) return;
    stage.size({ width: size.width * zoom + EDGE * 2, height: size.height * zoom + EDGE * 2 });
    stage.position({ x: EDGE, y: EDGE });
    stage.scale({ x: zoom, y: zoom });
    const pixels = size.width * size.height * zoom * zoom;
    layer.getCanvas().setPixelRatio(Math.min(devicePixelRatio, Math.sqrt(MOST_PIXELS / Math.max(1, pixels))));
    page.position(origin);
    void [doc, selected, editing, clip, bar, crop, bounds, base, dpr];
    paint();
  });

  // Choosing another tool finishes the words being typed.
  $effect(() => {
    void tool;
    untrack(commit);
  });
</script>

<div class={['stage', tool]} bind:this={holder} data-testid="stage"></div>
{#if editing}
  <textarea
    bind:this={field}
    aria-label="Text on the image"
    rows={Math.max(1, editing.mark.text.split('\n').length)}
    value={editing.mark.text}
    style:left="{(origin.x + editing.mark.x) * zoom}px"
    style:top="{(origin.y + editing.mark.y) * zoom}px"
    style:font-size="{editing.mark.fontSize * zoom}px"
    onblur={() => commit()}
    onkeydown={(e) => {
      if (e.key === 'Escape') commit(false);
      else if (e.key === 'Enter' && !e.shiftKey) commit();
      else return;
      e.preventDefault();
      e.stopPropagation();
    }}
  ></textarea>
{/if}

<style>
  .stage {
    position: absolute;
    /* The same as EDGE. */
    top: -8px;
    left: -8px;
    cursor: crosshair;
    touch-action: none;
  }
  .select {
    cursor: default;
  }
  textarea {
    position: absolute;
    min-width: 14em;
    padding: 0.75em 1.1em;
    field-sizing: content;
    resize: none;
    background: var(--surface);
    border: 2px solid var(--primary);
    border-radius: var(--corner-small);
    font-weight: 600;
    line-height: 1.3;
  }
</style>
