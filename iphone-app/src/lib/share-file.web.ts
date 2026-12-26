import { say } from '../ui/ask';
import { MOCKUP } from './mockup';

export async function shareGpx(name: string, text: string): Promise<void> {
  if (MOCKUP) return say('On a real phone, this shares the route as a map file.');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/gpx+xml' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
