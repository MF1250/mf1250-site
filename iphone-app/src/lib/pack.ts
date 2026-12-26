// Reads the saved map (assets/map/basemap.pack). See map/build-pack.mjs for what is in it.
import { Asset } from 'expo-asset';
import { File, type FileHandle } from 'expo-file-system';

type Pack = { file: FileHandle; base: number; index: Record<string, [start: number, length: number]> };
let opening: Promise<Pack> | null = null;

async function open(): Promise<Pack> {
  const asset = await Asset.fromModule(require('../../assets/map/basemap.pack')).downloadAsync();
  const file = new File(asset.localUri ?? asset.uri).open();
  const n = new DataView(file.readBytesSync(4).buffer).getUint32(0, true);
  const index = JSON.parse(new TextDecoder().decode(file.readBytesSync(n))) as Pack['index'];
  return { file, base: 4 + n, index };
}

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function base64(b: Uint8Array): string {
  const native = (b as { toBase64?: () => string }).toBase64;
  if (native) return native.call(b);
  const out: string[] = [];
  for (let i = 0; i < b.length; i += 3) {
    const n = (b[i]! << 16) | ((b[i + 1] ?? 0) << 8) | (b[i + 2] ?? 0);
    out.push(LETTERS[n >> 18]! + LETTERS[(n >> 12) & 63]! + (i + 1 < b.length ? LETTERS[(n >> 6) & 63]! : '=') + (i + 2 < b.length ? LETTERS[n & 63]! : '='));
  }
  return out.join('');
}

/** One saved piece of map as base64, or null if it isn't saved (then the map tries the internet). */
export async function readPiece(key: string): Promise<string | null> {
  try {
    const { file, base, index } = await (opening ??= open());
    const at = index[key];
    if (!at) return null;
    file.offset = base + at[0];
    return base64(file.readBytesSync(at[1]));
  } catch { opening = null; return null; }
}
