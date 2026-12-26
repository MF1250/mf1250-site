// The team code and the organizer password. They live in the phone's keychain, and can still be read
// with the screen locked, because the route keeps sending in the background.
import * as SecureStore from 'expo-secure-store';

const how = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY };
const memory = new Map<string, string | null>();
export async function getSecret(name: 'code' | 'organizer'): Promise<string | null> {
  if (!memory.has(name)) memory.set(name, await SecureStore.getItemAsync(name, how).catch(() => null));
  return memory.get(name) ?? null;
}
export async function setSecret(name: 'code' | 'organizer', value: string | null): Promise<void> {
  memory.set(name, value);
  if (value === null) await SecureStore.deleteItemAsync(name, how); else await SecureStore.setItemAsync(name, value, how);
}
