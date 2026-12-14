# Jest (Angular)

Vérifié le 14/12/2026. Jest passe par `jest-preset-angular` (version 16 et plus pour Angular 21) et souvent par le builder `@angular-builders/jest`.

## Reconnaître

- `jest`, `jest-preset-angular`, éventuellement `@angular-builders/jest` dans les devDependencies.
- `jest.config.ts` / `.js` / `.mjs`, ou une clé `jest` dans package.json, et un fichier de setup (`setup-jest.ts`).
- Mode de l'environnement dans le setup : `setupZoneTestEnv()` (avec Zone.js) ou `setupZonelessTestEnv()` (sans Zone.js).

## Lancer

- Toute la suite : `npx jest` (ou `npx ng test` avec le builder Jest ; suivre le script `test` de package.json).
- Un seul fichier : `npx jest src/app/x/x.spec.ts`.

## Équivalences

| Besoin | Jest |
|---|---|
| Faux de fonction | `jest.fn()`, `.mockReturnValue(x)`, `.mockResolvedValue(x)` |
| Espion sur une méthode | `jest.spyOn(obj, 'methode').mockReturnValue(x)` |
| Remplacer tout un module | `jest.mock('chemin/du/module')` (à éviter si un faux par injection suffit) |
| Faux temps | `jest.useFakeTimers()` puis `jest.advanceTimersByTime(ms)` |
| Date figée | `jest.setSystemTime(new Date('2026-01-15T10:00:00Z'))` |
| Nettoyage | `afterEach(() => { jest.restoreAllMocks(); jest.useRealTimers(); })` |
| Avec Zone.js | `fakeAsync` / `tick` disponibles si l'environnement est `setupZoneTestEnv` |

## Exemple court

```ts
it('masque le bouton de restitution quand la réservation est close', async () => {
  const fixture = TestBed.createComponent(BookingCardComponent);
  fixture.componentRef.setInput('booking', { id: 'b1', status: 'CLOSED' });

  await fixture.whenStable();

  expect(fixture.nativeElement.querySelector('[data-testid="booking-card-return"]')).toBeNull();
});
```

Les exemples HTTP et service sont identiques à Vitest en remplaçant `vi` par `jest`.

## Pièges

- `jest.mock` est remonté en haut du fichier : il s'applique à tout le fichier, pas au seul test. Préférer un faux fourni par `TestBed` (`{ provide: X, useValue: faux }`).
- `jest.spyOn` sans `restoreAllMocks` en `afterEach` (ou `restoreMocks: true` dans la config) fait fuir l'espion.
- `fakeAsync` ne fonctionne qu'avec `setupZoneTestEnv`. Sous `setupZonelessTestEnv`, utiliser les faux timers de Jest et `await fixture.whenStable()`.
- Les fichiers `.mjs` de `node_modules` doivent être transformés (`transformIgnorePatterns`) : si un import Angular échoue au chargement, c'est la config, pas le test. Signale-le, ne modifie pas la config.
- Ne pas mélanger avec la syntaxe Jasmine (`and.returnValue`) ou Vitest (`vi.fn`).
