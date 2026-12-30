<script lang="ts">
  import Konva from 'konva';
  import { onMount } from 'svelte';
  import type { Doc, Mark, Point } from '../../lib/editor/model';
  import { shapeFor } from '../../lib/editor/shapes';
  import type { Settings, Tool } from './tools';

  type Props = {
    doc: Doc;
    tool: Tool;
    settings: Settings;
    /** Size of the image and where the page's top-left is in it, in CSS pixels. */
    size: { width: number; height: number };
    origin: Point;
    zoom: number;
    onadd: (mark: Mark) => void;
  };
  let { doc, tool, settings, size, origin, zoom, onadd }: Props = $props();

  let holder = $state() as HTMLDivElement;
  let stage: Konva.Stage;
  let layer: Konva.Layer;
  let page: Konva.Group;
  let draft: { start: Point; mark?: Mark; node?: Konva.Group } | undefined;
  let mounted = $state(false);

  /** A large image gets a coarser preview, so the browser doesn't run out of canvas memory. */
  const MOST_PIXELS = 16_000_000;

  function pointer(): Point {
    const p = page.getRelativePointerPosition()!;
    return { x: p.x, y: p.y };
  }

  const draftMark = (from: Point, to: Point): Mark | undefined =>
    tool === 'arrow' ? { id: crypto.randomUUID(), type: 'arrow', from, to, colour: settings.colour, width: settings.thickness } : undefined;

  onMount(() => {
    stage = new Konva.Stage({ container: holder, width: 1, height: 1 });
    layer = new Konva.Layer();
    page = new Konva.Group();
    layer.add(page);
    stage.add(layer);

    stage.on('pointerdown', () => {
      if (tool !== 'select') draft = { start: pointer() };
    });
    stage.on('pointermove', () => {
      if (!draft) return;
      const mark = draftMark(draft.start, pointer());
      draft.node?.destroy();
      if (!mark) return;
      draft.mark = mark;
      draft.node = shapeFor(mark);
      page.add(draft.node);
    });
    const finish = () => {
      if (!draft) return;
      const { start, mark, node } = draft;
      draft = undefined;
      node?.destroy();
      const end = pointer();
      // A click without a drag draws nothing.
      if (mark && Math.hypot(end.x - start.x, end.y - start.y) >= 4) onadd(mark);
    };
    stage.on('pointerup', finish);
    window.addEventListener('pointerup', finish);
    mounted = true;
    return () => {
      window.removeEventListener('pointerup', finish);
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
    page.destroyChildren();
    for (const mark of doc.marks) page.add(shapeFor(mark));
    layer.draw();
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
