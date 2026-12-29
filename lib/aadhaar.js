// Aadhaar checks in the browser, so a mistake shows at once. The backend repeats all of them
// (backend/src/auth/identity.ts): keep the two in step.
const D = ['0123456789', '1234067895', '2340178956', '3401289567', '4012395678', '5987604321', '6598710432', '7659821043', '8765932104', '9876543210'];
const P = ['0123456789', '1576283094', '5803796142', '8916043527', '9453126870', '4286573901', '2793806415', '7046913258'];
export const MIN_AGE = 18;

export const digitsOf = (v) => String(v || '').replace(/\D/g, '');
export const grouped = (v) => digitsOf(v).slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ');

export function aadhaarProblem(value) {
  const n = digitsOf(value);
  if (!n) return 'Enter your 12-digit Aadhaar number';
  if (n.length === 16) return 'That looks like a 16-digit Virtual ID. Enter the 12-digit Aadhaar number';
  if (n.length !== 12) return 'An Aadhaar number has 12 digits';
  const sum = [...n].reverse().reduce((c, d, i) => Number(D[c][Number(P[i % 8][Number(d)])]), 0);
  if (!/^[2-9]/.test(n) || sum !== 0 || /^(\d)\1+$/.test(n)) return 'This Aadhaar number is not valid. Check the digits on your card';
  return null;
}

/** The latest date of birth (YYYY-MM-DD, India) of someone old enough to work with us. */
export function latestDob() {
  const t = new Date(Date.now() + 5.5 * 3600e3);
  t.setUTCFullYear(t.getUTCFullYear() - MIN_AGE);
  return t.toISOString().slice(0, 10);
}
export const dobProblem = (iso) => (!iso ? 'Enter your date of birth' : iso > latestDob() ? `You must be ${MIN_AGE} or older to work with us` : null);

const MAX_BYTES = 2 * 1024 * 1024, LONG_SIDE = 1800;
const bytesOf = (dataUrl) => ((dataUrl.length - dataUrl.indexOf(',') - 1) * 3) / 4;

/**
 * Turns the picked picture into a JPEG data URL of at most 2 MB, still sharp enough to read. Redrawing
 * it also drops what phones hide in a photo, such as where it was taken. → { photo } or { problem }
 */
export async function preparePhoto(file) {
  const unreadable = { problem: 'We could not read this photo. Choose a JPG or PNG picture' };
  if (!file.type.startsWith('image/')) return { problem: 'Choose a photo (JPG or PNG), not another kind of file' };
  if (file.size > 25 * 1024 * 1024) return { problem: 'This photo is too large. Use one under 25 MB' };
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    try { await img.decode(); } catch { return unreadable; }
    const w = img.naturalWidth, h = img.naturalHeight;
    if (Math.max(w, h) < 600 || Math.min(w, h) < 350) return { problem: 'This photo is too small to read. Take a closer, clearer one' };
    const k = Math.min(1, LONG_SIDE / Math.max(w, h));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w * k); canvas.height = Math.round(h * k);
    if (Math.min(canvas.width, canvas.height) < 350) return { problem: 'This photo is cut too narrow. Show the whole card' };
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); // see-through PNGs
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    if (blank(canvas)) return { problem: 'This photo looks blank or too dark. Take it again in good light' };
    for (const q of [0.86, 0.75, 0.6]) {
      const photo = canvas.toDataURL('image/jpeg', q);
      if (photo.startsWith('data:image/jpeg') && bytesOf(photo) <= MAX_BYTES) return { photo };
    }
    return { problem: 'This photo is too large. Take a simpler one of only the card' };
  } finally { URL.revokeObjectURL(url); }
}

/** One flat colour, or nearly black: nothing on it to read. */
function blank(source) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(source, 0, 0, 64, 64);
  const { data } = ctx.getImageData(0, 0, 64, 64), n = data.length / 4;
  let sum = 0, squares = 0;
  for (let i = 0; i < data.length; i += 4) { const y = 0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2]; sum += y; squares += y * y; }
  const mean = sum / n;
  return Math.sqrt(Math.max(0, squares / n - mean * mean)) < 8 || mean < 18;
}
