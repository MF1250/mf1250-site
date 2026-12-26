import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import page from '../generated/map-page';
import { readPiece } from '../lib/pack';
import type { MapHandle, MapMessage } from './MapPage';

export function MapPage({ ref, onMessage }: { ref: Ref<MapHandle>; onMessage: (m: MapMessage) => void }) {
  const frame = useRef<HTMLIFrameElement>(null), hear = useRef(onMessage);
  hear.current = onMessage;
  const send = (m: object) => frame.current?.contentWindow?.postMessage(JSON.stringify(m), '*');
  useImperativeHandle(ref, () => ({ send }), []);
  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow || typeof e.data !== 'string') return;
      const m = JSON.parse(e.data) as MapMessage | { type: 'piece'; id: number; key: string };
      if (m.type === 'piece') void readPiece(m.key).catch(() => null).then((data) => send({ type: 'piece', id: m.id, data }));
      else hear.current(m);
    };
    addEventListener('message', on);
    return () => removeEventListener('message', on);
  }, []);
  return <iframe ref={frame} title="Map" srcDoc={page} style={{ border: 0, flex: 1, width: '100%', height: '100%', background: '#14120f' }} />;
}
