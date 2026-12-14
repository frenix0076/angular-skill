---
name: angular-test-quality
description: Écrit les tests unitaires manquants d'un projet Angular sur un périmètre donné (diff de la branche, étape d'un plan, dossier ou fichier, application entière), avec des règles de qualité et une preuve par mutation. Fonctionne avec Vitest, Jasmine/Karma, Jest. Pour 'fixe les tests', 'tests manquants', 'teste le diff', 'teste l'étape 3', '/angular-test-quality'.
---

# Tests de qualité sur un périmètre Angular

But : que chaque comportement du périmètre soit protégé par un test qui échoue si ce comportement change. Ce skill est autonome : il n'appelle aucun autre skill.

## Ce que le skill ne fait jamais

- Il ne modifie jamais un test existant, ne l'audite pas, ne juge pas sa qualité. Un test existant compte comme une couverture.
- Il ne modifie jamais le code applicatif, sauf pour ajouter des attributs `data-testid` dans les templates (étape 6).
- Il n'installe aucun framework ni aucune dépendance.
- Il ne plie jamais un test pour qu'il passe sur un code qui viole une règle de gestion.

## Étape 1 : déterminer le périmètre

| Périmètre | Ce qu'il couvre | Comment le trouver |
|---|---|---|
| diff (par défaut) | fichiers modifiés par la branche | `git merge-base HEAD <branche de départ>` puis `git diff --name-only <base>` ; branche de départ : `main`, sinon `master`, sinon `develop`, sinon demande |
| étape | fichiers et règles d'une étape d'un plan | le plan fourni par l'utilisateur (fichier ou texte) ; sans plan, demande-le |
| dossier / fichier | un chemin donné | le chemin cité |
| application | tout `src/` | — |

Si la demande ne permet pas de choisir, demande en une ligne. Annonce le périmètre retenu.

Exclus de tout périmètre : fichiers `*.spec.ts` et autres tests, configuration (`*.config.*`, `environment*.ts`), code généré, `main.ts`, fichiers sans logique (barrels `index.ts`, simples constantes, interfaces et types seuls).

## Étape 2 : détecter le framework de test

