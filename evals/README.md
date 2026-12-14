# Évals des skills

Une éval vérifie qu'un skill fait bien ce qu'on attend de lui. On confie une demande à un agent qui ne connaît que le skill et le projet, puis on contrôle le résultat avec des attentes précises, si possible par un script plutôt qu'à l'œil.

## Organisation

Un dossier par skill, avec au minimum un `evals.json` :
- `prompt` : la demande donnée à l'agent ;
- `expectations` ou `expected` : ce qui doit être vrai à la fin ;
- `fixture` : le projet de test sur lequel tourne l'éval.

## Projets de test

| Projet | Comment l'obtenir | Utilisé par |
|---|---|---|
| Projet Angular 21 « gestion de flotte » (Vitest), 7 branches de scénarios | `bash evals/angular-test-quality/setup-fixture.sh <dossier>` (environ 1 minute, demande npm) | angular-test-quality, angular-plan, angular-implement, angular-code-review, fix-pr-feedback |
| Petit projet « flotte » sans dépendance, avec doc client et pièges | dossier `evals/business-glossary/fixture/` | business-glossary |
| Dépôt avec un rebase en conflit | `bash evals/skill-rebase/setup-conflict.sh <dossier>` | skill-rebase |

La variante Jasmine/Karma du projet Angular se fait en remplaçant le builder de test par `@angular/build:karma` et en installant `karma`, `karma-jasmine`, `karma-chrome-launcher` et `jasmine-core`. Il faut un Chrome disponible.

## Lancer une éval

1. Recrée le projet de test dans un dossier temporaire.
2. Place-toi sur la branche indiquée par l'éval.
3. Ouvre une session d'agent neuve avec le skill installé, sans autre contexte, et donne-lui le `prompt`.
4. Vérifie les attentes :
   - `business-glossary` : `node evals/business-glossary/check.mjs <projet> <cas>` ;
   - `angular-test-quality` : `bash evals/angular-test-quality/grade.sh <projet> <s1 à s7>`. Ce vérificateur applique **ses propres mutations** au code pour contrôler que les tests écrits détectent vraiment les erreurs ;
   - les autres skills : contrôle des `expectations` une par une.

## Résultats connus

| Skill | Date | Résultat |
|---|---|---|
| business-glossary | 14/12/2026 | 4 scénarios réussis (création 41/41, projet nu 30/30, mise à jour 44/44, réponses client 44/44) ; 17/17 tests unitaires |
| angular-test-quality | 14/12/2026 | 7 scénarios réussis (diff Vitest 10/10, diff Jasmine 10/10, règle violée 4/4, bug 4/4, test existant en échec 3/3, application entière 6/6, dossier sans règle 9/9) |
| angular-plan, angular-implement, angular-code-review, fix-pr-feedback, skill-rebase | à venir | évals rédigées, pas encore exécutées ; skills validés en usage réel |

Limites : une seule exécution par scénario (pas de mesure de variance) ; Jest et Playwright non testés en conditions réelles.
