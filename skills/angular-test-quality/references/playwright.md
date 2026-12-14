# Playwright (parcours de bout en bout)

Uniquement si `@playwright/test` est déjà installé dans le projet. Ne jamais l'installer.

## Reconnaître et lancer

- `@playwright/test` dans package.json, `playwright.config.ts`, dossier `e2e/` ou `tests/`.
- Un seul fichier : `npx playwright test e2e/reservation.spec.ts`.
- La config indique l'URL de base et, souvent, la commande qui démarre l'application (`webServer`). Si l'application ne démarre pas dans l'environnement, signale-le.

## Choisir les parcours

Deux ou trois parcours au plus, ceux dont la panne coûte le plus cher : création ou validation d'une donnée métier, parcours de bout en bout le plus utilisé, action irréversible. Avec Playwright MCP disponible, explorer l'application pour repérer les écrans et les éléments avant d'écrire.

## Règles

- Cibler par `getByTestId('...')` (les mêmes `data-testid` que les tests unitaires), sinon par rôle accessible (`getByRole('button', { name: 'Valider' })`). Jamais par classe CSS ou XPath.
- Aucune attente fixe (`waitForTimeout`) : Playwright attend tout seul avec `await expect(locator).toBeVisible()`.
- Un parcours vérifie le résultat final visible par l'utilisateur, pas chaque étape intermédiaire.
- Données de test maîtrisées : interception réseau (`page.route`) ou données préparées, jamais des données de production.
- Chaque parcours est indépendant et repart d'un état connu.

## Exemple court

```ts
test('un conducteur réserve puis restitue un véhicule', async ({ page }) => {
  await page.goto('/reservations/nouvelle');

  await page.getByTestId('booking-form-vehicle').selectOption('v1');
  await page.getByTestId('booking-form-submit').click();
  await page.getByTestId('booking-card-return').click();

  await expect(page.getByTestId('booking-card-status')).toHaveText('Restituée');
});
```
