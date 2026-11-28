// Kart yüzü / sırtı çizimleri (canvas). 3D sahne bunları doku olarak kullanır.
// Yazı tipine bağlı değil: takım simgeleri yol (path) ile çizilir. Papaz/kız/vale figürleri özgün, basit vektör çizimlerdir.

export const CARD_W = 240;
export const CARD_H = 340;

const INK = '#1a1a1a';
const RED = '#c62828';
const PAPER = '#fbfaf5';
const GOLD = '#d9a520';
const GOLD_DARK = '#9a6f0a';
const SKIN = '#f2cfa8';
const BLUE = '#2f5f9e';

const isRedSuit = (s) => s === 'H' || s === 'D';
const suitColor = (s) => (isRedSuit(s) ? RED : INK);

/** Takım simgesini (cx, cy) merkezli, s yüksekliğinde çizer (dolgu: mevcut fillStyle). */
export function drawSuit(ctx, suit, cx, cy, s) {
  ctx.beginPath();
  if (suit === 'H') {
    const w = s * 0.58;
    ctx.moveTo(cx, cy + s * 0.5);
    ctx.bezierCurveTo(cx - w * 1.15, cy + s * 0.02, cx - w * 0.95, cy - s * 0.52, cx, cy - s * 0.2);
    ctx.bezierCurveTo(cx + w * 0.95, cy - s * 0.52, cx + w * 1.15, cy + s * 0.02, cx, cy + s * 0.5);
  } else if (suit === 'D') {
    ctx.moveTo(cx, cy - s * 0.5);
    ctx.lineTo(cx + s * 0.34, cy);
    ctx.lineTo(cx, cy + s * 0.5);
    ctx.lineTo(cx - s * 0.34, cy);
  } else if (suit === 'S') {
    const w = s * 0.56;
    ctx.moveTo(cx, cy - s * 0.5);
    ctx.bezierCurveTo(cx - w * 1.2, cy - s * 0.08, cx - w * 1.0, cy + s * 0.5, cx - s * 0.02, cy + s * 0.2);
    ctx.lineTo(cx - s * 0.02, cy + s * 0.2);
    ctx.lineTo(cx - s * 0.16, cy + s * 0.5);
    ctx.lineTo(cx + s * 0.16, cy + s * 0.5);
    ctx.lineTo(cx + s * 0.02, cy + s * 0.2);
    ctx.bezierCurveTo(cx + w * 1.0, cy + s * 0.5, cx + w * 1.2, cy - s * 0.08, cx, cy - s * 0.5);
  } else { // C
    const r = s * 0.2;
    ctx.arc(cx, cy - s * 0.24, r, 0, Math.PI * 2);
    ctx.moveTo(cx - s * 0.2 + r, cy + s * 0.08);
    ctx.arc(cx - s * 0.2, cy + s * 0.08, r, 0, Math.PI * 2);
    ctx.moveTo(cx + s * 0.2 + r, cy + s * 0.08);
    ctx.arc(cx + s * 0.2, cy + s * 0.08, r, 0, Math.PI * 2);
    ctx.moveTo(cx - s * 0.04, cy);
    ctx.lineTo(cx - s * 0.15, cy + s * 0.5);
    ctx.lineTo(cx + s * 0.15, cy + s * 0.5);
    ctx.lineTo(cx + s * 0.04, cy);
    ctx.moveTo(cx + r * 0.7, cy);
    ctx.arc(cx, cy, r * 0.7, 0, Math.PI * 2);
  }
  ctx.closePath();
  ctx.fill();
}

