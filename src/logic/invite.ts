// Inviting friends: one invite message for every way you invite (WhatsApp, a text message, the share sheet),
// and the links that open each app with it typed in. Pure, so it can be tested without React Native.
import { waNumber } from './ask';

/** Where friends download SomaWay until it is in the app stores */
export const DOWNLOAD_URL = 'https://github.com/marzafiee/somaway/releases/latest';

/** The one invite message: a friendly line, your username and the download link */
export function inviteMessage(u: string) {
  const add = u ? `Add me as a friend: @${u}` : 'Add me as a friend when you have it.';
  return `Hi! I'm using SomaWay to plan my busy weeks. ${add}\n\nGet the app here: ${DOWNLOAD_URL}`;
}

/** WhatsApp link with the message in `text`. With a number it opens that chat; without one, WhatsApp asks who to send it to.
 *  WhatsApp drops the body of an sms: link, so WhatsApp always gets this link instead (#27). */
export function waLink(message: string, phone?: string) {
  const n = waNumber(phone);
  return `whatsapp://send?${n ? `phone=${n}&` : ''}text=${encodeURIComponent(message)}`;
}
/** Text message link with the message typed in. iOS reads &body, Android reads ?body. */
export function smsLink(message: string, phone: string | undefined, ios: boolean) {
  const to = (phone || '').replace(/[^\d+]/g, '');
  return `sms:${to}${ios ? '&' : '?'}body=${encodeURIComponent(message)}`;
}
