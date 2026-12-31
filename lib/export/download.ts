import { browser } from 'wxt/browser';

export async function downloadBlob(blob: Blob, filename: string): Promise<void> {
  const url = URL.createObjectURL(blob);
  try {
    await browser.downloads.download({ url, filename, saveAs: false, conflictAction: 'uniquify' });
  } finally {
    // The browser reads the blob after the call returns.
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
}
