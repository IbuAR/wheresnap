import { toBlob } from './encode';

/** Call straight from a click: the clipboard needs the user's gesture, so the image is passed as a promise. */
export function copyImage(image: () => HTMLCanvasElement | Promise<HTMLCanvasElement>): Promise<void> {
  return navigator.clipboard.write([new ClipboardItem({ 'image/png': Promise.resolve().then(image).then((canvas) => toBlob(canvas)) })]);
}
