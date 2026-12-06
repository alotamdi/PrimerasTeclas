// Copia a dist/ solo lo que necesita la app publicada: node empaquetar.mjs
import { cp, rm, mkdir } from 'node:fs/promises';

const files = ['index.html', 'styles.css', 'manifest.webmanifest', 'sw.js', 'icon.svg', 'icon-192.png', 'icon-512.png', 'js'];
await rm('dist', { recursive: true, force: true });
await mkdir('dist');
for (const f of files) await cp(f, `dist/${f}`, { recursive: true });
console.log(`dist/ lista con ${files.length} entradas`);
