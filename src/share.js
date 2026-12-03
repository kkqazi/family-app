/* Sharing out to WhatsApp (or anything on the phone's share sheet).
 * The message itself carries the news — a picture card plus text — so it is useful even to
 * someone who hasn't joined yet; the link is a bonus that brings them into the app. */

// Invite link: the family code is built in, and `go` says which screen to open after joining.
export function inviteLink(code, go) {
  const q = new URLSearchParams(); if (code) q.set('join', code); if (go) q.set('go', go);
  return location.origin + '/' + (q.toString() ? '?' + q.toString() : '');
}

export async function shareOut({ text, url, file, title }) {
  const full = [text, url].filter(Boolean).join('\n');
  try {
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text: full, title }); return 'shared'; }
    if (navigator.share) { await navigator.share({ text: full, title }); return 'shared'; }
  } catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
  window.open('https://wa.me/?text=' + encodeURIComponent(full), '_blank', 'noopener');
  return 'whatsapp';
}

// Turn a photo already in the app into a file the share sheet can send
export async function photoFile(url, name = 'family-photo.jpg') {
  try { const b = await (await fetch(url)).blob(); return new File([b], name, { type: b.type || 'image/jpeg' }); } catch (e) { return null; }
}

/* ---------- picture cards (drawn on the phone, no server needed) ---------- */
function loadImg(src) { return new Promise(res => { if (!src) return res(null); const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }); }
function wrap(ctx, text, x, y, maxW, lh, maxLines) {
  const words = String(text).split(/\s+/); let line = '', n = 0;
  for (let i = 0; i < words.length; i++) {
    const t = line ? line + ' ' + words[i] : words[i];
    if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, y); y += lh; line = words[i]; if (++n >= maxLines - 1) { line = words.slice(i).join(' '); while (ctx.measureText(line + '…').width > maxW && line.length) line = line.slice(0, -1); ctx.fillText(line + (i < words.length - 1 ? '…' : ''), x, y); return y + lh; } }
    else line = t;
  }
  if (line) { ctx.fillText(line, x, y); y += lh; }
  return y;
}
// 1080×1350 card: big headline, a picture (or initials), a line of detail and a footer
export async function makeCard({ emoji, title, line, sub, pic, initials, color = '#0F5E5A', footer = 'Our family app' }) {
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0B4744'); g.addColorStop(1, '#1C8D80');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.globalAlpha = .08; x.fillStyle = '#fff'; for (let i = 0; i < 26; i++) { x.beginPath(); x.arc((i * 397) % W, (i * 613) % H, 30 + (i * 37) % 90, 0, 7); x.fill(); } x.globalAlpha = 1;
  const img = await loadImg(pic);
  const R = 300, cx = W / 2, cy = 430;
  x.save(); x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.closePath(); x.fillStyle = color; x.fill(); x.clip();
  if (img) { const s = Math.max(2 * R / img.width, 2 * R / img.height); x.drawImage(img, cx - img.width * s / 2, cy - img.height * s / 2, img.width * s, img.height * s); }
  else { x.fillStyle = '#fff'; x.font = '900 220px Nunito, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(initials || '♥', cx, cy + 10); }
  x.restore();
  x.lineWidth = 14; x.strokeStyle = '#fff'; x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.stroke();
  x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff';
  x.font = '120px system-ui, sans-serif'; x.fillText(emoji || '', cx, cy + R + 40 - 0);
  x.font = '900 86px Nunito, system-ui, sans-serif'; let y = wrap(x, title, cx, 950, W - 140, 96, 2);
  x.font = '700 52px Nunito, system-ui, sans-serif'; x.globalAlpha = .95; if (line) y = wrap(x, line, cx, y + 10, W - 160, 62, 2);
  x.globalAlpha = .85; x.font = '600 42px Nunito, system-ui, sans-serif'; if (sub) y = wrap(x, sub, cx, y + 6, W - 160, 52, 2);
  x.globalAlpha = .9; x.fillStyle = 'rgba(255,255,255,.14)'; x.fillRect(0, H - 110, W, 110); x.fillStyle = '#fff'; x.font = '800 40px Nunito, system-ui, sans-serif'; x.fillText('💚 ' + footer, cx, H - 42);
  return new Promise(res => c.toBlob(b => res(b ? new File([b], 'family-card.png', { type: 'image/png' }) : null), 'image/png'));
}
