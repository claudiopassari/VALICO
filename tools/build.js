#!/usr/bin/env node
/*
 * Costruisce il file unico di Valico dai moduli in src/.
 *   node tools/build.js           scrive dist/valico.html e docs/index.html
 *   node tools/build.js --check   verifica che i due file siano aggiornati (usato dalla CI)
 *
 * Nessuna trasformazione: i moduli vengono concatenati in ordine alfabetico
 * (prefisso numerico) e inseriti al posto dei segnaposto del modello.
 * Tutti i moduli JS condividono la stessa funzione esterna definita in src/template.html.
 */
'use strict';
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const src = path.join(root, 'src');

function concat(dir, ext) {
  const d = path.join(src, dir);
  return fs.readdirSync(d).filter(f => f.endsWith(ext)).sort().map(f => {
    const t = fs.readFileSync(path.join(d, f), 'utf8');
    if (!t.endsWith('\n')) throw new Error(`${dir}/${f}: il file deve terminare con un a capo`);
    return t;
  }).join('');
}

function build() {
  const tpl = fs.readFileSync(path.join(src, 'template.html'), 'utf8');
  const parts = { '/*@css*/\n': concat('css', '.css'), '/*@js*/\n': concat('js', '.js') };
  let out = tpl;
  for (const [mark, body] of Object.entries(parts)) {
    if (out.split(mark).length !== 2) throw new Error(`segnaposto ${mark.trim()} assente o ripetuto in template.html`);
    out = out.replace(mark, () => body);
  }
  return out;
}

const targets = ['dist/valico.html', 'docs/index.html'].map(p => path.join(root, p));
const html = build();

if (process.argv.includes('--check')) {
  const stale = targets.filter(t => !fs.existsSync(t) || fs.readFileSync(t, 'utf8') !== html);
  if (stale.length) {
    console.error('File non aggiornati: ' + stale.map(t => path.relative(root, t)).join(', ') + '. Esegui: node tools/build.js');
    process.exit(1);
  }
  console.log('Build aggiornata.');
} else {
  for (const t of targets) { fs.mkdirSync(path.dirname(t), { recursive: true }); fs.writeFileSync(t, html); }
  console.log('Scritti: ' + targets.map(t => path.relative(root, t)).join(', ') + ` (${html.length} caratteri)`);
}
