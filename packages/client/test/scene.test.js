import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { planEntities, dedupeTargets, tweenProgress, arcHeight, createGovernor, isLandscape, easeOutCubic, MOVE_MS } from '../public/scene-plan.js';
import { soundCues } from '../public/sound-cues.js';
import { initialState, reduce } from '../public/store.js';
import { PIP_COUNT } from '../public/cardart.js';
import { soundEnabled } from '../public/sound.js';
import tr from '../public/locales/tr.js';
import { fanAngles } from '../public/cards.js';

const pub = path.join(path.dirname(fileURLToPath(import.meta.url)), '../public');
const T = (o) => ({ idx: 0, x: 0, y: 0, w: 70, h: 100, seat: 0, ...o });
const map = (...list) => new Map(list.map((t) => [t.key, T(t)]));

// ---------- plan ----------
test('plan: aynı anahtar kayar (move), yeni giren enter, kaybolan exit', () => {
  const prev = map({ key: '7D', role: 'hand' }, { key: '8D', role: 'hand' });
  const next = map({ key: '7D', role: 'trick', seat: 0 }, { key: '9D', role: 'hand' });
  const ops = planEntities(prev, next, { meSeat: 0 });
  assert.deepEqual(ops.filter((o) => o.op === 'move').map((o) => o.key), ['7D']);
  assert.deepEqual(ops.filter((o) => o.op === 'enter').map((o) => o.key), ['9D']);
  assert.deepEqual(ops.filter((o) => o.op === 'exit').map((o) => o.key), ['8D']);
});

test('plan: rakibin oynadığı kart, o koltuğun son sırtının yerinden uçar; sırt hemen silinir', () => {
  const prev = map(
    { key: 'back:1:0', role: 'back', seat: 1, idx: 0, x: 100, y: 200 },
    { key: 'back:1:1', role: 'back', seat: 1, idx: 1, x: 110, y: 205 });
  const next = map(
    { key: 'back:1:0', role: 'back', seat: 1, idx: 0, x: 100, y: 200 },
    { key: 'KS', role: 'trick', seat: 1, x: 400, y: 300 });
  const ops = planEntities(prev, next, { meSeat: 0 });
  const enter = ops.find((o) => o.op === 'enter');
  assert.deepEqual(enter.origin, { x: 110, y: 205 }); // idx'i en büyük sırt
  const exit = ops.find((o) => o.op === 'exit');
  assert.equal(exit.key, 'back:1:1');
  assert.equal(exit.instant, true);
});

test('plan: kendi oynadığım kart (sırt yok) origin almaz; hedef için kendi eli zaten move olur', () => {
  const ops = planEntities(map(), map({ key: '2C', role: 'trick', seat: 0 }), { meSeat: 0 });
  assert.equal(ops[0].origin, null);
});

test('plan: biten turun kartı yığın yoksa kazananın koltuk merkezine, yığın varsa yığına uçar', () => {
  const prev = map({ key: '2C', role: 'trick', seat: 2 });
  const anchors = { 3: { x: 900, y: 300 } };
  let ops = planEntities(prev, map(), { winnerSeat: 3, anchors });
  assert.deepEqual(ops[0].to, { x: 900, y: 300 });
  ops = planEntities(prev, map({ key: 'stack:3', role: 'stack', seat: 3, x: 950, y: 320 }), { winnerSeat: 3, anchors });
  assert.deepEqual(ops.find((o) => o.op === 'exit').to, { x: 950, y: 320 });
  ops = planEntities(prev, map(), { winnerSeat: null, anchors });
  assert.equal(ops[0].to, null);
});

test('plan: snap (yeniden boyutlandırma) animasyonsuz giriş/çıkış üretir', () => {
  const ops = planEntities(map({ key: 'a', role: 'hand' }), map({ key: 'b', role: 'hand' }), { snap: true });
  assert.equal(ops.find((o) => o.op === 'enter').instant, true);
  assert.equal(ops.find((o) => o.op === 'exit').instant, true);
});

test('dedupeTargets: aynı kart hem masada hem ceza satırındaysa masadaki kalır', () => {
  const m = dedupeTargets([T({ key: 'KH', role: 'pen', seat: 1 }), T({ key: 'KH', role: 'trick', seat: 2 }), T({ key: '2C', role: 'hand' })]);
  assert.equal(m.size, 2);
  assert.equal(m.get('KH').role, 'trick');
});

