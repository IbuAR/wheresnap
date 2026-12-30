<script lang="ts">
  import Konva from 'konva';
  import { onMount } from 'svelte';
  import { boundsOf, hits, moveMark, reshape, type Doc, type Mark, type Point, type Rect } from '../../lib/editor/model';
  import { shapeFor } from '../../lib/editor/shapes';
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
    onselect: (id: string | null) => void;
    onadd: (mark: Mark) => void;
    onedit: (mark: Mark) => void;
  };
  let { doc, tool, settings, selected, size, origin, zoom, onselect, onadd, onedit }: Props = $props();

  type Drag =
    | { kind: 'draw'; start: Point; mark?: Mark }
    | { kind: 'move'; start: Point; from: Mark; mark?: Mark }
    | { kind: 'resize'; handle: { x: number; y: number }; box: Rect; from: Mark; mark?: Mark };

  let holder = $state() as HTMLDivElement;
  let stage: Konva.Stage;
  let layer: Konva.Layer;
  let page: Konva.Group;
  let drag: Drag | undefined;
  let mounted = $state(false);

  /** A large image gets a coarser preview, so the browser doesn't run out of canvas memory. */
  const MOST_PIXELS = 16_000_000;
  /** The eight handles, as fractions of the box. */
  const HANDLES = [0, 0.5, 1].flatMap((x) => [0, 0.5, 1].map((y) => ({ x, y }))).filter((h) => h.x !== 0.5 || h.y !== 0.5);

  function pointer(): Point {
    const p = page.getRelativePointerPosition()!;
    return { x: p.x, y: p.y };
  }

  const chosen = () => doc.marks.find((m) => m.id === selected);

  const newMark = (from: Point, to: Point): Mark | undefined =>
    tool === 'arrow' ? { id: crypto.randomUUID(), type: 'arrow', from, to, colour: settings.colour, width: settings.thickness } : undefined;

  /** Draws the marks, with the one being dragged in its new shape, and the handles of the chosen one. */
  function paint() {
    const moving = drag?.mark;
    const marks = doc.marks.map((m) => (moving && m.id === moving.id ? moving : m));
    if (drag?.kind === 'draw' && moving) marks.push(moving);
    page.destroyChildren();
    for (const mark of marks) page.add(shapeFor(mark));
    const mark = drag?.kind === 'draw' ? undefined : marks.find((m) => m.id === selected);
    if (mark) {
      const box = boundsOf(mark);
      const line = { stroke: COLORS.primary, strokeWidth: 2 / zoom, listening: false };
      page.add(new Konva.Rect({ ...box, ...line }));
      const side = 8 / zoom;
      for (const h of HANDLES) {
        page.add(new Konva.Rect({ x: box.x + box.width * h.x - side / 2, y: box.y + box.height * h.y - side / 2, width: side, height: side, fill: '#ffffff', ...line }));
      }
    }
    layer.batchDraw();
  }

  function press() {
    const at = pointer();
    const current = chosen();
    if (current) {
      const box = boundsOf(current);
      const handle = HANDLES.find((h) => Math.hypot(at.x - box.x - box.width * h.x, at.y - box.y - box.height * h.y) <= 8 / zoom);
      if (handle) return void (drag = { kind: 'resize', handle, box, from: current });
    }
    // Drawing tools move only the mark just drawn; the select tool picks up any of them.
    const reachable = tool === 'select' ? [...doc.marks].reverse() : current ? [current] : [];
    const under = reachable.find((m) => hits(m, at, 8 / zoom));
    if (under) {
      onselect(under.id);
      drag = { kind: 'move', start: at, from: under };
      return;
    }
    onselect(null);
    if (tool !== 'select') drag = { kind: 'draw', start: at };
  }

  function move() {
    if (!drag) return;
    const at = pointer();
    if (drag.kind === 'draw') {
      const mark = newMark(drag.start, at);
      if (mark) drag.mark = { ...mark, id: drag.mark?.id ?? mark.id };
    } else if (drag.kind === 'move') {
      drag.mark = moveMark(drag.from, at.x - drag.start.x, at.y - drag.start.y);
    } else {
      const { handle, box } = drag;
      const x0 = handle.x === 0 ? at.x : box.x;
      const x1 = handle.x === 1 ? at.x : box.x + box.width;
      const y0 = handle.y === 0 ? at.y : box.y;
      const y1 = handle.y === 1 ? at.y : box.y + box.height;
      drag.mark = reshape(drag.from, box, { x: x0, y: y0, width: x1 - x0, height: y1 - y0 });
    }
    paint();
  }

  function release() {
    if (!drag) return;
    const done = drag;
    drag = undefined;
    const mark = done.mark;
    // A press without a real drag draws nothing and changes nothing.
    if (mark && done.kind === 'draw') {
      const box = boundsOf(mark);
      if (Math.hypot(box.width, box.height) >= 4) {
        onadd(mark);
        onselect(mark.id);
      }
    } else if (mark && done.kind !== 'draw' && JSON.stringify(mark) !== JSON.stringify(done.from)) {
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
    window.addEventListener('pointerup', release);
    mounted = true;
    return () => {
      window.removeEventListener('pointerup', release);
      stage.destroy();
    };
  });

  $effect(() => {
    if (!mounted) return;
    stage.size({ width: size.width * zoom, height: size.height * zoom });
    stage.scale({ x: zoom, y: zoom });
    const pixels = size.width * size.height * zoom * zoom;
    layer.getCanvas().setPixelRatio(Math.min(devicePixelRatio, Math.sqrt(MOST_PIXELS / Math.max(1, pixels))));
    page.position(origin);
    void [doc, selected];
    paint();
  });
</script>

<div class={['stage', tool]} bind:this={holder} data-testid="stage"></div>

<style>
  .stage {
    position: absolute;
    inset: 0;
    cursor: crosshair;
    touch-action: none;
  }
  .select {
    cursor: default;
  }
</style>
