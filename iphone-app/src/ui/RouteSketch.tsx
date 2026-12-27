import Svg, { Circle, Path } from 'react-native-svg';
import type { LonLat } from '../lib/geo';

/** The shape of a drive, drawn from the recorded points. */
export function RouteSketch({ lines, width, height, color = '#fff', live = false }: { lines: LonLat[][]; width: number; height: number; color?: string; live?: boolean }) {
  const all = lines.flat();
  if (all.length < 2) return null;
  const k = Math.cos((all[0]![1] * Math.PI) / 180);
  const xs = all.map((p) => p[0] * k), ys = all.map((p) => -p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, pad = 9;
  const z = Math.min((width - pad * 2) / Math.max(w, 1e-4), (height - pad * 2) / Math.max(h, 1e-4));
  const at = (p: LonLat) => [(p[0] * k - x0) * z + (width - w * z) / 2, (-p[1] - y0) * z + (height - h * z) / 2] as const;
  const d = lines.filter((l) => l.length > 1).map((l) => `M${l.map((p) => at(p).map((n) => n.toFixed(1)).join(' ')).join('L')}`).join('');
  const [ex, ey] = at(all.at(-1)!), [sx, sy] = at(all[0]!);
  return (
    <Svg width={width} height={height} accessibilityLabel="The shape of your route so far">
      <Path d={d} stroke={color} strokeWidth={2.6} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <Circle cx={sx} cy={sy} r={3.5} fill={color} />
      <Circle cx={ex} cy={ey} r={live ? 7 : 5} fill={live ? '#84d400' : color} stroke="#fff" strokeWidth={2} />
    </Svg>
  );
}
