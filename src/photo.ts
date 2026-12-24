// A picked photo that is safe to keep.
// Phones keep the file the picker gives back. In a web browser the picker gives a link that stops working after a reload,
// and a full size photo is too big for the browser's small storage, so the photo is shrunk and kept as a small JPEG.
import { Platform } from 'react-native';
import { fitSize, PHOTO_QUALITY } from './logic/web';

// Just the browser parts this file uses, so it doesn't depend on the DOM types being loaded
type Img = { naturalWidth: number; naturalHeight: number; onload: (() => void) | null; onerror: (() => void) | null; src: string };
type Ctx = { fillStyle: string; fillRect: (x: number, y: number, w: number, h: number) => void; drawImage: (i: Img, x: number, y: number, w: number, h: number) => void };
type Canvas = { width: number; height: number; getContext: (k: '2d') => Ctx | null; toDataURL: (type: string, q: number) => string };
type Web = { Image?: new () => Img; document?: { createElement: (t: 'canvas') => Canvas } };

function load(uri: string, Image: new () => Img): Promise<Img> {
  return new Promise((ok, fail) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => fail(new Error('photo did not load'));
    img.src = uri;
  });
}

/**
 * The photo to keep, with its longest side at most max pixels on the web.
 * null when the browser couldn't read the photo, so the screen can say so.
 */
export async function keepablePhoto(uri: string, max: number): Promise<string | null> {
  if (Platform.OS !== 'web') return uri;
  const g = globalThis as unknown as Web;
  if (!g.Image || !g.document) return null;
  try {
    const img = await load(uri, g.Image);
    const size = fitSize(img.naturalWidth, img.naturalHeight, max);
    if (!size) return null;
    const c = g.document.createElement('canvas');
    c.width = size.w; c.height = size.h;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#ffffff'; // JPEG has no see-through parts
    ctx.fillRect(0, 0, size.w, size.h);
    ctx.drawImage(img, 0, 0, size.w, size.h);
    const out = c.toDataURL('image/jpeg', PHOTO_QUALITY);
    return out.startsWith('data:image/') ? out : null;
  } catch { return null; }
}
