/* Read the date a photo was taken (EXIF DateTimeOriginal) from a JPEG, before it is resized
 * (resizing throws EXIF away). Returns 'YYYY-MM-DD' or '' if the file doesn't say. */
export async function exifDate(file) {
  try {
    const buf = new DataView(await file.slice(0, 256 * 1024).arrayBuffer());
    if (buf.getUint16(0) !== 0xFFD8) return '';
    let off = 2;
    while (off + 4 < buf.byteLength) {
      const marker = buf.getUint16(off), size = buf.getUint16(off + 2);
      if (marker === 0xFFE1 && buf.getUint32(off + 4) === 0x45786966) return readTiff(buf, off + 10);
      if ((marker & 0xFF00) !== 0xFF00) break;
      off += 2 + size;
    }
  } catch (e) { /* not a JPEG we can read */ }
  return '';
}
function readTiff(v, t) {
  const le = v.getUint16(t) === 0x4949, u16 = o => v.getUint16(t + o, le), u32 = o => v.getUint32(t + o, le);
  const ifd = (start, want) => {
    const n = u16(start), out = {};
    for (let i = 0; i < n; i++) { const e = start + 2 + i * 12, tag = u16(e); if (want.includes(tag)) out[tag] = { type: u16(e + 2), count: u32(e + 4), val: u32(e + 8), at: e + 8 }; }
    return out;
  };
  const str = ent => { if (!ent) return ''; const o = ent.count > 4 ? ent.val : ent.at; let s = ''; for (let i = 0; i < ent.count - 1; i++) s += String.fromCharCode(v.getUint8(t + o + i)); return s; };
  const root = ifd(u32(4), [0x8769, 0x0132]);
  let d = '';
  if (root[0x8769]) { const ex = ifd(root[0x8769].val, [0x9003, 0x9004]); d = str(ex[0x9003]) || str(ex[0x9004]); }
  if (!d) d = str(root[0x0132]);
  const m = /^(\d{4}):(\d{2}):(\d{2})/.exec(d);
  if (!m || m[1] < '1900' || m[1] > '2100' || m[2] === '00') return '';
  return `${m[1]}-${m[2]}-${m[3]}`;
}

// Best guess for an uploaded photo: EXIF date, else the file's date if clearly in the past, else unknown
export async function photoDate(file) {
  const e = await exifDate(file); if (e) return e;
  const lm = file.lastModified;
  if (lm && Date.now() - lm > 3 * 86400000) { const d = new Date(lm); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
  return '';
}
