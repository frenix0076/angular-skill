// Tests unitaires du script de recherche et du hook. Lancer : node --test unit.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, copyFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const SKILL = process.env.SKILL_DIR || new URL('../../skills/business-glossary', import.meta.url).pathname;

function project() {
  const p = mkdtempSync(join(tmpdir(), 'bg-'));
  mkdirSync(join(p, 'docs/glossary/themes'), { recursive: true });
  mkdirSync(join(p, 'scripts'));
  copyFileSync(join(SKILL, 'assets/glossary-lookup.mjs'), join(p, 'scripts/glossary-lookup.mjs'));
  writeFileSync(join(p, 'docs/glossary/index.md'), `# Glossaire
| Thème | Fichier | Mots-clés |
|---|---|---|
| Flotte | flotte.md | véhicule, Vehicle, immobilisation, IMMOBILIZED |
| Sinistres | sinistres.md | sinistre, Claim, franchise |
`);
  writeFileSync(join(p, 'docs/glossary/themes/flotte.md'), `# Flotte

## Véhicule
- Définition : bien de la flotte
- Statut : confirmé
- Dans le code : Vehicle

## Immobilisation
- Définition : véhicule indisponible
- Statut : confirmé
- Dans le code : VehicleStatus.IMMOBILIZED, immobilize()
`);
  writeFileSync(join(p, 'docs/glossary/themes/sinistres.md'), `# Sinistres

## Sinistre
- Définition : accident ou vol
- Statut : contradiction (Q-001)
- Dans le code : Claim, ClaimType
- Synonymes / faux amis : panne (BREAKDOWN) n'en est pas un selon le client
`);
  writeFileSync(join(p, 'docs/glossary/a-preciser.md'), `# Termes à préciser
## Ouvertes
### Q-001 · Sinistre
## Résolues
### Q-000 · Ancien
`);
  return p;
}
const run = (p, ...a) => spawnSync('node', ['scripts/glossary-lookup.mjs', ...a], { cwd: p, encoding: 'utf8' }).stdout;
const guard = (input) => spawnSync('node', [join(SKILL, 'assets/glossary-guard.mjs')], { input: JSON.stringify(input), encoding: 'utf8' });

test('trouve une fiche par son titre, sans les autres fiches du thème', () => {
  const out = run(project(), 'immobilisation');
  assert.match(out, /## Immobilisation/);
  assert.doesNotMatch(out, /## Véhicule/);
});
test('ignore majuscules et accents', () => {
  const out = run(project(), 'VEHICULE');
  assert.match(out, /## Véhicule/);
});
test('trouve par le nom dans le code', () => {
  assert.match(run(project(), 'Claim'), /## Sinistre/);
});
test('plusieurs termes en une commande', () => {
  const out = run(project(), 'véhicule', 'sinistre');
  assert.match(out, /## Véhicule/); assert.match(out, /## Sinistre/);
});
test('terme absent : message explicite', () => {
  assert.match(run(project(), 'tco'), /absent du glossaire/);
});
test('mot-clé sans fiche (franchise) : signalé absent', () => {
  assert.match(run(project(), 'franchise'), /absent du glossaire/);
});
test('--themes liste sans définitions', () => {
  const out = run(project(), '--themes');
  assert.match(out, /Flotte/); assert.match(out, /Sinistres/);
  assert.doesNotMatch(out, /Définition/);
});
test('--theme affiche un thème entier', () => {
  assert.match(run(project(), '--theme', 'flotte'), /## Véhicule[\s\S]*## Immobilisation/);
});
test('--open affiche les questions ouvertes et pas les résolues', () => {
  const out = run(project(), '--open');
  assert.match(out, /Q-001/); assert.doesNotMatch(out, /Q-000/);
});
test('glossaire absent : sortie en erreur claire', () => {
  const p = mkdtempSync(join(tmpdir(), 'bg-'));
  mkdirSync(join(p, 'scripts'));
  copyFileSync(join(SKILL, 'assets/glossary-lookup.mjs'), join(p, 'scripts/glossary-lookup.mjs'));
  const r = spawnSync('node', ['scripts/glossary-lookup.mjs', 'x'], { cwd: p, encoding: 'utf8' });
  assert.equal(r.status, 1); assert.match(r.stdout, /introuvable/);
});
test('hook : bloque Read sur un thème (code 2)', () => {
  const r = guard({ tool_name: 'Read', tool_input: { file_path: '/p/docs/glossary/themes/flotte.md' } });
  assert.equal(r.status, 2); assert.match(r.stderr, /glossary-lookup/);
});
test('hook : bloque Glob sur tout le glossaire', () => {
  assert.equal(guard({ tool_name: 'Glob', tool_input: { pattern: 'docs/glossary/**' } }).status, 2);
});
test('hook : bloque les chemins Windows', () => {
  assert.equal(guard({ tool_name: 'Read', tool_input: { file_path: 'C:\\p\\docs\\glossary\\themes\\a.md' } }).status, 2);
});
test('hook : laisse lire index.md et le reste du code', () => {
  assert.equal(guard({ tool_name: 'Read', tool_input: { file_path: '/p/docs/glossary/index.md' } }).status, 0);
  assert.equal(guard({ tool_name: 'Read', tool_input: { file_path: '/p/src/app/x.ts' } }).status, 0);
});
test('hook : entrée invalide ne bloque pas', () => {
  const r = spawnSync('node', [join(SKILL, 'assets/glossary-guard.mjs')], { input: 'pas du json', encoding: 'utf8' });
  assert.equal(r.status, 0);
});
test('hook : bloque Grep sur le dossier glossaire entier', () => {
  assert.equal(guard({ tool_name: 'Grep', tool_input: { pattern: 'avoir', path: 'docs/glossary' } }).status, 2);
  assert.equal(guard({ tool_name: 'Grep', tool_input: { pattern: 'avoir', path: 'docs/glossary/' } }).status, 2);
});
test('expression en plusieurs mots présente comme mot-clé', () => {
  const p = project();
  const idx = join(p, 'docs/glossary/index.md');
  writeFileSync(idx, readFileSync(idx, 'utf8').replace('IMMOBILIZED', 'IMMOBILIZED, véhicule indisponible'));
  const out = run(p, 'véhicule indisponible');
  assert.match(out, /## Immobilisation/);
});
