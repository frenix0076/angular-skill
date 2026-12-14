# Vitest (Angular)

Vérifié le 14/12/2026 sur la doc Angular 21. Vitest est le runner par défaut des nouveaux projets Angular 21, avec jsdom ; les nouveaux projets sont aussi sans Zone.js par défaut.

## Reconnaître

- `angular.json`, cible `test` : `"builder": "@angular/build:unit-test"` (option `runner` absente ou `"vitest"`).
- Ou config Vitest autonome (`vitest.config.ts`, souvent avec `@analogjs/vite-plugin-angular`) et script `vitest` dans package.json.
- `vitest` dans les devDependencies.

## Lancer

- Toute la suite : `npx ng test --watch=false` (builder Angular) ou `npx vitest run` (config autonome).
- Un seul fichier : `npx ng test --watch=false --include=src/app/x/x.spec.ts` ou `npx vitest run src/app/x/x.spec.ts`.
- Utilise le script `test` de package.json s'il existe et qu'il fait la même chose.

## Équivalences

| Besoin | Vitest |
|---|---|
| Faux de fonction | `vi.fn()`, `vi.fn().mockReturnValue(x)`, `.mockResolvedValue(x)` |
| Espion sur une méthode | `vi.spyOn(obj, 'methode').mockReturnValue(x)` |
| Vérifier un appel | `expect(fn).toHaveBeenCalledWith(a, b)` |
| Faux temps | `vi.useFakeTimers()` puis `vi.advanceTimersByTime(ms)` ou `await vi.advanceTimersByTimeAsync(ms)` |
| Date figée | `vi.setSystemTime(new Date('2026-01-15T10:00:00Z'))` (avec faux temps) |
| Nettoyage | `afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); })` |
| Import | `vi` s'importe de `'vitest'` sauf si le projet active `globals` ; suivre les specs existantes |

## Exemples courts

Service :
```ts
it('refuse une réservation de plus de 30 jours', () => {
  const service = TestBed.inject(BookingService);

  const result = service.validate({ start: '2026-01-01', end: '2026-02-01' });

  expect(result.valid).toBe(false);
});
```

HTTP :
```ts
beforeEach(() => TestBed.configureTestingModule({
  providers: [provideHttpClient(), provideHttpClientTesting()],
}));

it('envoie la demande d’immobilisation au bon endpoint', () => {
  const service = TestBed.inject(VehicleService);
  const http = TestBed.inject(HttpTestingController);

  service.immobilize('v1').subscribe();

  const req = http.expectOne('/api/vehicles/v1/immobilization');
  expect(req.request.method).toBe('POST');
  req.flush({});
  http.verify();
});
```

Composant (sans Zone.js) :
```ts
it('affiche le message vide quand il n’y a aucun véhicule', async () => {
  const fixture = TestBed.createComponent(VehicleListComponent);
  fixture.componentRef.setInput('vehicles', []);

  await fixture.whenStable();

  const el = fixture.nativeElement.querySelector('[data-testid="vehicle-list-empty"]');
  expect(el?.textContent).toContain('Aucun véhicule');
});
```

## Pièges

- **`fakeAsync`, `tick`, `flush`, `waitForAsync` ne fonctionnent pas sous Vitest** (ils exigent Zone.js). Utiliser les faux timers de Vitest et `await fixture.whenStable()`.
- Faux timers et RxJS (`debounceTime`, `delay`) : activer `vi.useFakeTimers()` **avant** de créer le composant ou le service, puis avancer le temps.
- Oublier `vi.useRealTimers()` ou `vi.restoreAllMocks()` en `afterEach` fait fuir les faux d'un test à l'autre.
- Inputs de composant en signal (`input()`) : utiliser `fixture.componentRef.setInput()`, pas l'affectation directe.
- jsdom n'a pas de mise en page : pas de tailles ni de positions réelles, pas de `canvas` réel. Tester ce qui est rendu, pas l'affichage graphique.
- Ne pas mélanger la syntaxe Jasmine (`jasmine.createSpy`, `spyOn` global, `and.returnValue`).
