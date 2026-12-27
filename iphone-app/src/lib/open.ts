import { Linking } from 'react-native';
import { say } from '../ui/ask';
import { MOCKUP } from './mockup';

/** Calls a number, or opens a page or another app. The clickable version only says so: nobody should dial 911 by trying it. */
export function open(url: string): void {
  if (MOCKUP) say(url.startsWith('tel:') ? `On a real phone, this calls ${url.slice(4)}.` : `On a real phone, this opens ${url.startsWith('http') ? new URL(url).hostname : 'Maps'}.`);
  else void Linking.openURL(url);
}
