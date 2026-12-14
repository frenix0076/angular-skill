#!/usr/bin/env node
// Installe les skills de ce pack dans le projet courant (ou dans le dossier global de l'agent).
// Aucune dépendance. Usage : npx github:<compte>/angular-agent-skills [options]
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';

const SKILLS_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'skills');

const AGENTS = {
  copilot: { project: '.github/skills', global: join(homedir(), '.copilot', 'skills') },
  claude: { project: '.claude/skills', global: join(homedir(), '.claude', 'skills') },
  cursor: { project: '.cursor/skills', global: join(homedir(), '.cursor', 'skills') },
  codex: { project: '.agents/skills', global: join(homedir(), '.codex', 'skills') },
};

const HELP = `
Installe les skills Angular dans ton projet.

Options :
  --agent <nom>     copilot (par défaut), claude, cursor, codex, ou all
  --skill <noms>    seulement certains skills, séparés par des virgules
  --global          dans le dossier global de l'agent (tous tes projets) au lieu du projet courant
  --force           remplace un skill déjà installé (sinon il est laissé tel quel)
  --list            affiche les skills disponibles et quitte
  --help            affiche cette aide

Exemples :
  npx github:<compte>/angular-agent-skills
  npx github:<compte>/angular-agent-skills --agent claude
  npx github:<compte>/angular-agent-skills --skill angular-plan,angular-implement
`;

const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? undefined : args[i + 1];
};
const flag = (name) => args.includes(`--${name}`);

if (flag('help')) { console.log(HELP); process.exit(0); }

const available = readdirSync(SKILLS_DIR).filter((d) => existsSync(join(SKILLS_DIR, d, 'SKILL.md')));

if (flag('list')) {
  for (const name of available) {
    const text = readFileSync(join(SKILLS_DIR, name, 'SKILL.md'), 'utf8');
    const desc = (text.match(/^description:\s*(?:>-\s*\n\s*)?(.*)$/m) || [])[1] || '';
    console.log(`- ${name} : ${desc.replace(/^"|"$/g, '').slice(0, 110)}`);
  }
  process.exit(0);
}

const agentArg = opt('agent') || 'copilot';
const agents = agentArg === 'all' ? Object.keys(AGENTS) : agentArg.split(',');
for (const a of agents) {
  if (!AGENTS[a]) { console.error(`Agent inconnu : ${a}. Choix : ${Object.keys(AGENTS).join(', ')}, all`); process.exit(1); }
}

const wanted = opt('skill') ? opt('skill').split(',').map((s) => s.trim()) : available;
const unknown = wanted.filter((s) => !available.includes(s));
if (unknown.length) { console.error(`Skill inconnu : ${unknown.join(', ')}. Voir --list.`); process.exit(1); }

const global = flag('global');
const force = flag('force');
let installed = 0, skipped = 0;

for (const a of agents) {
  const target = global ? AGENTS[a].global : resolve(process.cwd(), AGENTS[a].project);
  mkdirSync(target, { recursive: true });
  for (const name of wanted) {
    const dest = join(target, name);
    if (existsSync(dest) && !force) {
      console.log(`= ${name} déjà présent dans ${target} (laissé tel quel, --force pour remplacer)`);
      skipped++;
      continue;
    }
    cpSync(join(SKILLS_DIR, name), dest, { recursive: true, force: true });
    console.log(`+ ${name} -> ${dest}`);
    installed++;
  }
}

console.log(`\n${installed} skill(s) installé(s), ${skipped} laissé(s) tel(s) quel(s).`);
if (installed && !global) console.log('Pense à committer le dossier des skills pour les partager avec ton équipe.');
