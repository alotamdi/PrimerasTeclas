// Lee un archivo MIDI estándar (.mid) y lo convierte al formato de canciones de la app.

const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
const pitchName = (m) => `${NAMES[m % 12]}${Math.floor(m / 12) - 1}`;
const FIGURES = [4, 3, 2, 1.5, 1, 0.75, 0.5, 0.25];
const Q = 0.25;   // rejilla: semicorchea
const num = (x) => String(Math.round(x * 100) / 100);

export function parseMidi(buffer) {
  const data = new Uint8Array(buffer);
  let pos = 0;
  const u8 = () => data[pos++];
  const u16 = () => (u8() << 8) | u8();
  const u32 = () => ((u8() << 24) | (u8() << 16) | (u8() << 8) | u8()) >>> 0;
  const tag = () => String.fromCharCode(u8(), u8(), u8(), u8());
  const varLen = () => { let v = 0, b; do { b = u8(); v = (v << 7) | (b & 0x7f); } while ((b & 0x80) && pos < data.length); return v; };

  if (data.length < 14 || tag() !== 'MThd') throw new Error('No es un archivo MIDI.');
  const headerLen = u32();
  u16();                               // formato
  const trackCount = u16();
  const division = u16();
  if (division & 0x8000) throw new Error('Este archivo usa tiempo SMPTE, que no se admite.');
  pos = 8 + headerLen;

  const out = { bpm: null, time: null, name: '', tracks: [] };
  for (let k = 0; k < trackCount && pos + 8 <= data.length; k++) {
    if (tag() !== 'MTrk') { const skip = u32(); pos += skip; k--; if (pos >= data.length) break; continue; }
    const len = u32();
    const end = pos + len;
    const notes = [];
    const open = new Map();
    let tick = 0, status = 0;
    while (pos < end) {
      tick += varLen();
      let b = u8();
      if (b < 0x80) { pos--; b = status; } else if (b < 0xf0) status = b;
      if (b === 0xff) {
        const type = u8(); const mlen = varLen();
        if (type === 0x51 && mlen === 3 && out.bpm == null) out.bpm = 60000000 / ((data[pos] << 16) | (data[pos + 1] << 8) | data[pos + 2]);
        else if (type === 0x58 && mlen >= 2 && !out.time) out.time = [data[pos], 2 ** data[pos + 1]];
        else if (type === 0x03 && !out.name) out.name = new TextDecoder('utf-8', { fatal: false }).decode(data.subarray(pos, pos + mlen)).trim();
        pos += mlen;
      } else if (b === 0xf0 || b === 0xf7) pos += varLen();
      else {
        const kind = b & 0xf0, ch = b & 0x0f;
        const d1 = u8();
        const d2 = kind === 0xc0 || kind === 0xd0 ? 0 : u8();
        if (ch === 9) continue;                         // percusión
        const key = ch * 128 + d1;
        if (kind === 0x90 && d2 > 0) { if (!open.has(key)) open.set(key, tick); }
        else if (kind === 0x80 || kind === 0x90) {
          const start = open.get(key);
          if (start != null) { open.delete(key); notes.push({ midi: d1, t: start / division, d: (tick - start) / division }); }
        }
      }
    }
    pos = end;
    if (notes.length) out.tracks.push(notes);
  }
  if (!out.tracks.length) throw new Error('El archivo no contiene notas.');
  return out;
}

function handTrack(notes, bar, total) {
  const groups = new Map();
  for (const n of notes) {
    if (!groups.has(n.t)) groups.set(n.t, { t: n.t, d: n.d, midis: new Set() });
    const g = groups.get(n.t);
    g.midis.add(n.midi); g.d = Math.min(g.d, n.d);
  }
  const list = [...groups.values()].sort((a, b) => a.t - b.t);
  const out = [];
  const rest = (len) => { for (const f of [4, 2, 1, 0.5, 0.25]) while (len >= f - 1e-6) { out.push(`r:${num(f)}`); len -= f; } };
  let cursor = 0;
  list.forEach((g, i) => {
    rest(g.t - cursor);
    const gap = (i + 1 < list.length ? list[i + 1].t : total) - g.t;
    const want = Math.max(Q, Math.min(g.d, gap));
    const d = FIGURES.find((f) => f <= want + 1e-6 && f <= gap + 1e-6) || Q;
    out.push(`${[...g.midis].sort((a, b) => a - b).slice(0, 5).map(pitchName).join('+')}:${num(d)}`);
    cursor = g.t + d;
  });
  rest(total - cursor);
  return out.join(' ');
}

export function midiToSong(parsed, title) {
  const time = parsed.time && parsed.time[0] > 0 && [2, 4, 8, 16].includes(parsed.time[1]) ? parsed.time : [4, 4];
  const bar = (time[0] * 4) / time[1];
  let tracks = parsed.tracks.map((t) => t.map((n) => ({ ...n, t: Math.round(n.t / Q) * Q, d: Math.max(Q, Math.round(n.d / Q) * Q) })));
  let rh, lh;
  if (tracks.length === 1) {
    rh = tracks[0].filter((n) => n.midi >= 60); lh = tracks[0].filter((n) => n.midi < 60);
  } else {
    // Con varios instrumentos se toman las dos pistas con más notas; la más aguda es la mano derecha.
    tracks = tracks.sort((a, b) => b.length - a.length).slice(0, 2);
    const mean = (t) => t.reduce((s, n) => s + n.midi, 0) / t.length;
    [rh, lh] = mean(tracks[0]) >= mean(tracks[1]) ? tracks : [tracks[1], tracks[0]];
  }
  const all = [...rh, ...lh];
  const first = Math.floor(Math.min(...all.map((n) => n.t)) / bar) * bar;   // quita compases vacíos al principio
  for (const n of all) n.t -= first;
  const end = Math.max(...all.map((n) => n.t + n.d));
  const total = Math.ceil(end / bar - 1e-6) * bar;
  const song = {
    id: `midi-${Date.now().toString(36)}`, title: (title || parsed.name || 'Canción importada').slice(0, 60),
    composer: 'Importada', level: 0, imported: true,
    bpm: Math.round(Math.min(200, Math.max(40, parsed.bpm || 100))), time,
  };
  if (rh.length) song.rh = handTrack(rh, bar, total);
  if (lh.length) song.lh = handTrack(lh, bar, total);
  song.noteCount = all.length;
  return song;
}
