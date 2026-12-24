// The share sheet, on phones and in web browsers.
// On the web React Native's Share.share gives back nothing when it works and throws when the sheet is closed,
// so reading r.action there breaks. Use shareSheet() everywhere instead.
import { Platform, Share, type ShareContent } from 'react-native';
import { shareClosed, shareText } from './logic/web';

/** 'shared' when it went out, 'closed' when she closed the sheet, 'copied' when a browser with no share sheet copied the text */
export type Shared = 'shared' | 'closed' | 'copied';

type Nav = { navigator?: { clipboard?: { writeText?: (t: string) => Promise<void> } } };

/** Copy text in a browser. true when it worked. */
async function copy(text: string): Promise<boolean> {
  const clip = (globalThis as Nav).navigator?.clipboard;
  if (!text || !clip?.writeText) return false;
  try { await clip.writeText(text); return true; } catch { return false; }
}

/** Open the share sheet. Throws when sharing can't work here at all. */
export async function shareSheet(c: ShareContent): Promise<Shared> {
  if (Platform.OS !== 'web') {
    const r = await Share.share(c);
    return r.action === Share.dismissedAction ? 'closed' : 'shared';
  }
  try {
    await Share.share(c);
    return 'shared';
  } catch (e) {
    if (shareClosed(e)) return 'closed';
    // desktop browsers without a share sheet: copy the text so it can be pasted anywhere
    const text = shareText('message' in c ? c.message : undefined, 'url' in c ? c.url : undefined);
    if (await copy(text)) return 'copied';
    throw e;
  }
}
