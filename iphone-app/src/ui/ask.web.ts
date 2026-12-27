export const ask = async (_title: string, _message: string, _yes: string, _destructive = false) => true;

/** A short note at the bottom of the screen. */
export const say = (title: string, message = '') => {
  document.getElementById('note')?.remove();
  const note = Object.assign(document.createElement('div'), { id: 'note', role: 'status', textContent: [title, message].filter(Boolean).join(' ') });
  note.style.cssText = 'position:fixed;left:16px;right:16px;bottom:84px;z-index:99;padding:14px 18px;border-radius:14px;background:#e9e1d3;color:#14120f;font:16px/1.4 Archivo-SemiBold,sans-serif;text-align:center';
  document.body.append(note);
  setTimeout(() => note.remove(), 3500);
};
