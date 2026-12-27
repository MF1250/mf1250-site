import { useImperativeHandle, useRef, type Ref } from 'react';
import { WebView } from 'react-native-webview';
import page from '../generated/map-page';
import { readPiece } from '../lib/pack';

export type MapHandle = { send: (m: object) => void };
export type MapMessage = { type: 'ready' | 'drawn' | 'ground' | 'moved' } | { type: 'team'; no: number } | { type: 'place'; code: string };
const source = { html: page, baseUrl: 'https://mf1250.com/' };

export function MapPage({ ref, onMessage }: { ref: Ref<MapHandle>; onMessage: (m: MapMessage) => void }) {
  const web = useRef<WebView<object>>(null);
  const send = (m: object) => web.current?.injectJavaScript(`window.fromApp(${JSON.stringify(m).replace(/\u2028|\u2029/g, '')});true;`);
  useImperativeHandle(ref, () => ({ send }), []);
  return (
    <WebView<object> ref={web} source={source} originWhitelist={['*']} style={{ flex: 1, backgroundColor: '#14120f' }} scrollEnabled={false} bounces={false} overScrollMode="never"
      setSupportMultipleWindows={false} allowsLinkPreview={false} textInteractionEnabled={false} webviewDebuggingEnabled={__DEV__}
      onShouldStartLoadWithRequest={(r) => r.url === 'about:blank' || r.url.startsWith('https://mf1250.com/')}
      onContentProcessDidTerminate={() => web.current?.reload()}
      onMessage={(e) => {
        const m = JSON.parse(e.nativeEvent.data) as MapMessage | { type: 'piece'; id: number; key: string };
        if (m.type === 'piece') void readPiece(m.key).then((data) => send({ type: 'piece', id: m.id, data }));
        else onMessage(m);
      }} />
  );
}