Lis, dans cet ordre :
1. `angular.json`, cible `test` : `@angular/build:unit-test` (Vitest par défaut, vérifier l'option `runner`), `@angular/build:karma` ou `@angular-devkit/build-angular:karma` (Jasmine/Karma), `@angular-builders/jest` (Jest).
2. `package.json` : `vitest`, `jasmine-core`, `karma`, `jest`, `jest-preset-angular`.
3. Fichiers de config : `vitest*.config.*`, `karma.conf.*`, `jest.config.*`, `setup-jest.ts`.
4. Zone.js ou non : `zone.js` dans `polyfills` (angular.json) ou importé, `provideZonelessChangeDetection` / absence de zone.js.

Puis lis **uniquement** la référence correspondante :
- Vitest : [references/vitest.md](references/vitest.md)
- Jasmine/Karma : [references/jasmine-karma.md](references/jasmine-karma.md)
- Jest : [references/jest.md](references/jest.md)

Lis toujours [references/quality-rules.md](references/quality-rules.md) et [references/angular-versions.md](references/angular-versions.md) (version d'Angular lue dans `package.json`). Les exemples des références sont écrits pour Angular 21 : adapte-les à la version du projet avec ce tableau.

Aucun framework détecté, ou un framework inconnu : arrête-toi et dis-le. N'en installe pas.

Lis ensuite deux ou trois tests existants proches du périmètre pour reprendre les conventions du projet (emplacement, nommage, utilitaires de test maison, façon de fournir les dépendances). Les conventions du projet priment sur les exemples des références.

## Étape 3 : état de départ de la suite de tests

Lance la suite de tests existante une fois (commande dans la référence du framework).
- Des tests existants échouent déjà : liste-les (fichier, nom du test, erreur en une ligne), en précisant s'ils sont dans le périmètre ou hors périmètre, puis **demande à l'utilisateur s'il faut les corriger ou continuer sans y toucher**. Attends sa réponse. Ne les corrige pas toi-même sans son accord.
- La suite ne compile pas : arrête-toi et signale l'erreur.

## Étape 4 : trouver les sources de règles

Une règle dit ce que le code doit faire. Sources acceptées, et seulement celles-ci :
1. le plan (pour le périmètre « étape », les règles de l'étape) ;
2. l'US ou le ticket fourni ;
3. la doc client ou les specs fournies ;
4. la description d'un bug corrigé (ticket, message de commit qui le décrit, demande de l'utilisateur).

Pour les périmètres diff et étape, si aucune source n'a été fournie, demande une seule fois si un plan, une US ou une description de bug existe. Sans source, continue : tout sera testé en comportement actuel.

## Étape 5 : inventaire de ce qui n'est pas couvert

Pour chaque fichier du périmètre, liste les **comportements** : chaque méthode publique, chaque branche de condition, chaque sortie du template (texte, élément affiché ou masqué, événement émis), chaque appel HTTP, chaque cas d'erreur géré.

Pour chaque comportement, regarde si un test existant le vérifie déjà (lis les specs existantes, sans les juger). Classe-le :
- **couvert** : rien à faire ;
- **non couvert, avec règle** : le test prouvera la règle ;
- **non couvert, sans règle** : le test figera le comportement actuel.

Pour un bug corrigé, le comportement correspondant est toujours à tester, même si un test existe ailleurs.

## Étape 6 : un passage ou un plan par lots

Un élément = un fichier source du périmètre ayant au moins un comportement non couvert.

- **15 éléments ou moins** : traite tout en un seul passage.
- **Plus de 15** : écris `docs/tests/plan.md` : lots d'environ 10 éléments, du plus risqué au moins risqué (logique métier et calculs, puis appels HTTP, guards et resolvers, puis composants avec logique, puis composants d'affichage). Chaque lot a un statut : à faire, en cours, fait. Réalise **le premier lot seulement**, puis arrête-toi avec le compte rendu. À la relance, reprends au premier lot « à faire ». Si `docs/tests/plan.md` existe déjà pour le même périmètre, reprends-le au lieu d'en créer un nouveau.

## Étape 7 : écrire les tests

Pour chaque comportement non couvert du lot :

1. Écris le test en suivant `quality-rules.md` et la référence du framework.
2. **`data-testid`** : si le test d'un composant a besoin de cibler un élément sans `data-testid`, ajoute l'attribut dans le template, au format `data-testid="<composant>-<rôle>"` (`booking-form-submit`, `vehicle-list-row`). Réutilise un `data-testid` existant s'il y en a un. N'ajoute que l'attribut, rien d'autre. Note chaque ajout.
3. **Avec règle** : le test vérifie ce que dit la règle, avec la valeur attendue tirée de la règle. S'il échoue parce que le code ne respecte pas la règle : ne modifie ni le test ni le code, laisse ce test en place (il documente la violation), puis **termine les autres comportements du lot** qui ne dépendent pas de cette règle, preuves comprises. Arrête-toi ensuite et signale la règle, le test, la valeur attendue et ce que fait le code. La suite finale contient alors ce seul échec attendu.
4. **Sans règle** : le test fige le comportement actuel. Si ce comportement paraît anormal (valeur incohérente, cas oublié, erreur avalée), le test le fige quand même avec le commentaire `// Comportement actuel figé, voir BUG-xxx` et tu ajoutes une entrée dans `docs/tests/bugs-suspects.md` :

```
## BUG-003 · <titre court>
- Fichier : <chemin> (<méthode ou élément>)
- Ce que fait le code : ...
- Pourquoi ça semble anormal : ...
- Question pour le PO : ...
- Test qui fige ce comportement : <fichier> « <nom du test> »
- Ajouté le : <date>
```

Les identifiants BUG ne sont jamais réutilisés. Une entrée n'est jamais effacée ; quand le PO répond, ajoute la réponse sous l'entrée.

## Étape 8 : prouver chaque nouveau test

Seulement sur les tests écrits par ce skill.

1. **Stabilité** : lance chaque nouveau fichier de test 3 fois. Résultat différent entre deux exécutions : trouve la cause (date, timer, ordre, état partagé), corrige le test, recommence.
2. **Mutation** : pour chaque comportement testé, modifie temporairement **une** ligne du code source qui le produit (inverse une condition, `>` en `>=`, change une constante, supprime un appel, renvoie une valeur différente). La mutation doit compiler : une mutation qui provoque une erreur de compilation ne prouve rien, choisis-en une autre. Avant de muter, sauvegarde le fichier dans un fichier temporaire **unique** (`mktemp`), jamais sous un nom fixe partagé comme `/tmp/orig.ts`. Lance les tests concernés : au moins un doit échouer. Puis **remets exactement la ligne d'origine** et vérifie avec `git diff` que le fichier source est revenu à l'identique (hors `data-testid` ajoutés). Si aucun test n'échoue, le test est creux : réécris-le et recommence la mutation. Vise 3 à 5 mutations par fichier source, sur les lignes les plus importantes.
3. **Bug corrigé** : le test de régression doit échouer sur le code d'avant le correctif. Récupère l'ancienne version du fichier corrigé (`git show <commit avant correctif>:<chemin>`), place-la temporairement, lance le test : il doit échouer. Remets la version actuelle et vérifie avec `git diff`. Si le test passe sur l'ancien code, il ne protège pas du bug : réécris-le.
4. Lance une dernière fois toute la suite : tout doit passer, sauf les échecs déjà présents à l'étape 3.

Ne termine jamais avec une mutation non annulée dans le code. En cas de doute, `git diff` sur les fichiers source fait foi.

## Étape 9 : parcours de bout en bout (optionnel)

Seulement pour les périmètres application et dossier, et seulement si Playwright est déjà installé dans le projet (`@playwright/test` dans package.json). Propose deux ou trois parcours critiques, écris-les si l'utilisateur accepte (Playwright MCP s'il est disponible pour explorer l'application). Lis [references/playwright.md](references/playwright.md) avant. Playwright absent : signale-le dans le compte rendu, sans l'installer.

## Compte rendu final

- Périmètre, framework détecté (avec Zone.js ou non), sources de règles utilisées.
- Table de traçabilité :

```
| Règle / bug / comportement | Test | Preuve |
|---|---|---|
| RG2 : durée max 30 jours | booking.service.spec.ts « refuse une réservation de 31 jours » | mutation détectée (3/3) |
| BUG #142 : total négatif | cart.service.spec.ts « ... » | échoue sur l'ancien code |
| comportement actuel : tri par date | ... | mutation détectée (2/2) |
```

- Comportements déjà couverts par des tests existants (nombre).
- `data-testid` ajoutés (fichier et valeur).
- Bugs suspects ajoutés (identifiants).
- Règle violée par le code, s'il y en a une : la règle, le test, l'attendu, le constaté.
- Tests existants en échec et décision de l'utilisateur.
- Lots restants s'il y a un plan.