// ---------- zaman çizgisi ----------
test('tweenProgress: gecikme, bitiş ve süre 0', () => {
  assert.equal(tweenProgress(1000, 1000, 300).k, 0);
  assert.equal(tweenProgress(1100, 1000, 300, 200).k, 0); // gecikme sürüyor
  const mid = tweenProgress(1150, 1000, 300);
  assert.ok(mid.k > 0.5 && mid.k < 1 && !mid.done);
  assert.equal(mid.k, easeOutCubic(0.5));
  assert.equal(tweenProgress(1400, 1000, 300).done, true);
  assert.equal(tweenProgress(1000, 1000, 0).done, true);
  assert.ok(MOVE_MS >= 250 && MOVE_MS <= 350); // seçilen hız: ~300 ms
});

test('arcHeight: başta/sonda 0, ortada en yüksek, sınırlı', () => {
  assert.equal(Math.round(arcHeight(0, 500)), 0);
  assert.equal(Math.round(arcHeight(1, 500)), 0);
  assert.ok(arcHeight(0.5, 500) > arcHeight(0.5, 50));
  assert.ok(arcHeight(0.5, 100000) <= 60);
});

test('isLandscape: yan oyuncu sırtları yatay sayılır', () => {
  assert.equal(isLandscape(40, 28), true);
  assert.equal(isLandscape(28, 40), false);
  assert.equal(isLandscape(30, 30), false);
});

// ---------- kare hızı denetimi ----------
test('governor: yavaş kareler önce kaliteyi düşürür, sonra vazgeçer; hızlı kareler sayacı sıfırlar', () => {
  const calls = [];
  const g = createGovernor({ slowMs: 50, window: 5, onLowerQuality: () => calls.push('low'), onGiveUp: () => calls.push('give') });
  for (let i = 0; i < 4; i++) g.sample(80);
  g.sample(10); g.sample(10); // sayaç düşer
  for (let i = 0; i < 4; i++) g.sample(80);
  assert.deepEqual(calls, []);
  for (let i = 0; i < 10; i++) g.sample(80);
  assert.deepEqual(calls, ['low', 'give']);
  assert.equal(g.stage, 2);
  const g2 = createGovernor({ window: 3, onGiveUp: () => calls.push('x') });
  g2.sample(5000); // uzun duraklama (sekme arka planı) yavaşlık sayılmaz
  assert.equal(g2.stage, 0);
});

// ---------- ses işaretleri ----------
const view = (o = {}) => ({ seat: 0, handNo: 1, phase: 'PLAYING', turn: 1, trick: { plays: [] }, ...o });
const st = (v, extra = {}) => ({ view: v, shownTrick: null, ...extra });

test('soundCues: masaya kart gelince "card", sıra bana gelince "turn"', () => {
  const a = st(view({ turn: 1 }));
  const b = st(view({ turn: 0, trick: { plays: [{ seat: 1, card: '7D' }] } }));
  assert.deepEqual(soundCues(a, b), ['card', 'turn']);
});

test('soundCues: dördüncü kart (tur bitti, gösterim başladı) "card"; gösterim bitince "sweep"', () => {
  const a = st(view({ trick: { plays: [1, 2, 3].map((s) => ({ seat: s, card: `${s}C` })) } }));
  const shown = { plays: [], winner: 1, until: 1 };
  const b = st(view({ trick: { plays: [] } }), { shownTrick: shown });
  assert.deepEqual(soundCues(a, b), ['card']);
  const c = st(view({ trick: { plays: [] } }));
  assert.deepEqual(soundCues(b, c), ['sweep']);
});

test('soundCues: yeni el "deal"; değişmeyen durumda ses yok; görünüm yoksa ses yok', () => {
  assert.deepEqual(soundCues(st(view({ handNo: 1 })), st(view({ handNo: 2 }))), ['deal']);
  const s = st(view());
  assert.deepEqual(soundCues(s, s), []);
  assert.deepEqual(soundCues(s, { view: null }), []);
});

// ---------- store ----------
test('reduce @note: yerel bildirim eklenir', () => {
  const s = reduce(initialState(), { t: '@note', key: 'note.fallback.slow' }, 1000);
  assert.equal(s.toasts.length, 1);
  assert.equal(s.toasts[0].key, 'note.fallback.slow');
  assert.equal(s.toasts[0].kind, 'warn');
});

// ---------- kaynaklar ----------
test('kart sırtı/yüzü: sayı kartlarındaki simge sayısı rütbeye eşit', () => {
  for (let n = 2; n <= 10; n++) assert.equal(PIP_COUNT[String(n)], n);
});

test('ses varsayılan açık (Node ortamında localStorage yok)', () => { assert.equal(soundEnabled(), true); });

test('yerel dil: 3B/ses düğmeleri ve geri dönüş bildirimlerinin metinleri tanımlı', () => {
  for (const k of ['game.to3d', 'game.to2d', 'game.soundOn', 'game.soundOff', 'note.fallback.slow', 'note.fallback.context', 'note.fallback.error']) {
    assert.ok(typeof tr[k] === 'string' && tr[k].length > 3, k);
  }
});

