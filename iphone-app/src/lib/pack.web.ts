import { Asset } from 'expo-asset';

type Pack = { data: Uint8Array; base: number; index: Record<string, [number, number]> };
let opening: Promise<Pack> | null = null;
async function open(): Promise<Pack> {
  const data = new Uint8Array(await (await fetch(Asset.fromModule(require('../../assets/map/basemap.pack')).uri)).arrayBuffer());
  const n = new DataView(data.buffer).getUint32(0, true);
  return { data, base: 4 + n, index: JSON.parse(new TextDecoder().decode(data.subarray(4, 4 + n))) };
}
export async function readPiece(key: string): Promise<string | null> {
  const { data, base, index } = await (opening ??= open());
  const at = index[key];
  if (!at) return null;
  let s = '';
  for (const b of data.subarray(base + at[0], base + at[0] + at[1])) s += String.fromCharCode(b);
  return btoa(s);
}
