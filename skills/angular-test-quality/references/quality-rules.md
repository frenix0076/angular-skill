# Règles de qualité d'un test

Ces règles s'appliquent à chaque test écrit par le skill, quel que soit le framework.

## Ce qu'il vérifie

1. **Un comportement par test.** Le nom le décrit en français, du point de vue de l'utilisateur ou de l'appelant : `refuse une réservation si le véhicule est immobilisé`, pas `test closeBooking`.
2. **Un résultat observable** : valeur retournée, texte ou élément affiché, élément masqué, événement émis, requête HTTP envoyée (URL, méthode, corps), navigation déclenchée, valeur d'un signal public. Jamais un détail interne : propriété ou méthode privée, nombre d'appels à une fonction interne, structure interne d'un objet.
3. **Au moins une vérification qui peut échouer.** Interdits : un test sans `expect`, `expect(true).toBe(true)`, un `expect` placé dans un callback qui peut ne jamais être appelé.
4. **Pas de test « il existe »** comme seule vérification d'un composant ou d'un service (`toBeTruthy()` sur l'instance créée). Il peut rester s'il existe déjà, le skill n'en écrit pas.

## Comment il est écrit

5. **Trois blocs** séparés par une ligne vide : préparer, agir, vérifier.
6. **Valeurs attendues écrites en dur** : `expect(total).toBe(120)`. Ne jamais recalculer l'attendu avec la même logique que le code testé : le test recopierait le bug.
7. **DOM ciblé par `data-testid` uniquement.** Jamais par classe CSS, balise, position (`querySelectorAll('div')[3]`) ou texte traduit susceptible de changer.
8. **Aucune dépendance au monde extérieur** : date figée (faux temps du framework), aucun vrai appel réseau (HttpTestingController ou faux service), aucune valeur aléatoire non maîtrisée, aucun `setTimeout` réel attendu.
9. **Tests indépendants** : chacun prépare ses propres données, peut tourner seul et dans n'importe quel ordre. Pas d'état partagé modifié entre tests ; les faux sont réinitialisés après chaque test.
10. **Le minimum de faux.** On remplace les dépendances qui sortent du périmètre (HTTP, stockage, autres services lourds). On ne remplace pas ce qu'on teste. Un faux renvoie des données réalistes, typées avec les vrais types du projet.

## Ce qu'il couvre

11. Pour chaque règle ou condition : **le cas normal, le cas limite et le cas d'erreur**. Cas limites typiques : borne exacte (`>` contre `>=`), liste vide, `null` ou `undefined`, chaîne vide, zéro, valeur négative, doublon.
12. **Lien avec la source.** Un test qui prouve une règle porte un commentaire juste au-dessus : `// RG : <source> - <règle en une ligne>`. Un test de bug : `// BUG : <référence> - <résumé>`. Un test sans règle : `// Comportement actuel`, et `voir BUG-xxx` s'il fige un comportement suspect.

## Sources

| Règle | Source |
|---|---|
| 1, 2 | Google, *Testing on the Toilet : Test Behaviors, Not Methods* (Erik Kuefler) et *Software Engineering at Google*, ch. 12 ; Testing Library, *Guiding Principles* (ne pas tester l'état interne ni les méthodes internes) |
| 3, 4 | principe du mutation testing (Stryker, PIT) : un test doit échouer quand le code change |
| 5 | modèle « Arrange, Act, Assert » (Given/When/Then), pratique générale |
| 6 | Google, *Testing on the Toilet : Don't Put Logic in Tests* |
| 7 | Testing Library : `data-testid` est préférable à la structure du DOM ; choix de Fred de cibler par `data-testid` pour rester indépendant du balisage |
| 8 | angular.dev, guide de test (HttpTestingController, faux temps) |
| 9 | *Software Engineering at Google*, ch. 12 (tests indépendants et non fragiles) |
| 10 | *Software Engineering at Google*, ch. 13 (préférer les vraies implémentations aux faux quand c'est possible) |
| 11 | analyse des valeurs limites, pratique générale du test |
| 12 | choix de Fred (traçabilité règle de gestion vers test) |

## Signes d'un mauvais test (à réécrire avant de le garder)

- Il passe encore quand on casse la ligne qu'il est censé protéger (mutation non détectée).
- Il échoue une fois sur trois.
- Son nom ne permet pas de savoir ce qui est cassé quand il échoue.
- Il faut lire le code source pour comprendre ce qu'il vérifie.
- Il vérifie plusieurs comportements sans lien : le découper.
