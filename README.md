# Angular Agent Skills

Sept skills pour faire travailler un agent IA (GitHub Copilot, Claude Code, Cursor, Codex) sur un projet Angular de façon encadrée : du plan à la revue de code, avec des tests qui prouvent vraiment quelque chose.

Chaque skill est un dossier avec un `SKILL.md` au format ouvert [Agent Skills](https://agentskills.io). L'agent ne charge un skill que lorsqu'il en a besoin.

## Installation

Une commande, lancée à la racine de ton projet Angular :

```bash
npx github:<ton-compte>/angular-agent-skills
```

Par défaut, les skills sont copiés dans `.github/skills/`, le dossier lu par GitHub Copilot. Pour un autre agent ou une sélection :

| Je veux | Commande |
|---|---|
| Voir la liste des skills | `npx github:<ton-compte>/angular-agent-skills --list` |
| Claude Code (`.claude/skills/`) | `npx github:<ton-compte>/angular-agent-skills --agent claude` |
| Tous les agents d'un coup | `npx github:<ton-compte>/angular-agent-skills --agent all` |
| Seulement certains skills | `npx github:<ton-compte>/angular-agent-skills --skill angular-plan,angular-implement` |
| Dans tous mes projets (dossier global) | `npx github:<ton-compte>/angular-agent-skills --global` |
| Mettre à jour un skill déjà installé | ajoute `--force` |

Sans `--force`, un skill déjà présent n'est jamais écrasé : tes adaptations locales sont protégées.

Le dépôt est aussi compatible avec l'outil communautaire [`skills`](https://github.com/vercel-labs/skills), celui qu'utilise Matt Pocock :

```bash
npx skills add <ton-compte>/angular-agent-skills
```

Attention : avec cet outil, certaines versions installent les skills dans `.agents/skills/` même quand on choisit GitHub Copilot. Si Copilot ne les voit pas, utilise la première commande.

## Les skills

### Le cycle d'une user story

| Skill | Rôle | Lancement |
|---|---|---|
| `angular-plan` | Transforme une US, un ticket ou un bug en plan d'implémentation étape par étape, chaque étape avec un critère vérifiable. Lecture seule. | `/angular-plan` + l'US |
| `angular-implement` | Implémente un plan approuvé en suivant les bonnes pratiques de la version d'Angular du projet, avec un test par règle de gestion et un test de régression pour un bug. | « implémente le plan » |
| `angular-test-quality` | Écrit les tests manquants sur un périmètre (diff, étape d'un plan, dossier, application), avec des règles de qualité et une preuve par mutation. | « fixe les tests du diff » |
| `angular-code-review` | Revue d'une PR ou d'un diff sur deux axes, la spec et les standards. Rend des commentaires prêts à coller, ancrés sur les lignes modifiées. | `/angular-code-review` + n° de PR |
| `fix-pr-feedback` | Trie les retours de revue d'une PR, fait corriger les valides par `angular-implement` et rédige une réponse pour les autres. | « traite les commentaires de la PR » |
| `skill-rebase` | Résout les conflits de merge ou de rebase sans perdre la logique d'aucun des deux côtés. | « résous le conflit » |

Enchaînement conseillé : `angular-plan` → `angular-implement` → `angular-test-quality` → `angular-code-review` → `fix-pr-feedback`. Chaque skill reste utilisable seul.

### À l'arrivée sur un projet

| Skill | Rôle |
|---|---|
| `business-glossary` | Construit le glossaire métier à partir du code et de la doc client, classé par thèmes, chargé à la demande par un script de recherche. Liste les termes à faire préciser par le client et déclare le glossaire dans `AGENTS.md`, `CLAUDE.md` et `copilot-instructions.md`. |

## Ce que les skills ne font jamais

- Aucun commit, aucun push, aucune réponse publiée sur une PR : c'est toujours toi qui valides.
- Aucune installation de dépendance sans ton accord.
- `angular-test-quality` ne modifie jamais un test existant, et ne touche le code applicatif que pour ajouter des `data-testid`.
- Un test n'est jamais plié pour passer sur un code qui viole une règle de gestion : le problème t'est remonté.

## Tests et évals

Le dossier [`evals/`](evals/) contient, pour chaque skill, les cas de test et les résultats attendus. Le détail est dans [evals/README.md](evals/README.md).

| Skill | Évals | Statut |
|---|---|---|
| `business-glossary` | 4 scénarios + 17 tests unitaires du script et du hook | exécutées, toutes réussies |
| `angular-test-quality` | 7 scénarios sur un vrai projet Angular 21 (Vitest, et Jasmine/Karma) | exécutées, toutes réussies |
| `angular-plan`, `angular-implement`, `angular-code-review`, `skill-rebase` | 2 à 3 scénarios chacun | rédigées, à exécuter ; skills validés en usage réel |
| `fix-pr-feedback` | 2 scénarios | rédigées ; demande une vraie PR de test sur GitHub |

Lancer la vérification rapide (structure des skills et tests unitaires) :

```bash
npm test
```

La même vérification tourne à chaque push grâce à l'intégration continue (`.github/workflows/ci.yml`), avec en plus un test d'installation dans un projet vide.

## Structure du dépôt

```
skills/            les skills, un dossier chacun (c'est ce qui est installé)
evals/             cas de test, projets de test et vérificateurs, par skill
bin/install.mjs    l'installateur en une commande, sans dépendance
scripts/           validation de la structure des skills
```

## Contribuer

Chaque évolution d'un skill passe par une nouvelle version, testée avec les évals de son dossier avant d'être publiée. Pour proposer une amélioration : modifie le skill, relance `npm test` et les évals concernées, puis ouvre une PR qui explique le problème constaté et le résultat des évals.

## Crédits

`angular-implement` s'inspire des skills `implement-plan` et `ng-testing` de L-X-T/ng-agentic-skills (MIT, eux-mêmes issus de obra/superpowers) et du skill officiel `angular-developer` (MIT, Google). Les règles de qualité de `angular-test-quality` citent leurs sources dans `skills/angular-test-quality/references/quality-rules.md`.

## Auteur

Frédéric Madranges
