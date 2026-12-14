#!/usr/bin/env node
// Recherche dans le glossaire métier. Lecture seule, aucune dépendance.
// Usage :
//   node scripts/glossary-lookup.mjs <terme> [<terme> ...]  -> fiches correspondantes uniquement
//   node scripts/glossary-lookup.mjs --themes              -> liste des thèmes (sans définitions)
//   node scripts/glossary-lookup.mjs --theme <nom>         -> un thème complet (maintenance)
//   node scripts/glossary-lookup.mjs --open                -> questions ouvertes à préciser
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'docs', 'glossary');
const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

function readIndex() {
  const file = join(dir, 'index.md');
  if (!existsSync(file)) { console.log('Glossaire absent : docs/glossary/index.md introuvable.'); process.exit(1); }
  const rows = [];
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const cells = line.split('|').map((c) => c.trim());
    if (cells.length < 5 || !/\.md/.test(cells[2])) continue;
    rows.push({ theme: cells[1], file: cells[2].replace(/[`\[\]]/g, '').replace(/\(.*\)/, ''), keywords: cells[3].split(',').map(norm).filter(Boolean) });
  }
  return rows;
}

function cards(themeFile) {
  const p = join(dir, 'themes', themeFile.replace(/^themes\//, ''));
  if (!existsSync(p)) return [];
  return readFileSync(p, 'utf8').split(/\n(?=## )/).filter((b) => b.startsWith('## '));
}

const args = process.argv.slice(2);
const index = readIndex();

if (!args.length) { console.log('Usage : node scripts/glossary-lookup.mjs <terme> | --themes | --theme <nom> | --open'); process.exit(0); }

if (args[0] === '--themes') {
  for (const r of index) console.log(`${r.theme} (${r.file}) : ${r.keywords.join(', ')}`);
  process.exit(0);
}

if (args[0] === '--theme') {
  const r = index.find((x) => norm(x.theme) === norm(args[1] || '') || norm(x.file).startsWith(norm(args[1] || '')));
  if (!r) { console.log('Thème inconnu. Voir --themes.'); process.exit(1); }
  console.log(readFileSync(join(dir, 'themes', r.file.replace(/^themes\//, '')), 'utf8'));
  process.exit(0);
}

if (args[0] === '--open') {
  const p = join(dir, 'a-preciser.md');
  if (!existsSync(p)) { console.log('Aucun fichier a-preciser.md.'); process.exit(0); }
  const txt = readFileSync(p, 'utf8');
  const open = txt.split(/\n## (?=R[ée]solues)/i)[0];
  console.log(open);
  process.exit(0);
}

let missing = 0;
for (const raw of args) {
  const term = norm(raw);
  const themes = index.filter((r) => r.keywords.includes(term) || r.keywords.some((k) => k.includes(term) || term.includes(k)));
  let found = 0;
  for (const r of themes) {
    for (const c of cards(r.file)) {
      const title = norm(c.split('\n')[0].replace('## ', ''));
      const codeLine = norm((c.match(/Dans le code\s*:(.*)/) || [])[1] || '');
      const synLine = norm((c.match(/Synonymes[^:]*:(.*)/) || [])[1] || '');
      const inCard = r.keywords.includes(term) && norm(c).includes(term);
      if (title === term || title.includes(term) || codeLine.includes(term) || synLine.includes(term) || inCard) {
        console.log(`${c.trim()}\n(thème : ${r.theme})\n`);
        found++;
      }
    }
  }
  if (!found) { console.log(`« ${raw} » : terme absent du glossaire. Applique la consigne « Tenir le glossaire à jour ».\n`); missing++; }
}
process.exit(0);
