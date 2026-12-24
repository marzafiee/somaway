// Phone contacts for "People you may know" on the Friends tab.
// Read on the phone only when the Friends tab is open. Never saved or sent anywhere.
import { Platform } from 'react-native';
import * as Contacts from 'expo-contacts/legacy';

export interface Person { id: string; n: string; phone?: string }
/** 'none' when the phone can't read contacts (web), 'ask' before the first prompt, 'off' after a no */
export type Access = 'none' | 'ask' | 'off' | 'on';
/** A web browser can't read contacts, so it never asks */
const WEB = Platform.OS === 'web';

/** People invited this session, so the button can say "Invited" */
export const invited = new Set<string>();

export async function contactsAccess(): Promise<Access> {
  if (WEB) return 'none';
  try {
    if (!(await Contacts.isAvailableAsync())) return 'none';
    const p = await Contacts.getPermissionsAsync();
    return p.granted ? 'on' : p.canAskAgain ? 'ask' : 'off';
  } catch {
    return 'none';
  }
}

export async function askContacts(): Promise<Access> {
  if (WEB) return 'none';
  try {
    const p = await Contacts.requestPermissionsAsync();
    return p.granted ? 'on' : 'off';
  } catch {
    return 'none';
  }
}

/** Contacts with a name and a phone number, A to Z */
export async function loadPeople(): Promise<Person[]> {
  if (WEB) return [];
  try {
    const { data } = await Contacts.getContactsAsync({ fields: [Contacts.Fields.Name, Contacts.Fields.PhoneNumbers] });
    return data
      .filter((c) => c.name && c.phoneNumbers?.length)
      .map((c) => ({ id: c.id, n: c.name, phone: (c.phoneNumbers?.find((p) => p.isPrimary) ?? c.phoneNumbers?.[0])?.number }))
      .sort((a, b) => a.n.localeCompare(b.n));
  } catch {
    return [];
  }
}
