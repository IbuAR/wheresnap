export type CaptureMode = 'visible' | 'area' | 'full';

/** One captured bitmap and where its top-left goes in the page region, in CSS pixels. */
export type Part = { blob: Blob; x: number; y: number };

export type Shot = {
  parts: Part[];
  /** Size of the page region, in CSS pixels. */
  width: number;
  height: number;
  dpr: number;
  /** True when the page was taller than the safe limit. */
  cut: boolean;
};

export type CaptureRecord = Shot & {
  id: string;
  /** The result tab showing this capture. */
  tabId?: number;
  mode: CaptureMode;
  time: number;
  title: string;
  url: string;
};

export type Message =
  | { type: 'cancel' }
  | { type: 'capture'; mode: CaptureMode; tabId?: number }
  | { type: 'area'; start: { x: number; y: number }; end: { x: number; y: number }; view: { width: number; height: number; dpr: number } };
