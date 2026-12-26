// ============================================================
// Reading a learner's photo, entirely in the browser: camera
// settings from EXIF, tonal measurements from pixels, and plain
// observations linked to lessons. It measures; it does not judge.
// ============================================================

/* ---------------- EXIF (JPEG only) ---------------- */
export function readExif(buffer) {
  const out = {};
  try {
    const v = new DataView(buffer);
    if (v.getUint16(0) !== 0xffd8) return out;
    let p = 2;
    while (p + 4 < v.byteLength) {
      const marker = v.getUint16(p), size = v.getUint16(p + 2);
      if ((marker & 0xff00) !== 0xff00 || marker === 0xffda) break;
      if (marker === 0xffe1 && v.getUint32(p + 4) === 0x45786966) return readTiff(v, p + 10);
      p += 2 + size;
    }
  } catch { /* truncated or malformed metadata: treat as none */ }
  return out;
}

function readTiff(v, base) {
  const out = {};
  const le = v.getUint16(base) === 0x4949;
  const u16 = (o) => v.getUint16(o, le), u32 = (o) => v.getUint32(o, le);
  const entries = (off, cb) => {
    const n = u16(base + off);
    for (let i = 0; i < n; i++) { const e = base + off + 2 + i * 12; cb(u16(e), e + 8); }
  };
  const ratio = (o) => { const a = base + u32(o), d = u32(a + 4); return d ? u32(a) / d : 0; };
  let exifAt = 0;
  entries(u32(base + 4), (tag, val) => { if (tag === 0x8769) exifAt = u32(val); });
  if (!exifAt) return out;
  try {
    entries(exifAt, (tag, val) => {
      if (tag === 0x829a) out.s = ratio(val);
      else if (tag === 0x829d) out.f = ratio(val);
      else if (tag === 0x8827) out.iso = u16(val);
      else if (tag === 0x920a) out.fl = ratio(val);
      else if (tag === 0xa405) out.fl35 = u16(val);
    });
  } catch { /* keep what was readable */ }
  for (const k of Object.keys(out)) if (!(out[k] > 0) || !Number.isFinite(out[k])) delete out[k];
  return out;
}

export const shutterLabel = (s) => s >= 0.4 ? `${+s.toFixed(1)}s` : `1/${Math.round(1 / s)}s`;
export function exifLine(x = {}) {
  return [x.f && `f/${+x.f.toFixed(1)}`, x.s && shutterLabel(x.s), x.iso && `ISO ${x.iso}`,
    x.fl35 ? `${x.fl35}mm equiv.` : x.fl && `${Math.round(x.fl)}mm`].filter(Boolean).join(' · ');
}

/* ---------------- tones ---------------- */
// data: RGBA bytes. Returns percentages and 0-255 levels.
export function measure(data) {
  const hist = new Array(256).fill(0);
  let n = 0, white = 0, black = 0, sum = 0, r = 0, b = 0;
  for (let i = 0; i < data.length; i += 4) {
    const R = data[i], G = data[i + 1], B = data[i + 2];
    const y = Math.round(0.2126 * R + 0.7152 * G + 0.0722 * B);
    hist[y]++; n++; sum += y; r += R; b += B;
    if (R >= 251 && G >= 251 && B >= 251) white++;
    if (R <= 5 && G <= 5 && B <= 5) black++;
  }
  const at = (q) => { let c = 0; for (let i = 0; i < 256; i++) { c += hist[i]; if (c >= n * q) return i; } return 255; };
  const bins = Array.from({ length: 32 }, (_, i) => hist.slice(i * 8, i * 8 + 8).reduce((x, y) => x + y, 0));
  const peak = Math.max(...bins, 1);
  return {
    mean: Math.round(sum / n), range: at(.95) - at(.05),
    white: +(white / n * 100).toFixed(1), black: +(black / n * 100).toFixed(1),
    warm: Math.round((r - b) / n), bins: bins.map(x => Math.round(x / peak * 100)),
  };
}

/* ---------------- observations ---------------- */
export function observe(m, x = {}) {
  const out = [];
  const add = (text, lesson) => out.push({ text, lesson });
  if (m.white >= 2) add(`${m.white}% of the frame is pure white, with no detail left to recover. Fine for a light source; a problem on skin, sky or a dress.`, 'exposure/metering-histogram');
  if (m.black >= 8) add(`${m.black}% is pure black. If it isn't a deliberate silhouette or low-key look, there may be detail worth exposing for.`, 'exposure/metering-histogram');
  if (m.mean < 65) add('The frame is dark overall. Moody on purpose, or did a bright background fool the meter?', 'fundamentals/camera-modes');
  else if (m.mean > 190) add('The frame is very bright overall. Airy on purpose, or overexposed?', 'fundamentals/camera-modes');
  if (m.range < 90) add('Tones sit in a narrow band, so it may look flat. Look for more directional light, or set the black and white points when you edit.', 'editing/core-adjustments');
  if (m.warm >= 45) add('Colours lean warm. Lovely at golden hour; under indoor bulbs, check white balance.', 'light/color-wb');
  else if (m.warm <= -25) add('Colours lean cool, which is typical of open shade or blue hour. Warm the white balance if skin looks grey.', 'light/color-wb');
  const fl = x.fl35 || x.fl;
  if (x.s && fl && x.s < 0.5 && x.s > 1.05 / fl) add(`${shutterLabel(x.s)} at ${Math.round(fl)}mm is slower than the 1/focal-length guide. Without stabilisation or support, zoom to 100% and check for shake.`, 'fundamentals/holding-and-handling');
  if (x.iso >= 3200) add(`ISO ${x.iso} got the shot, at some cost in noise. Was there a stop to be had from aperture or shutter first?`, 'exposure/iso');
  if (x.f >= 16) add(`At f/${+x.f.toFixed(1)}, diffraction starts to soften fine detail. f/8 to f/11 is usually sharper if it covers your depth.`, 'focus/sharpness-troubleshooting');
  return out;
}

/* ---------------- loading a file ---------------- */
export async function openPhoto(file) {
  const exif = readExif(await file.slice(0, 256 * 1024).arrayBuffer());
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const draw = (max) => {
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
    const g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.imageSmoothingQuality = 'high'; g.drawImage(bmp, 0, 0, c.width, c.height);
    return { c, g };
  };
  try {
    const small = draw(320);
    const tones = measure(small.g.getImageData(0, 0, small.c.width, small.c.height).data);
    // re-encoding drops all metadata, including any GPS position
    const blob = await new Promise((ok, no) => draw(1400).c.toBlob(b => b ? ok(b) : no(new Error('encode failed')), 'image/jpeg', .86));
    return { blob, read: { ...tones, x: exif } };
  } finally { bmp.close(); }
}

/* ---------------- photo store (this browser only) ---------------- */
function db() {
  return new Promise((ok, no) => {
    const q = indexedDB.open('darkroom-roll', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('photos');
    q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error);
  });
}
async function run(mode, fn) {
  const d = await db();
  try {
    return await new Promise((ok, no) => {
      const tx = d.transaction('photos', mode), r = fn(tx.objectStore('photos'));
      tx.oncomplete = () => ok(r.result); tx.onerror = tx.onabort = () => no(tx.error);
    });
  } finally { d.close(); }
}
export const putPhoto = (key, blob) => run('readwrite', s => s.put(blob, key));
export const getPhoto = (key) => run('readonly', s => s.get(key)).catch(() => null);
export const deletePhoto = (key) => run('readwrite', s => s.delete(key));
