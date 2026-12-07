// Cálculos de constancia: sin DOM ni almacenamiento, para poder probarlos.

export const MIN_DAY_SECONDS = 60;   // un día cuenta para la racha a partir de un minuto

export function dayKey(date = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

const shift = (date, days) => { const d = new Date(date); d.setDate(d.getDate() + days); return d; };

// Días seguidos practicando. Si hoy aún no has tocado, la racha de ayer sigue viva.
export function streakOf(days, today = new Date()) {
  const ok = (d) => (days[dayKey(d)] || 0) >= MIN_DAY_SECONDS;
  let cursor = ok(today) ? today : shift(today, -1);
  let n = 0;
  while (ok(cursor)) { n++; cursor = shift(cursor, -1); }
  return n;
}

// Los últimos siete días, del más antiguo a hoy.
export function weekOf(days, today = new Date()) {
  return Array.from({ length: 7 }, (_, i) => {
    const d = shift(today, i - 6);
    return { key: dayKey(d), letter: 'DLMXJVS'[d.getDay()], seconds: days[dayKey(d)] || 0, today: i === 6 };
  });
}

// Generador pseudoaleatorio con semilla: la práctica de hoy es la misma durante todo el día.
export function seeded(seedText) {
  let h = 2166136261;
  for (const ch of seedText) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
