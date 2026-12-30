/**
 * Encodes now, on this thread. canvas.toBlob is scheduled for idle time and was measured taking
 * 1 to 7 seconds for one screen, which someone waiting to paste would feel.
 */
export function toBlob(canvas: HTMLCanvasElement, type = 'image/png', quality?: number): Promise<Blob> {
  const url = canvas.toDataURL(type, quality);
  if (!url.startsWith(`data:${type};base64,`)) return Promise.reject(new Error('The image could not be encoded'));
  const binary = atob(url.slice(url.indexOf(',') + 1));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return Promise.resolve(new Blob([bytes], { type }));
}
