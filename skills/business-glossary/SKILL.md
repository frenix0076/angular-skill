---
name: business-glossary
description: Construit et entretient le glossaire métier d'un projet Angular (index, un fichier par thème, termes à préciser, script de recherche), à partir du code et de la doc client, et le déclare dans AGENTS.md, CLAUDE.md ou copilot-instructions. Pour 'glossaire', '/business-glossary', 'mets à jour le glossaire', 'intègre les réponses du client'.
---

# Glossaire métier d'un projet Angular

But : qu'un agent comprenne le vocabulaire métier du projet en ne chargeant que les fiches utiles, jamais tout le glossaire. Ce skill ne modifie jamais le code applicatif. Il écrit uniquement dans `docs/glossary/`, `scripts/glossary-lookup.mjs`, les fichiers d'instructions des agents (bloc balisé) et, pour Claude Code, `.claude/`.

## Choisir le mode

- `docs/glossary/` absent : **Création** (étapes 1 à 9).
- `docs/glossary/` présent et aucune réponse client fournie : **Mise à jour** (étapes 1 à 9, sans écraser l'existant, voir « Mise à jour »).
- L'utilisateur colle une réponse du client ou une nouvelle doc : **Réponses** (étape 10 puis étape 9).
- L'utilisateur demande de vérifier : **Contrôle** (étape 9 seule, sans rien réécrire).

Annonce le mode choisi en une ligne avant de commencer.

## Résultat attendu

```
docs/glossary/
  index.md        aiguillage, le seul fichier lu à chaque fois
  a-preciser.md   tous les points à clarifier, rien ne se perd
  themes/<theme>.md
scripts/glossary-lookup.mjs   recherche, lecture seule
```

## Étape 1 : réunir les sources

1. Le code du dépôt (obligatoire).
2. La doc client : regarde `docs/client/`. Si le dossier est absent et que l'utilisateur n'a rien joint, demande une seule fois où elle se trouve, puis continue sans si elle n'existe pas.

La doc client fait foi sur le **sens** d'un terme. Le code fait foi sur son **nom** dans le code. Le glossaire est rédigé en français, avec les noms du code tels qu'ils sont.

## Étape 2 : repérer les termes dans le code

Cherche les mots métier, pas les mots techniques. Sources, par ordre d'utilité :

- fichiers i18n (libellés vus par l'utilisateur, souvent le vrai mot métier) ;
- interfaces, types, enums, classes de modèle ;
- noms des services, de leurs méthodes et des endpoints appelés ;
- routes et dossiers de features ;
- validateurs, constantes, enums de statuts (ils révèlent des règles de gestion) ;
- commentaires et README.

Ignore le vocabulaire Angular et technique (component, service, store, signal, http, util, helper, dto, mapper...). Regroupe les variantes d'un même concept (français et anglais, abréviations, pluriels). Si le serveur MCP Angular est disponible, sers-t'en pour comprendre la structure du projet, pas pour deviner le sens métier.

## Étape 3 : croiser avec la doc client

Pour chaque terme, cherche sa définition dans la doc client. Relève aussi les termes de la doc absents du code (fonctionnalité future, ou nom différent dans le code ?).

## Étape 4 : statut de chaque terme

- **confirmé** : défini dans la doc client ou par une réponse du client, cohérent avec le code ;
- **déduit** : sens tiré du code seul ;
- **contradiction** : la doc et le code divergent, ou deux endroits du code se contredisent ;
- **inconnu** : sens impossible à déduire.

N'invente jamais une définition. Un sens deviné reste « déduit ».

## Étape 5 : lever les doutes

1. Regroupe en **une seule série** (dix au plus) les questions auxquelles l'utilisateur peut sans doute répondre lui-même : acronyme interne, deux noms qui semblent désigner la même chose, thème d'un terme ambigu. Pose-les, puis intègre ses réponses (statut « confirmé », source « réponse de l'utilisateur du <date> »). S'il ne sait pas, la question part dans `a-preciser.md`.
2. Tout terme qui n'est pas « confirmé » a une question dans `a-preciser.md`. Dans sa fiche, garde son statut exact (déduit, contradiction ou inconnu) suivi de l'identifiant de la question, par exemple `déduit (Q-007)`. « À préciser » n'est pas un statut :

```
# Termes à préciser

## Ouvertes
### Q-007 · Avoir (thème : facturation)
- Ce qu'on a compris : ...
- Pourquoi on doute : ...
- Question pour le client : ... (rédigée sans jargon technique, envoyable telle quelle)
- Priorité : haute | moyenne | basse (selon le nombre de fichiers qui l'utilisent)
- Ajoutée le : <date>

## Résolues
### Q-003 · Échéance
- Réponse : ...
- Source : réponse client du <date>
```

Les identifiants ne sont jamais réutilisés. Une question résolue n'est jamais effacée : elle passe dans « Résolues ». Classe les questions ouvertes par priorité.

## Étape 6 : regrouper par thèmes et écrire les fichiers

Déduis les thèmes du domaine (features, routes, découpage de la doc client). Vise entre 3 et 10 thèmes. Un terme appartient à un seul thème ; s'il sert partout, il va dans `transverse.md`.

`docs/glossary/index.md`, 40 lignes au plus, aucune définition :

```
# Glossaire métier
Ne lis pas les fichiers de thèmes. Cherche un terme avec :
  node scripts/glossary-lookup.mjs <terme>

| Thème | Fichier | Mots-clés |
|---|---|---|
| Facturation | facturation.md | facture, Invoice, avoir, CreditNote, échéance |
```

Les mots-clés reprennent chaque terme sous toutes ses formes (français, anglais, nom dans le code), séparés par des virgules. Un mot-clé ne mène qu'à un seul thème. Ce format de tableau est lu par le script : garde exactement ces trois colonnes.

`docs/glossary/themes/<theme>.md`, 150 lignes au plus (au-delà, découpe le thème), une fiche par terme. Chaque fiche commence par `## ` suivi du terme :

```
## Avoir
- Définition : ...
- Statut : confirmé | déduit (Q-007) | contradiction (Q-007) | inconnu (Q-007)
- Dans le code : CreditNote, Refund
- Fichiers : <2 ou 3 chemins représentatifs>
- Synonymes / faux amis : ...
- Source : <doc client (nom, page) ou code ou réponse client du <date>>
- Voir aussi : transverse.md (Client)
```

Ne recopie jamais une fiche d'un thème à l'autre : utilise « Voir aussi ».

## Étape 7 : installer le script de recherche

Copie `assets/glossary-lookup.mjs` de ce skill vers `scripts/glossary-lookup.mjs` dans le projet (remplace-le s'il existe). Ce script ne lit que le glossaire et n'a aucune dépendance. Commandes :

- `node scripts/glossary-lookup.mjs avoir` : affiche uniquement les fiches correspondantes ;
- `node scripts/glossary-lookup.mjs --themes` : liste les thèmes et leurs mots-clés ;
- `node scripts/glossary-lookup.mjs --theme facturation` : affiche un thème entier (pour la maintenance) ;
- `node scripts/glossary-lookup.mjs --open` : affiche les questions ouvertes.

**Claude Code uniquement** : si le projet contient un dossier `.claude/`, copie aussi `assets/glossary-guard.mjs` vers `.claude/hooks/glossary-guard.mjs` puis ajoute dans `.claude/settings.json` (sans rien supprimer de l'existant) :

```json
{
  "hooks": {
    "PreToolUse": [
      { "matcher": "Read|Grep|Glob",
        "hooks": [{ "type": "command", "command": "node .claude/hooks/glossary-guard.mjs" }] }
    ]
  }
}
```

Ce hook refuse toute lecture directe de `docs/glossary/themes/` et renvoie l'agent vers le script. Il ne bloque ni l'écriture ni les commandes `node`. Toi-même, pour lire un thème pendant la maintenance, passe par `--theme`.

## Étape 8 : déclarer le glossaire dans les fichiers d'instructions

Cherche `AGENTS.md`, `CLAUDE.md` et `.github/copilot-instructions.md`. Dans chacun de ceux qui existent, remplace le bloc compris entre `<!-- glossary:start -->` et `<!-- glossary:end -->`, ou ajoute-le à la fin s'il n'existe pas. Si aucun de ces fichiers n'existe, crée `AGENTS.md` avec ce bloc seul. Ne modifie rien d'autre.

```
<!-- glossary:start -->
## Glossaire métier
### Lire
- Pour comprendre un terme métier, lance : node scripts/glossary-lookup.mjs <terme>
  (plusieurs termes possibles ; --themes pour la liste des thèmes).
- Ne lis jamais le dossier docs/glossary/themes/ en entier.
- Un terme qui n'est pas « confirmé » n'est pas fiable :
  signale-le dans ta réponse au lieu de t'en servir comme d'une certitude.

### Tenir le glossaire à jour
Quand ta tâche ajoute ou renomme une notion métier :
1. Cherche-la avec le script. Si elle existe, n'ajoute rien (mets seulement
   à jour « Dans le code » en cas de renommage).
2. Sinon, ajoute sa fiche dans le thème qui convient (--theme <nom> pour le lire).
   Si aucun thème ne convient, crée docs/glossary/themes/<theme>.md.
3. Ajoute ses mots-clés dans docs/glossary/index.md (nouvelle ligne si nouveau thème).
4. Statut « déduit ». Si le sens n'est pas écrit dans l'US ou la doc client,
   ajoute une question Q-xxx dans docs/glossary/a-preciser.md.
5. Ne passe jamais un terme en « confirmé » toi-même.
6. Cite ces changements dans ton compte rendu.
<!-- glossary:end -->
```

Ne mets jamais de définition dans ces fichiers d'instructions.

## Étape 9 : contrôle

Vérifie, puis corrige (sauf en mode Contrôle, où tu signales seulement) :

1. `index.md` fait 40 lignes au plus et ne contient aucune définition.
2. Chaque fichier de thème fait 150 lignes au plus.
3. Chaque terme est dans un seul thème ; aucun mot-clé ne mène à deux thèmes.
4. Chaque fiche qui porte un renvoi (Q-xxx) a sa question ouverte dans `a-preciser.md`, et chaque question ouverte renvoie à une fiche existante.
5. Le script retrouve au moins un terme de chaque thème : lance `node scripts/glossary-lookup.mjs <un terme par thème>`.
6. Le bloc glossaire est présent une seule fois dans chaque fichier d'instructions.
7. Mode Mise à jour : liste les termes du code absents du glossaire et les fiches dont les noms de code n'existent plus.

## Étape 10 : intégrer les réponses du client

Pour chaque réponse : mets à jour la fiche (définition, statut « confirmé », source « réponse client du <date> »), déplace la question dans « Résolues » avec la réponse, ajuste les mots-clés de l'index si besoin. Ne touche pas aux autres fiches. Si une réponse soulève une nouvelle question, crée un nouveau Q-xxx.

## Mise à jour

Ne repars jamais de zéro : garde les fiches « confirmé » telles quelles, ajoute les nouveaux termes, garde les identifiants Q-xxx existants, signale les fiches dont le code a disparu au lieu de les supprimer.

## Compte rendu final

En quelques lignes : mode utilisé, nombre de termes par statut, thèmes créés ou modifiés, fichiers d'instructions mis à jour ou créés, hook installé ou non, nombre de questions ouvertes et les 3 plus prioritaires, résultat du contrôle.
