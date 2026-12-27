// The site's look: near-black, cream, Ford blue, red dirt.
export const C = {
  ink: '#12110f', panel: '#1b1916', panel2: '#26221d', edge: '#3d372f', line: 'rgba(233,225,211,0.16)',
  cream: '#e9e1d3', soft: '#d8cfc0', faint: '#b9ae9c', dark: '#1a1714', paper: '#e5ddd0',
  blue: '#003478', blueEdge: '#2a62c4', sky: '#8fb6f5', red: '#9c241d', redDeep: '#5e1713', redEdge: '#c8443b',
  good: '#a9d48a', live: '#84d400', warn: '#ffb57a', tan: '#c9ab84',
} as const;
export const F = {
  body: 'Archivo-Regular', semi: 'Archivo-SemiBold', bold: 'Archivo-Bold',
  light: 'ArchivoWide-Light', wide: 'ArchivoWide-Bold', rally: 'ArchivoRally-Italic',
} as const;
export const TEAM_COLORS = ['#c0392b', '#1f5fbf', '#1e7d4a', '#8e3fae', '#b35400', '#0b7a83', '#b0246a', '#5a5f1c', '#4a3fb0', '#7a3b1e'];
export const teamColor = (no: number) => (no > 0 ? TEAM_COLORS[(no - 1) % TEAM_COLORS.length]! : C.blueEdge);
