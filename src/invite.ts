// Sending an invite. Opens WhatsApp or the messages app with the invite typed in, or the share sheet.
import { Linking, Platform, Share } from 'react-native';
import { smsLink, waLink } from './logic/invite';

/** 'wa' WhatsApp, 'sms' a text message, 'share' the phone's share sheet (any app) */
export type InviteWay = 'wa' | 'sms' | 'share';

/** Opens the app with the message ready to send. If the app isn't on the phone, the share sheet opens instead. */
export function openInvite(way: InviteWay, message: string, phone?: string): Promise<void> {
  const share = () => Share.share({ message }).then(() => {}, () => {});
  if (way === 'share') return share();
  const url = way === 'wa' ? waLink(message, phone) : smsLink(message, phone, Platform.OS === 'ios');
  return Linking.openURL(url).then(() => {}, share);
}
