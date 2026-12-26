import { Alert } from 'react-native';

/** "Are you sure?" for things that can't be taken back. */
export const ask = (title: string, message: string, yes: string, destructive = false) => new Promise<boolean>((done) => {
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel', onPress: () => done(false) },
    { text: yes, style: destructive ? 'destructive' : 'default', onPress: () => done(true) },
  ], { onDismiss: () => done(false) });
});
export const say = (title: string, message?: string) => Alert.alert(title, message);
