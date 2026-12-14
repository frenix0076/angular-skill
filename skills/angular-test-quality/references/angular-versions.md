# API de test selon la version d'Angular

Lis la version dans `package.json` (`@angular/core`). Utilise la colonne qui correspond. En cas de doute, copie ce que font les specs existantes du projet : elles compilent déjà.

| Besoin | Avant | À partir de | Note |
|---|---|---|---|
| Récupérer un service | `TestBed.get(X)` (v8 et avant) | `TestBed.inject(X)` (v9) | |
| Test asynchrone avec Zone.js | `async(() => ...)` (v9 et avant) | `waitForAsync(() => ...)` (v10) | inutilisable sans Zone.js |
| HTTP | `imports: [HttpClientTestingModule]` | `providers: [provideHttpClient(), provideHttpClientTesting()]` (v15) | le module est déprécié depuis v18 ; `provideHttpClient()` toujours **avant** `provideHttpClientTesting()` |
| Donner un input à un composant | `component.monInput = x` | `fixture.componentRef.setInput('monInput', x)` (v14.1) | obligatoire pour les inputs signal |
| Inputs signal (`input()`) | — | v17.1 | l'affectation directe ne marche pas, utiliser `setInput` |
| Routeur | `RouterTestingModule` | `provideRouter([...])` (v14.2) et `RouterTestingHarness` (v15.2) | |
| Composant standalone | déclaré dans `declarations` | dans `imports` du TestBed (v14) ; standalone par défaut (v19) | un composant standalone dans `declarations` provoque une erreur |
| Control flow `@if`, `@for` | `*ngIf`, `*ngFor` | v17 | sans effet sur l'écriture des tests, mais à connaître pour lire les templates |
| Sans Zone.js | — | expérimental v18, stable v20.2, défaut des nouveaux projets v21 | sans Zone.js : pas de `fakeAsync`, utiliser `await fixture.whenStable()` et le faux temps du framework |
| Vitest | Karma par défaut | builder `@angular/build:unit-test` (expérimental v20, défaut v21) | |

Sources : angular.dev (guides de test v21, pages d'API `HttpClientTestingModule`, `provideHttpClientTesting`, `fakeAsync`), notes de version Angular. Vérifié le 14/12/2026 pour HTTP, `fakeAsync`, Vitest et zoneless ; les autres numéros de version viennent des notes de version et sont à revérifier si un test ne compile pas.
