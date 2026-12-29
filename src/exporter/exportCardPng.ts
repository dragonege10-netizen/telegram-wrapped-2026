import { toBlob, toPng } from 'html-to-image';
import { zipSync } from 'fflate';

/**
 * Exports a 360x640 logical poster DOM element at pixelRatio 3
 * producing an exact 1080x1920 high-DPI Story PNG.
 */
function shouldSkipRemoteFonts(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.protocol === 'file:' || !navigator.onLine;
}

export async function exportPosterNodeToPng(
  node: HTMLElement,
  fileName: string
): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  // Wait one frame for layout settle
  await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));

  const dataUrl = await toPng(node, {
    width: 360,
    height: 640,
    pixelRatio: 3, // 360*3 = 1080, 640*3 = 1920
    cacheBust: true,
    skipFonts: shouldSkipRemoteFonts(),
  });

  const link = document.createElement('a');
  link.download = fileName;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function renderPosterNodeToPngBytes(node: HTMLElement): Promise<Uint8Array> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }
  await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));

  const blob = await toBlob(node, {
    width: 360,
    height: 640,
    pixelRatio: 3,
    cacheBust: true,
    skipFonts: shouldSkipRemoteFonts(),
  });
  if (!blob) {
    throw new Error('Failed to render slide PNG');
  }
  return new Uint8Array(await blob.arrayBuffer());
}

export function downloadPngZipBundle(
  files: Record<string, Uint8Array>,
  zipFileName: string
): void {
  // Store PNGs without extra deflate pass (PNGs are already compressed)
  const zipped = zipSync(files, { level: 0 });
  const copy = new Uint8Array(zipped.byteLength);
  copy.set(zipped);
  const blob = new Blob([copy.buffer], { type: 'application/zip' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = zipFileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
