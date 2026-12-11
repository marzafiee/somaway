// Pick how to send an invite: WhatsApp, a text message or another app. Every way sends the same message.
import React from 'react';
import { Card, Row, Sheet, Txt } from './kit';
import { first } from './friends';
import { openInvite, type InviteWay } from '../invite';
import type { Person } from '../contacts';

/** With `to` (someone from your contacts) WhatsApp opens your chat with them. Without it, you pick who gets it. */
export function InviteSheet({ visible, onClose, message, to, onSent }: { visible: boolean; onClose: () => void; message: string; to?: Person | null; onSent?: () => void }) {
  const nm = to ? first(to.n) : '', phone = to?.phone;
  const go = (way: InviteWay) => {
    onClose();
    onSent?.();
    // let the sheet slide away first, so the other app opens over Friends
    setTimeout(() => { openInvite(way, message, phone); }, 300);
  };
  return (
    <Sheet visible={visible} onClose={onClose} title={nm ? `Invite ${nm}` : 'Invite a friend'} sub="Your invite is ready. Pick how to send it.">
      <Row icon="msg" title="WhatsApp" sub={phone ? `Opens your chat with ${nm}` : 'Pick who to send it to in WhatsApp'} onPress={() => go('wa')} />
      {phone ? <Row icon="phone" title="Text message" sub={`Opens a text to ${nm}`} onPress={() => go('sms')} /> : null}
      <Row icon="send" title="Another app" sub="Telegram, Instagram, email and more" onPress={() => go('share')} />
      <Card style={{ marginTop: 6 }}>
        <Txt v="kicker" style={{ marginBottom: 6 }}>Your message</Txt>
        <Txt v="body">{message}</Txt>
      </Card>
    </Sheet>
  );
}
