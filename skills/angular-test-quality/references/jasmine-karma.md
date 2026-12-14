# Jasmine + Karma (Angular)

Vérifié le 14/12/2026. Karma reste supporté dans Angular 21 pour les projets existants, mais n'est plus le défaut. Ces projets tournent en général avec Zone.js.

## Reconnaître

- `angular.json`, cible `test` : `"builder": "@angular/build:karma"` ou `"@angular-devkit/build-angular:karma"`.
- `karma.conf.js`, `jasmine-core`, `karma` dans les devDependencies.

## Lancer

- Toute la suite : `npx ng test --watch=false --browsers=ChromeHeadless`.
- Un seul fichier : ajouter `--include=src/app/x/x.spec.ts`.
- Pas de navigateur disponible : signale-le, n'installe rien.

## Équivalences

| Besoin | Jasmine |
|---|---|
| Faux de fonction | `jasmine.createSpy('nom').and.returnValue(x)` |
| Faux objet complet | `jasmine.createSpyObj<MonService>('MonService', ['a', 'b'])` |
| Espion sur une méthode | `spyOn(obj, 'methode').and.returnValue(x)` |
| Valeur asynchrone | `.and.resolveTo(x)` / `.and.returnValue(of(x))` |
| Vérifier un appel | `expect(fn).toHaveBeenCalledWith(a, b)` |
| Faux temps (avec Zone.js) | `fakeAsync(() => { ...; tick(300); })` |
| Faux temps (sans Zone.js) | `jasmine.clock().install()`, `jasmine.clock().tick(ms)`, `jasmine.clock().uninstall()` |
| Date figée | `jasmine.clock().mockDate(new Date('2026-01-15T10:00:00Z'))` |

Les espions créés par `spyOn` sont retirés automatiquement après chaque test ; l'horloge Jasmine doit être désinstallée à la main dans `afterEach`.

## Exemples courts

Service avec dépendance remplacée :
```ts
it('calcule le TCO annuel', () => {
  const pricing = jasmine.createSpyObj<PricingService>('PricingService', ['fuelCost']);
  pricing.fuelCost.and.returnValue(1200);
  TestBed.configureTestingModule({ providers: [{ provide: PricingService, useValue: pricing }] });
  const service = TestBed.inject(TcoService);

  const tco = service.yearly({ purchase: 20000, years: 4 });

  expect(tco).toBe(6200);
});
```

Composant avec Zone.js et délai :
```ts
it('affiche l’alerte après la saisie', fakeAsync(() => {
  const fixture = TestBed.createComponent(SearchComponent);
  fixture.detectChanges();

  fixture.componentInstance.onInput('abc');
  tick(300);
  fixture.detectChanges();

  const el = fixture.nativeElement.querySelector('[data-testid="search-alert"]');
  expect(el).not.toBeNull();
}));
```

L'exemple HTTP (`provideHttpClientTesting`, `HttpTestingController`) est identique à Vitest.

## Pièges

- **Ne pas utiliser la syntaxe Vitest ou Jest** (`vi.fn`, `jest.fn`, `mockReturnValue`). En Jasmine : `and.returnValue`, `and.callFake`, `and.throwError`.
- `fakeAsync` exige Zone.js (`zone.js/testing` dans les polyfills de test). Sans Zone.js, utiliser `jasmine.clock()` et `await fixture.whenStable()`.
- Un `fakeAsync` qui laisse des timers en attente échoue (« periodic timers still in queue ») : appeler `flush()` ou `discardPeriodicTasks()` à la fin.
- `toEqual` compare le contenu, `toBe` l'identité : pour un objet ou un tableau, `toEqual`.
- Ne pas oublier `fixture.detectChanges()` après une action, avec Zone.js, avant de lire le DOM.
