// Dibujo del pentagrama en Canvas 2D. Claves y figuras trazadas a mano, sin fuentes musicales.
import { noteLabel } from './notation.js';

const STAFF = {
  rh: { bottom: 30, clef: 'treble' },  // línea inferior: Mi4
  lh: { bottom: 18, clef: 'bass' },    // línea inferior: Sol2
};

let palette = null;
function colors() {
  if (palette) return palette;
  const css = getComputedStyle(document.documentElement);
  const v = (name) => css.getPropertyValue(name).trim();
  palette = {
    ink: v('--sheet-ink'), muted: v('--sheet-muted'), bg: v('--sheet'), line: v('--sheet-line'),
    rh: v('--note-rh'), lh: v('--note-lh'), hit: v('--note-hit'), good: v('--note-good'), miss: v('--note-miss'),
  };
  return palette;
}

function groupsOf(piece) {
  if (piece._groups) return piece._groups;
  const map = new Map();
  for (const n of piece.notes) {
    const key = `${n.hand}@${n.t}`;
    if (!map.has(key)) map.set(key, { t: n.t, d: n.d, hand: n.hand, notes: [] });
    map.get(key).notes.push(n);
  }
  const minD = Math.min(...piece.notes.map((n) => n.d), ...piece.rests.map((r) => r.d));
  piece._spread = minD <= 0.25 ? 11 : minD <= 0.5 ? 7.5 : 6;   // espacios de pentagrama por negra
  return (piece._groups = [...map.values()]);
}

function figure(d) {
  const base = [4, 2, 1, 0.5, 0.25].find((b) => b <= d + 1e-6) || 0.25;
  const rem = d - base;
  const dots = Math.abs(rem - base / 2) < 1e-6 ? 1 : Math.abs(rem - base * 0.75) < 1e-6 ? 2 : 0;
  return { base, dots };
}

