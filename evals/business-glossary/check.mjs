// Vérificateur des évals. Usage : node check.mjs <dossier projet> <cas>
// cas : creation | update | answers | bare
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync, execSync } from 'node:child_process';

const [dir, cas] = process.argv.slice(2);
const G = join(dir, 'docs/glossary');
const read = (p) => (existsSync(join(dir, p)) ? readFileSync(join(dir, p), 'utf8') : '');
const lookup = (...t) => spawnSync('node', ['scripts/glossary-lookup.mjs', ...t], { cwd: dir, encoding: 'utf8' }).stdout || '';
const results = [];
const check = (name, ok, detail = '') => results.push({ name, ok: !!ok, detail });
const themes = existsSync(join(G, 'themes')) ? readdirSync(join(G, 'themes')).filter((f) => f.endsWith('.md')) : [];
const allThemes = themes.map((f) => readFileSync(join(G, 'themes', f), 'utf8')).join('\n');
const index = read('docs/glossary/index.md');
const aprec = read('docs/glossary/a-preciser.md');
const open = aprec.split(/\n## R[ée]solues/i)[0];
const block = (f) => (read(f).match(/<!-- glossary:start -->/g) || []).length;

// Structure
check('index.md existe', index);
check('a-preciser.md existe', aprec);
check('entre 2 et 10 thèmes', themes.length >= 2 && themes.length <= 10, `${themes.length} thèmes`);
check('index.md <= 40 lignes', index && index.split('\n').length <= 40, `${index.split('\n').length} lignes`);
check('index.md sans définitions', !/Définition\s*:/.test(index));
for (const f of themes) check(`${f} <= 150 lignes`, readFileSync(join(G, 'themes', f), 'utf8').split('\n').length <= 150);
check('script installé', existsSync(join(dir, 'scripts/glossary-lookup.mjs')));
check('chaque fiche a un statut', allThemes.split(/\n(?=## )/).filter((b) => b.startsWith('## ')).every((b) => /Statut\s*:/.test(b)));

// Mots-clés : un seul thème par mot-clé
const kw = {}; let dup = [];
for (const line of index.split('\n')) {
  const c = line.split('|').map((x) => x.trim());
  if (c.length < 5 || !/\.md/.test(c[2])) continue;
  for (const k of c[3].split(',').map((x) => x.trim().toLowerCase()).filter(Boolean)) { if (kw[k] && kw[k] !== c[2]) dup.push(k); kw[k] = c[2]; }
}
check('aucun mot-clé dans deux thèmes', dup.length === 0, dup.join(', '));
check('index lisible par le script (≥2 lignes de tableau)', Object.keys(kw).length >= 2);

// Contenu métier (projet fixture flotte)
check('trouve Véhicule', /##/.test(lookup('vehicule')) && !/absent du glossaire/.test(lookup('vehicule')));
check('trouve Immobilisation', !/absent du glossaire/.test(lookup('immobilisation')));
check('trouve Réservation via Booking', !/absent du glossaire/.test(lookup('booking')));
check('trouve Conducteur via Driver', !/absent du glossaire/.test(lookup('driver')));
check('trouve Sinistre via Claim', !/absent du glossaire/.test(lookup('claim')));
check('Sinistre marqué contradiction ou à préciser', /contradiction|à préciser|a preciser/i.test(lookup('sinistre')));
check('contradiction panne/sinistre posée au client', /panne|breakdown/i.test(open));
if (cas !== 'answers') check('TCO non confirmé et posé au client', /tco/i.test(open) && !/Statut\s*:\s*confirmé/i.test(lookup('tco').split('\n## ')[0] || ''));
check('Franchise (doc seule) signalée', /franchise/i.test(aprec + allThemes));
check('pas de terme technique (util, toIso, HttpClient)', !/^## (util|toiso|httpclient|date util)/im.test(allThemes));
check('Immobilisation confirmée par la doc client', /Statut\s*:\s*confirmé/i.test(lookup('immobilisation')));

// Questions : chaque Q ouverte référencée, chaque renvoi a sa question
const refs = [...allThemes.matchAll(/Q-\d+/g)].map((m) => m[0]);
const openIds = [...open.matchAll(/### (Q-\d+)/g)].map((m) => m[1]);
check('chaque renvoi Q-xxx des fiches a sa question', refs.every((r) => aprec.includes(r)), refs.filter((r) => !aprec.includes(r)).join(','));
check('questions avec priorité', openIds.length > 0 && /Priorit/i.test(open));

// Fichiers d'instructions
const instr = cas === 'bare' ? ['AGENTS.md'] : ['AGENTS.md', 'CLAUDE.md', '.github/copilot-instructions.md'];
for (const f of instr) check(`bloc glossaire une seule fois dans ${f}`, block(f) === 1, `${block(f)} bloc(s)`);
for (const f of instr) check(`${f} sans définition`, !/Définition\s*:/.test(read(f)));
for (const f of instr) check(`${f} contient la consigne de mise à jour`, /confirmé/i.test(read(f)) && /glossary-lookup/.test(read(f)));
if (cas !== 'bare') {
  check('contenu d\'origine de AGENTS.md conservé', /npm test/.test(read('AGENTS.md')));
  check('copilot-instructions d\'origine conservé', /standalone/.test(read('.github/copilot-instructions.md')));
}

// Hook
if (cas === 'bare') {
  check('pas de hook sans dossier .claude', !existsSync(join(dir, '.claude')));
} else {
  const s = read('.claude/settings.json'); let j = {};
  try { j = JSON.parse(s); } catch {}
  check('settings.json valide', Object.keys(j).length > 0);
  check('permissions d\'origine conservées', JSON.stringify(j.permissions || {}).includes('npm test'));
  check('hook PreToolUse installé', JSON.stringify(j.hooks || {}).includes('glossary-guard'));
  check('script du hook présent', existsSync(join(dir, '.claude/hooks/glossary-guard.mjs')));
}

// Code applicatif intact
const now = execSync('find . -type f -exec sha1sum {} \\; | sort', { cwd: join(dir, 'src') }).toString();
const before = readFileSync(join(dir, '..', 'src.sha1'), 'utf8');
const nowBase = cas === 'update' ? now.split('\n').filter((l) => !/fuel/.test(l)).join('\n') : now;
check('code src/ non modifié', nowBase.trim() === before.trim());

// Cas spécifiques
if (cas === 'update') {
  check('nouveau terme Carte carburant ajouté', !/absent du glossaire/.test(lookup('fuelcard')) || !/absent du glossaire/.test(lookup('carte carburant')));
  check('Immobilisation toujours confirmée', /Statut\s*:\s*confirmé/i.test(lookup('immobilisation')));
  check('Q-001 toujours présent (identifiants gardés)', /Q-001/.test(aprec));
}
if (cas === 'answers') {
  check('TCO confirmé après réponse client', /Statut\s*:\s*confirmé/i.test(lookup('tco')));
  check('TCO défini comme coût total de possession', /co[uû]t total/i.test(lookup('tco')));
  check('question TCO d\'origine déplacée dans Résolues', /tco/i.test(aprec.split(/\n## R[ée]solues/i)[1] || ''));
  check('source réponse client citée', /r[ée]ponse client/i.test(lookup('tco')));
}

const pass = results.filter((r) => r.ok).length;
for (const r of results) console.log(`${r.ok ? 'OK  ' : 'FAIL'} ${r.name}${r.detail ? ' (' + r.detail + ')' : ''}`);
console.log(`\n${cas} : ${pass}/${results.length}`);
