#!/usr/bin/env node
// Vérifie que chaque skill est installable : SKILL.md présent, frontmatter valide,
// nom identique au dossier, description présente, liens vers references/ et assets/ existants.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'skills');
let errors = 0;
const fail = (skill, msg) => { console.error(`FAIL ${skill} : ${msg}`); errors++; };

for (const skill of readdirSync(root)) {
  const file = join(root, skill, 'SKILL.md');
  if (!existsSync(file)) { fail(skill, 'SKILL.md manquant'); continue; }
  const text = readFileSync(file, 'utf8');
  const fm = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!fm) { fail(skill, 'frontmatter absent'); continue; }
  const name = (fm[1].match(/^name:\s*"?([^"\n]+)"?\s*$/m) || [])[1];
  if (name !== skill) fail(skill, `name "${name}" différent du dossier`);
  if (!/^description:/m.test(fm[1])) fail(skill, 'description absente');
  if (text.length > 60000) fail(skill, 'SKILL.md trop long');
  for (const [, link] of text.matchAll(/\]\(((?:references|assets)\/[^)]+)\)/g)) {
    if (!existsSync(join(root, skill, link))) fail(skill, `lien cassé ${link}`);
  }
  for (const [, link] of text.matchAll(/`((?:references|assets)\/[\w.-]+)`/g)) {
    if (!existsSync(join(root, skill, link))) fail(skill, `fichier cité absent ${link}`);
  }
  if (!errors) console.log(`OK   ${skill}`);
}
process.exit(errors ? 1 : 0);
