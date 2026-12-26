import { Asset } from 'expo-asset';
import { MOCKUP } from './mockup';

/** The clickable version keeps the map in small text files, since some viewers won't serve one big data file. */
declare const mapParts: { size: number; of: (n: number) => string };

type Read = (from: number, to: number) => Promise<Uint8Array>;
const bytes = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

function reader(): Read {
  if (!MOCKUP) {
    const all = fetch(Asset.fromModule(require('../../assets/map/basemap.pack')).uri).then((r) => r.arrayBuffer()).then((b) => new Uint8Array(b));
    return async (from, to) => (await all).subarray(from, to);
  }
  const { size, of } = mapParts, parts = new Map<number, Promise<Uint8Array>>();
  const part = (n: number) => {
    if (!parts.has(n)) parts.set(n, fetch(of(n)).then((r) => r.json()).then(([text]: string[]) => bytes(text!)));
    return parts.get(n)!;
  };
  return async (from, to) => {
    const out = new Uint8Array(to - from);
    for (let n = Math.floor(from / size); n * size < to; n++) {
      const data = await part(n), start = Math.max(from, n * size), end = Math.min(to, n * size + data.length);
      out.set(data.subarray(start - n * size, end - n * size), start - from);
    }
    return out;
  };
}

type Pack = { read: Read; base: number; index: Record<string, [number, number]> };
let opening: Promise<Pack> | null = null;
async function open(): Promise<Pack> {
  const read = reader(), head = await read(0, 4), n = new DataView(head.buffer, head.byteOffset, 4).getUint32(0, true);
  return { read, base: 4 + n, index: JSON.parse(new TextDecoder().decode(await read(4, 4 + n))) };
}
export async function readPiece(key: string): Promise<string | null> {
  const { read, base, index } = await (opening ??= open());
  const at = index[key];
  if (!at) return null;
  let s = '';
  for (const b of await read(base + at[0], base + at[0] + at[1])) s += String.fromCharCode(b);
  return btoa(s);
}