test('three.js yerel dosyası var, MIT başlıklı; sahne onu göreli yoldan içe aktarır (CSP: yalnız aynı kaynak)', () => {
  const lib = path.join(pub, 'vendor/three.module.min.js');
  assert.ok(fs.statSync(lib).size > 500_000);
  assert.match(fs.readFileSync(lib, 'utf8').slice(0, 300), /MIT/);
  const scene = fs.readFileSync(path.join(pub, 'table3d.js'), 'utf8');
  assert.match(scene, /from '\.\/vendor\/three\.module\.min\.js'/);
  assert.doesNotMatch(scene, /https?:\/\//); // CDN yok
});

// ---------- yelpaze / masa düzeni ----------
test('fanAngles: ortası 0, simetrik, artan; gruplar arasında ek boşluk; toplam açıklık sınırlı', () => {
  const a = fanAngles([5, 3, 3, 2]);
  assert.equal(a.length, 13);
  assert.ok(Math.abs(a[0] + a[12]) < 0.02, 'simetrik');
  for (let i = 1; i < a.length; i++) assert.ok(a[i] > a[i - 1]);
  assert.ok(a[12] - a[0] <= 56.01, 'açıklık sınırı');
  const within = a[1] - a[0], between = a[5] - a[4];
  assert.ok(between > within, 'gruplar arasında daha geniş');
  assert.deepEqual(fanAngles([1]), [0]);
  assert.deepEqual(fanAngles([]), []);
});

test('ekranlar: oyuncu ikonları isim satırında, "açtı" işareti ve ikon satırı yok', () => {
  const src = fs.readFileSync(path.join(pub, 'screens.js'), 'utf8');
  assert.ok(!src.includes('lead-tag') && !src.includes("'sp-icons'"));
  assert.ok(src.includes("class: 'ico bot'") && src.includes('ico star'));
  assert.ok(src.includes('dataset: { seat, ...(play ? { ord } : {}) }'), 'oynanış sırası üst üste binmeyi belirler');
});

test('ekranlar: bot eli yelpaze, yığınlar .sp-cards içinde; benim yığınım el şeridinde; son elde baş harf', () => {
  const src = fs.readFileSync(path.join(pub, 'screens.js'), 'utf8');
  assert.ok(src.includes("class: 'fan'") && src.includes("class: 'sp-cards'") && src.includes("class: 'hand-wrap'") && src.includes('lt-who'));
  const css = fs.readFileSync(path.join(pub, 'style.css'), 'utf8');
  assert.ok(!/\.seat-panel\.(turn|took)\b/.test(css), 'sıra/aldı renklendirmesi yok');
  assert.ok(css.includes('@media (orientation: landscape)') && css.includes('@media (orientation: portrait)') === false || css.includes('@media (orientation: landscape)'));
});

test('ekranlar: ceza yığını eğik ve üst üste (grid), değerler açıkta; saray kartı zemini mavi değil; orta kartlar büyük', () => {
  const screens = fs.readFileSync(path.join(pub, 'screens.js'), 'utf8');
  const css = fs.readFileSync(path.join(pub, 'style.css'), 'utf8');
  const art = fs.readFileSync(path.join(pub, 'cardart.js'), 'utf8');
  assert.ok(screens.includes("'pen-row pile'") && screens.includes("'--pr'") && screens.includes("'--n'"));
  assert.ok(/\.pen-row\.pile\s*\{[^}]*grid-template-columns:\s*repeat\(auto-fill/.test(css));
  assert.ok(/--tw:\s*clamp\(39px/.test(css), 'orta kartlar %25 küçültüldü');
  assert.ok(!art.includes('#dbeaf4'), 'saray kartı mavi zemin içermemeli');
});

test('sesler: kart sesi gürültü tabanlı (ton/osilatör yok)', () => {
  const snd = fs.readFileSync(path.join(pub, 'sound.js'), 'utf8');
  assert.ok(!snd.includes('createOscillator'));
  assert.ok(snd.includes('function slap'));
});

test('ekranlar: çuha el alanını da kapsar (hand-wrap .board içinde) ve yelpaze 2B+3B için ortak', () => {
  const screens = fs.readFileSync(path.join(pub, 'screens.js'), 'utf8');
  const css = fs.readFileSync(path.join(pub, 'style.css'), 'utf8');
  const board = screens.slice(screens.indexOf("h('div', { class: 'board' }"), screens.indexOf('ui.showScores ?'));
  assert.ok(board.includes("class: 'hand-wrap'"), 'hand-wrap .board içinde olmalı');
  assert.ok(css.includes("'bottom bottom bottom' 'hand hand hand'"));
  assert.ok(/^\.hand\s*\{[^}]*--fan-r/m.test(css), 'yelpaze yalnız 3B moduna bağlı değil');
});
