import { toBlob } from '../export/encode';
import { getSettings } from '../settings';
import { saveToHistory, type HistoryItem } from './history';

/** The top of the image at the shape of the list's thumbnail. */
function thumbnail(image: HTMLCanvasElement): Promise<Blob> {
  const thumb = document.createElement('canvas');
  thumb.width = 224;
  thumb.height = 140;
  const scale = thumb.width / image.width;
  thumb.getContext('2d')!.drawImage(image, 0, 0, image.width * scale, image.height * scale);
  return toBlob(thumb);
}

/** Saves a finished image to history, if history is on at this moment. */
export async function keep(image: HTMLCanvasElement, about: Omit<HistoryItem, 'image' | 'thumb' | 'width' | 'height' | 'size'>) {
  if (!(await getSettings()).history) return;
  await saveToHistory({ ...about, image: await toBlob(image), thumb: await thumbnail(image), width: image.width / about.dpr, height: image.height / about.dpr });
}