function fit(canvas) {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

function trebleClef(ctx, x, yG, sp) {
  ctx.save(); ctx.translate(x, yG); ctx.scale(sp, sp);
  ctx.lineWidth = 0.17; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(0.05, 0.55);
  ctx.bezierCurveTo(-0.6, 0.55, -0.6, -0.45, 0.05, -0.5);
  ctx.bezierCurveTo(0.85, -0.55, 0.95, 0.6, 0.1, 0.95);
  ctx.bezierCurveTo(-0.95, 1.3, -1.35, 0.0, -0.75, -0.95);
  ctx.bezierCurveTo(-0.3, -1.65, 0.6, -2.2, 0.55, -3.3);
  ctx.bezierCurveTo(0.5, -4.25, -0.25, -4.0, -0.2, -2.85);
  ctx.lineTo(0.3, 1.6);
  ctx.bezierCurveTo(0.4, 2.4, -0.45, 2.5, -0.55, 1.95);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(-0.42, 1.9, 0.24, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function bassClef(ctx, x, yF, sp) {
  ctx.save(); ctx.translate(x, yF); ctx.scale(sp, sp);
  ctx.lineWidth = 0.2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(-0.85, 0.05, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-1.05, -0.1);
  ctx.bezierCurveTo(-1.0, -1.25, 0.85, -1.4, 0.85, 0.0);
  ctx.bezierCurveTo(0.85, 1.3, -0.2, 2.3, -1.2, 2.8);
  ctx.stroke();
  for (const dy of [-0.5, 0.5]) { ctx.beginPath(); ctx.arc(1.4, dy, 0.15, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

function drawRest(ctx, x, top, sp, d) {
  const { base, dots } = figure(d);
  ctx.lineWidth = 0.22 * sp; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (base >= 4 || (base === 2 && dots)) ctx.fillRect(x - 0.6 * sp, top + sp, 1.2 * sp, 0.5 * sp);
  else if (base === 2) ctx.fillRect(x - 0.6 * sp, top + 1.5 * sp, 1.2 * sp, 0.5 * sp);
  else if (base === 1) {
    ctx.beginPath();
    ctx.moveTo(x - 0.25 * sp, top + 0.8 * sp);
    ctx.lineTo(x + 0.3 * sp, top + 1.6 * sp);
    ctx.lineTo(x - 0.3 * sp, top + 2.2 * sp);
    ctx.lineTo(x + 0.3 * sp, top + 2.8 * sp);
    ctx.quadraticCurveTo(x - 0.6 * sp, top + 2.6 * sp, x - 0.1 * sp, top + 3.4 * sp);
    ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(x - 0.3 * sp, top + 1.65 * sp, 0.26 * sp, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 0.3 * sp, top + 1.8 * sp);
    ctx.quadraticCurveTo(x + 0.2 * sp, top + 1.9 * sp, x + 0.4 * sp, top + 1.5 * sp);
    ctx.lineTo(x - 0.05 * sp, top + 3.1 * sp); ctx.stroke();
  }
  if (dots && base < 2) { ctx.beginPath(); ctx.arc(x + 0.8 * sp, top + 1.5 * sp, 0.16 * sp, 0, Math.PI * 2); ctx.fill(); }
}

// view: { beat, states, currentIds, showNames, showFingers, system, still }
export function drawStaff(canvas, piece, view = {}) {
  const { ctx, w, h } = fit(canvas);
  const c = colors();
  const groups = groupsOf(piece);
  const grand = piece.hands.length === 2;
  const sp = Math.min(12, h / (grand ? 28.5 : 17));
  const tops = {};
  if (grand) { tops.rh = 5.5 * sp; tops.lh = 16.5 * sp; } else tops[piece.hands[0]] = 5.5 * sp;
  const gutter = 8.2 * sp;
  const beat = view.still ? 0 : view.beat ?? 0;
  const px0 = view.still ? gutter + 2 * sp : gutter + Math.max(2.5 * sp, (w - gutter) * 0.2);
  // Las ilustraciones fijas se encogen para caber enteras.
  const ppb = view.still ? Math.min(piece._spread * sp, (w - px0 - 1.5 * sp) / piece.total) : piece._spread * sp;
  const xOf = (t) => px0 + (t - beat) * ppb;
  const yOf = (hand, step) => tops[hand] + 4 * sp - (step - STAFF[hand].bottom) * sp / 2;
  const states = view.states || {};

  ctx.clearRect(0, 0, w, h);

  const staffLines = () => {
    ctx.strokeStyle = c.line; ctx.lineWidth = 1;
    for (const hand of piece.hands) {
      for (let i = 0; i < 5; i++) {
        const y = Math.round(tops[hand] + i * sp) + 0.5;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }
    }
  };
  staffLines();

  // Cursor
  if (!view.still) {
    ctx.fillStyle = c.rh; ctx.globalAlpha = 0.1;
    ctx.fillRect(px0 - 1.2 * sp, 1.5 * sp, 2.4 * sp, h - 3 * sp);
    ctx.globalAlpha = 0.5; ctx.fillRect(px0 - 0.5, 1.5 * sp, 1, h - 3 * sp);
    ctx.globalAlpha = 1;
  }

  // Líneas de compás
  const yTop = tops[piece.hands[0]];
  const yBot = tops[piece.hands[piece.hands.length - 1]] + 4 * sp;
  ctx.strokeStyle = c.line; ctx.lineWidth = 1.2;
  for (let b = piece.beatsPerBar; b <= piece.total + 1e-6; b += piece.beatsPerBar) {
    const last = b >= piece.total - 1e-6;
    const x = Math.round(xOf(b) - (last ? 0 : Math.min(1.4 * sp, ppb * 0.12 + sp * 0.9)));
    if (x < -10 || x > w + 10) continue;
    ctx.beginPath(); ctx.moveTo(x, yTop); ctx.lineTo(x, yBot); ctx.stroke();
    if (last) { ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 5, yTop); ctx.lineTo(x + 5, yBot); ctx.stroke(); ctx.lineWidth = 1.2; }
  }

  // Silencios
  ctx.fillStyle = c.muted; ctx.strokeStyle = c.muted;
  for (const r of piece.rests) {
    const x = xOf(r.t);
    if (x < -40 || x > w + 40) continue;
    drawRest(ctx, x, tops[r.hand], sp, r.d);
  }

  // Notas
  const rx = 0.64 * sp, ry = 0.46 * sp;
  const nameSize = Math.max(10, 1.25 * sp);
  ctx.textAlign = 'center';
  for (const g of groups) {
    const x = xOf(g.t);
    if (x < -60 || x > w + 60) continue;
    const { base, dots } = figure(g.d);
    const { bottom } = STAFF[g.hand];
    const steps = g.notes.map((n) => n.step);
    const lo = Math.min(...steps), hi = Math.max(...steps);
    const first = g.notes[0];
    const st = states[first.id];
    const isCurrent = view.currentIds?.has(first.id);
    const color = st === 'hit' ? c.hit : st === 'good' ? c.good : st === 'miss' ? c.miss : isCurrent ? c[g.hand] : c.ink;
    ctx.fillStyle = color; ctx.strokeStyle = color;

    // Líneas adicionales
    ctx.lineWidth = 1.2;
    const ledger = (s) => { const y = Math.round(yOf(g.hand, s)) + 0.5; ctx.beginPath(); ctx.moveTo(x - 1.15 * sp, y); ctx.lineTo(x + 1.15 * sp, y); ctx.stroke(); };
    for (let s = bottom - 2; s >= lo; s -= 2) ledger(s);
    for (let s = bottom + 10; s <= hi; s += 2) ledger(s);

    for (const n of g.notes) {
      const y = yOf(g.hand, n.step);
      ctx.save(); ctx.translate(x, y); ctx.rotate(-0.35);
      ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      if (base >= 2) { ctx.lineWidth = 0.2 * sp; ctx.stroke(); } else ctx.fill();
      ctx.restore();
      if (n.acc) {
        ctx.font = `${1.9 * sp}px system-ui, "Segoe UI Symbol", sans-serif`;
        ctx.textBaseline = 'middle';
        ctx.fillText(n.acc === '#' ? '♯' : '♭', x - 1.55 * sp, y + (n.acc === 'b' ? -0.25 * sp : 0));
      }
      for (let k = 0; k < dots; k++) {
        const onLine = (n.step - bottom) % 2 === 0;
        ctx.beginPath(); ctx.arc(x + (1.15 + k * 0.5) * sp, y - (onLine ? sp / 2 : 0), 0.16 * sp, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Plica y corchetes
    if (base < 4) {
      const up = (lo + hi) / 2 < bottom + 4;
      const sx = up ? x + rx * 0.92 : x - rx * 0.92;
      const from = up ? yOf(g.hand, lo) : yOf(g.hand, hi);
      const end = up ? yOf(g.hand, hi) - 3.3 * sp : yOf(g.hand, lo) + 3.3 * sp;
      ctx.lineWidth = 0.14 * sp; ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.moveTo(sx, from); ctx.lineTo(sx, end); ctx.stroke();
      const flags = base === 0.5 ? 1 : base === 0.25 ? 2 : 0;
      const dir = up ? 1 : -1;
      ctx.lineWidth = 0.2 * sp;
      for (let k = 0; k < flags; k++) {
        const fy = end + dir * k * 0.75 * sp;
        ctx.beginPath(); ctx.moveTo(sx, fy);
        ctx.quadraticCurveTo(sx + 1.1 * sp, fy + dir * 0.7 * sp, sx + 0.75 * sp, fy + dir * 1.8 * sp);
        ctx.stroke();
      }
    }

    if (view.showNames) {
      ctx.font = `600 ${nameSize}px system-ui, sans-serif`;
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = st ? color : c[g.hand];
      const text = g.notes.map((n) => noteLabel(n, view.system)).join('·');
      // Con dos pentagramas, los nombres de la derecha van encima para no chocar con la izquierda.
      const y = grand && g.hand === 'rh'
        ? Math.min(tops.rh - 1.7 * sp, yOf('rh', hi) - 1.5 * sp)
        : Math.max(tops[g.hand] + 8.4 * sp, yOf(g.hand, lo) + 2.6 * sp);
      ctx.fillText(text, x, y);
    }

    // Digitación: el número del dedo, por fuera de los nombres.
    const fingers = view.showFingers ? g.notes.filter((n) => n.finger).map((n) => n.finger) : [];
    if (fingers.length) {
      const above = g.hand === 'rh';
      const size = Math.max(9, 1.05 * sp);
      const y = above
        ? Math.min(tops.rh - 1.7 * sp, yOf('rh', hi) - 1.5 * sp) - (grand && view.showNames ? 1.7 * sp : 0)
        : Math.max(tops[g.hand] + 8.4 * sp, yOf(g.hand, lo) + 2.6 * sp) + (view.showNames ? 1.7 * sp : 0);
      const text = (above ? fingers : [...fingers].reverse()).join(' ');
      ctx.font = `800 ${size}px system-ui, sans-serif`;
      ctx.textBaseline = 'alphabetic';
      const wText = Math.max(1.5 * sp, ctx.measureText(text).width + 0.8 * sp);
      ctx.fillStyle = st ? color : c[g.hand];
      ctx.globalAlpha = 0.14;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(x - wText / 2, y - size * 0.95, wText, size * 1.3, size) : ctx.rect(x - wText / 2, y - size * 0.95, wText, size * 1.3);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillText(text, x, y);
    }
  }

  // Margen izquierdo: clave y compás
  const fade = ctx.createLinearGradient(gutter - 0.5 * sp, 0, gutter + 1.5 * sp, 0);
  fade.addColorStop(0, c.bg); fade.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = c.bg; ctx.fillRect(0, 0, gutter - 0.5 * sp, h);
  ctx.fillStyle = fade; ctx.fillRect(gutter - 0.5 * sp, 0, 2 * sp, h);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, gutter + 1.5 * sp, h); ctx.clip(); staffLines(); ctx.restore();
  ctx.fillStyle = c.ink; ctx.strokeStyle = c.ink;
  for (const hand of piece.hands) {
    if (STAFF[hand].clef === 'treble') trebleClef(ctx, 2.6 * sp, tops[hand] + 3 * sp, sp);
    else bassClef(ctx, 2.7 * sp, tops[hand] + sp, sp);
    ctx.font = `700 ${2.3 * sp}px Georgia, "Times New Roman", serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(piece.time[0]), 6 * sp, tops[hand] + 1.05 * sp);
    ctx.fillText(String(piece.time[1]), 6 * sp, tops[hand] + 3.05 * sp);
  }
  if (grand) {
    ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0.75, yTop); ctx.lineTo(0.75, yBot); ctx.stroke();
  }
}
