// Digitación. Solo se propone sola cuando la mano no se mueve de sitio (cinco teclas
// seguidas); en escalas y pasajes con cambios de posición hay que escribirla a mano.

export function autoFingers(notes, hand) {
  if (!notes.length) return false;
  const steps = notes.map((n) => n.step);
  const lo = Math.min(...steps);
  // Con menos de cinco teclas no se sabe dónde está el pulgar; con alteraciones cambia el dedo.
  if (Math.max(...steps) - lo !== 4 || notes.some((n) => n.acc)) return false;
  for (const n of notes) n.finger = hand === 'lh' ? 5 - (n.step - lo) : 1 + (n.step - lo);
  return true;
}

// "1 2 3 1+3+5 -": un grupo por figura con notas, en el orden en que está escrita la pista.
export function parseFingers(str) {
  return (str || '').trim().split(/\s+/).filter(Boolean).map((tok) => tok.split('+').map((f) => (/^[1-5]$/.test(f) ? Number(f) : null)));
}