// Sayı kartlarındaki simge dizilimi: [x, y] ∈ [-1, 1]; y > 0 olanlar ters çevrilir.
const T = 1 / 3;
const PIPS = {
  '2': [[0, -1], [0, 1]],
  '3': [[0, -1], [0, 0], [0, 1]],
  '4': [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  '5': [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  '6': [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
  '7': [[-1, -1], [1, -1], [0, -0.5], [-1, 0], [1, 0], [-1, 1], [1, 1]],
  '8': [[-1, -1], [1, -1], [0, -0.5], [-1, 0], [1, 0], [0, 0.5], [-1, 1], [1, 1]],
  '9': [[-1, -1], [1, -1], [-1, -T], [1, -T], [0, 0], [-1, T], [1, T], [-1, 1], [1, 1]],
  '10': [[-1, -1], [1, -1], [0, -2 * T], [-1, -T], [1, -T], [-1, T], [1, T], [0, 2 * T], [-1, 1], [1, 1]],
};
export const PIP_COUNT = Object.fromEntries(Object.entries(PIPS).map(([k, v]) => [k, v.length]));

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ---- saray kartı figürleri: üst yarı için çizilir, alt yarı 180° döndürülerek yinelenir ----
function drawCrown(ctx, cx, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, y + h);
  ctx.lineTo(cx - w / 2, y + h * 0.25);
  ctx.lineTo(cx - w / 4, y + h * 0.6);
  ctx.lineTo(cx, y);
  ctx.lineTo(cx + w / 4, y + h * 0.6);
  ctx.lineTo(cx + w / 2, y + h * 0.25);
  ctx.lineTo(cx + w / 2, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = GOLD_DARK;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawFigure(ctx, rank, suit, x0, y0, pw, ph) {
  const col = suitColor(suit);
  const cx = x0 + pw / 2;
  const robe = isRedSuit(suit) ? '#b3261e' : '#25344f';
  const trim = GOLD;
  // gövde (omuzlar + cüppe), orta çizgide kesilir
  ctx.fillStyle = robe;
  ctx.beginPath();
  ctx.moveTo(x0 + pw * 0.06, y0 + ph);
  ctx.quadraticCurveTo(x0 + pw * 0.08, y0 + ph * 0.62, cx - pw * 0.2, y0 + ph * 0.58);
  ctx.lineTo(cx + pw * 0.2, y0 + ph * 0.58);
  ctx.quadraticCurveTo(x0 + pw * 0.92, y0 + ph * 0.62, x0 + pw * 0.94, y0 + ph);
  ctx.closePath();
  ctx.fill();
  // yaka / şerit
  ctx.fillStyle = trim;
  ctx.beginPath();
  ctx.moveTo(cx - pw * 0.2, y0 + ph * 0.58);
  ctx.lineTo(cx, y0 + ph * 0.8);
  ctx.lineTo(cx + pw * 0.2, y0 + ph * 0.58);
  ctx.lineTo(cx + pw * 0.12, y0 + ph * 0.58);
  ctx.lineTo(cx, y0 + ph * 0.7);
  ctx.lineTo(cx - pw * 0.12, y0 + ph * 0.58);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(x0 + pw * 0.06, y0 + ph * 0.94, pw * 0.88, ph * 0.06);
  // boyun + yüz
  ctx.fillStyle = SKIN;
  ctx.fillRect(cx - pw * 0.06, y0 + ph * 0.46, pw * 0.12, ph * 0.14);
  ctx.beginPath();
  ctx.ellipse(cx, y0 + ph * 0.34, pw * 0.15, ph * 0.17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7a5a3a';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // gözler + ağız
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(cx - pw * 0.055, y0 + ph * 0.32, 1.8, 0, Math.PI * 2);
  ctx.arc(cx + pw * 0.055, y0 + ph * 0.32, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#9a4a3a';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx - pw * 0.04, y0 + ph * 0.42);
  ctx.quadraticCurveTo(cx, y0 + ph * 0.45, cx + pw * 0.04, y0 + ph * 0.42);
  ctx.stroke();

  if (rank === 'K') {
    // sakal + taç + asa
    ctx.fillStyle = '#5a4630';
    ctx.beginPath();
    ctx.moveTo(cx - pw * 0.15, y0 + ph * 0.36);
    ctx.quadraticCurveTo(cx - pw * 0.15, y0 + ph * 0.58, cx, y0 + ph * 0.6);
    ctx.quadraticCurveTo(cx + pw * 0.15, y0 + ph * 0.58, cx + pw * 0.15, y0 + ph * 0.36);
    ctx.quadraticCurveTo(cx, y0 + ph * 0.46, cx - pw * 0.15, y0 + ph * 0.36);
    ctx.fill();
    drawCrown(ctx, cx, y0 + ph * 0.06, pw * 0.34, ph * 0.14, GOLD);
    ctx.strokeStyle = GOLD_DARK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x0 + pw * 0.82, y0 + ph * 0.5);
    ctx.lineTo(x0 + pw * 0.82, y0 + ph);
    ctx.stroke();
    ctx.fillStyle = col;
    drawSuit(ctx, suit, x0 + pw * 0.82, y0 + ph * 0.44, ph * 0.16);
  } else if (rank === 'Q') {
    // uzun saç + taç + çiçek
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.ellipse(cx, y0 + ph * 0.3, pw * 0.19, ph * 0.2, 0, Math.PI, Math.PI * 2);
    ctx.lineTo(cx + pw * 0.19, y0 + ph * 0.62);
    ctx.lineTo(cx + pw * 0.14, y0 + ph * 0.62);
    ctx.lineTo(cx + pw * 0.14, y0 + ph * 0.34);
    ctx.lineTo(cx - pw * 0.14, y0 + ph * 0.34);
    ctx.lineTo(cx - pw * 0.14, y0 + ph * 0.62);
    ctx.lineTo(cx - pw * 0.19, y0 + ph * 0.62);
    ctx.closePath();
    ctx.fill();
    drawCrown(ctx, cx, y0 + ph * 0.04, pw * 0.3, ph * 0.13, GOLD);
    ctx.fillStyle = col;
    drawSuit(ctx, suit, x0 + pw * 0.8, y0 + ph * 0.74, ph * 0.2);
  } else { // J
    // şapka + tüy
    ctx.fillStyle = BLUE;
    ctx.beginPath();
    ctx.ellipse(cx, y0 + ph * 0.2, pw * 0.2, ph * 0.12, 0, Math.PI, Math.PI * 2);
    ctx.lineTo(cx + pw * 0.26, y0 + ph * 0.22);
    ctx.lineTo(cx - pw * 0.26, y0 + ph * 0.22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(cx + pw * 0.1, y0 + ph * 0.12);
    ctx.quadraticCurveTo(cx + pw * 0.4, y0 - ph * 0.02, cx + pw * 0.34, y0 + ph * 0.22);
    ctx.quadraticCurveTo(cx + pw * 0.26, y0 + ph * 0.08, cx + pw * 0.1, y0 + ph * 0.12);
    ctx.fill();
    ctx.fillStyle = '#6b4a2a';
    ctx.fillRect(cx - pw * 0.15, y0 + ph * 0.22, pw * 0.06, ph * 0.18);
    ctx.fillRect(cx + pw * 0.09, y0 + ph * 0.22, pw * 0.06, ph * 0.18);
    // kılıç
    ctx.strokeStyle = '#8a8f98';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x0 + pw * 0.8, y0 + ph * 0.55);
    ctx.lineTo(x0 + pw * 0.8, y0 + ph);
    ctx.stroke();
    ctx.fillStyle = col;
    drawSuit(ctx, suit, x0 + pw * 0.8, y0 + ph * 0.47, ph * 0.15);
  }
}

function drawCourt(ctx, rank, suit, w, h) {
  const px = w * 0.2, py = h * 0.12, pw = w * 0.6, ph = h * 0.76;
  ctx.fillStyle = '#fdf3d6';
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = suitColor(suit);
  ctx.lineWidth = 3;
  ctx.strokeRect(px, py, pw, ph);
  for (const flip of [false, true]) {
    ctx.save();
    if (flip) { ctx.translate(w / 2, h / 2); ctx.rotate(Math.PI); ctx.translate(-w / 2, -h / 2); }
    ctx.beginPath();
    ctx.rect(px + 2, py + 2, pw - 4, ph / 2 - 2);
    ctx.clip();
    drawFigure(ctx, rank, suit, px + 4, py + 4, pw - 8, ph / 2 - 6);
    ctx.restore();
  }
  ctx.strokeStyle = suitColor(suit);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px, h / 2);
  ctx.lineTo(px + pw, h / 2);
  ctx.stroke();
}

function drawIndex(ctx, rank, suit, w, h) {
  const col = suitColor(suit);
  ctx.fillStyle = col;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const big = rank === '10' ? 54 : 62;
  ctx.font = `800 ${big}px system-ui, "Segoe UI", Roboto, Arial, sans-serif`;
  for (const flip of [false, true]) {
    ctx.save();
    if (flip) { ctx.translate(w / 2, h / 2); ctx.rotate(Math.PI); ctx.translate(-w / 2, -h / 2); }
    ctx.fillStyle = col;
    ctx.fillText(rank, 31, 38, 50);
    drawSuit(ctx, suit, 31, 88, 38);
    ctx.restore();
  }
}

/** Kart yüzünü verilen canvas'a çizer. card: "7D", "10H", "KS". */
export function drawCardFace(canvas, card) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  const sx = w / CARD_W, sy = h / CARD_H;
  ctx.setTransform(sx, 0, 0, sy, 0, 0);
  const rank = card.slice(0, -1), suit = card.slice(-1);
  const W = CARD_W, H = CARD_H;
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  // ince iç kenar çizgisi
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 2;
  roundRect(ctx, 2, 2, W - 4, H - 4, 14);
  ctx.stroke();

  if (rank === 'K' || rank === 'Q' || rank === 'J') {
    drawCourt(ctx, rank, suit, W, H);
  } else if (rank === 'A') {
    ctx.fillStyle = suitColor(suit);
    drawSuit(ctx, suit, W / 2, H / 2, suit === 'S' ? 130 : 112);
  } else {
    const layout = PIPS[rank] ?? [];
    const x0 = W * 0.5, xr = W * 0.165;
    const y0 = H * 0.5, yr = H * 0.31;
    const ps = rank === '10' || rank === '9' ? 42 : 48;
    ctx.fillStyle = suitColor(suit);
    for (const [px, py] of layout) {
      const x = x0 + px * xr, y = y0 + py * yr;
      if (py > 0) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.PI);
        drawSuit(ctx, suit, 0, 0, ps);
        ctx.restore();
      } else {
        drawSuit(ctx, suit, x, y, ps);
      }
    }
  }
  drawIndex(ctx, rank, suit, W, H);
}

/** Kart sırtı: mavi kafes, beyaz çerçeve, ortada madalyon. */
export function drawCardBack(canvas) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  ctx.setTransform(w / CARD_W, 0, 0, h / CARD_H, 0, 0);
  const W = CARD_W, H = CARD_H;
  ctx.fillStyle = '#eef1f5';
  ctx.fillRect(0, 0, W, H);
  const m = 14;
  ctx.fillStyle = '#1d4f7c';
  ctx.fillRect(m, m, W - 2 * m, H - 2 * m);
  ctx.save();
  ctx.beginPath();
  ctx.rect(m, m, W - 2 * m, H - 2 * m);
  ctx.clip();
  ctx.strokeStyle = '#3b79ad';
  ctx.lineWidth = 3;
  for (let d = -H; d < W + H; d += 22) {
    ctx.beginPath(); ctx.moveTo(d, 0); ctx.lineTo(d + H, H); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(d, H); ctx.lineTo(d + H, 0); ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = '#eef1f5';
  ctx.lineWidth = 3;
  ctx.strokeRect(m + 8, m + 8, W - 2 * (m + 8), H - 2 * (m + 8));
  // madalyon
  ctx.fillStyle = '#eef1f5';
  ctx.beginPath(); ctx.ellipse(W / 2, H / 2, 40, 54, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1d4f7c';
  ctx.beginPath(); ctx.ellipse(W / 2, H / 2, 33, 47, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#eef1f5';
  drawSuit(ctx, 'H', W / 2, H / 2, 40);
}

/** Yumuşak köşeli gölge dokusu (siyah, kenarları saydam). */
export function drawShadow(canvas) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.filter = `blur(${Math.round(w * 0.06)}px)`;
  ctx.fillStyle = '#000';
  roundRect(ctx, w * 0.14, h * 0.14, w * 0.72, h * 0.72, w * 0.08);
  ctx.fill();
  ctx.filter = 'none';
}

/** Koltuk plakası: yuvarlatılmış koyu zemin, isteğe bağlı kenarlık ve parlama (w×h: plaka, pad: parlama payı). */
export function drawPlate(canvas, { w, h, pad, radius = 12, fill, border = null, borderWidth = 2, glow = null, scale = 1 }) {
  canvas.width = Math.ceil((w + pad * 2) * scale);
  canvas.height = Math.ceil((h + pad * 2) * scale);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, w + pad * 2, h + pad * 2);
  if (glow) {
    ctx.save();
    ctx.shadowColor = glow;
    ctx.shadowBlur = pad * 0.9;
    ctx.fillStyle = glow;
    roundRect(ctx, pad, pad, w, h, radius);
    ctx.fill();
    ctx.restore();
    ctx.globalCompositeOperation = 'destination-out'; // iç kısmı temizle: parlama yalnız dışarıda
    roundRect(ctx, pad, pad, w, h, radius);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.fillStyle = fill;
  roundRect(ctx, pad, pad, w, h, radius);
  ctx.fill();
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = borderWidth;
    roundRect(ctx, pad + borderWidth / 2, pad + borderWidth / 2, w - borderWidth, h - borderWidth, Math.max(0, radius - borderWidth / 2));
    ctx.stroke();
  }
}

/** Çuha dokusu: ince gürültü + lif çizgileri (döşenebilir). */
export function drawFelt(canvas, seed = 1) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  let s = seed >>> 0;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  const img = ctx.getImageData(0, 0, w, h);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 238 + Math.floor(rnd() * 17); // 238..255
    img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  ctx.globalAlpha = 0.06;
  ctx.strokeStyle = '#000';
  for (let i = 0; i < 220; i++) {
    const x = rnd() * w, y = rnd() * h, a = rnd() * Math.PI, l = 3 + rnd() * 7;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** Yuvarlatılmış dikdörtgen alfa haritası (beyaz = görünür). */
export function drawRoundedMask(canvas, radius) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#fff';
  roundRect(ctx, 0, 0, canvas.width, canvas.height, radius);
  ctx.fill();
}
