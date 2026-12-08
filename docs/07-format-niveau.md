# 07 — Format d'un niveau

Un niveau tient dans un seul fichier YAML, lu par le simulateur, la CLI locale et l'intégration continue. Écrire un niveau ne demande aucune ligne de TypeScript.

> Ce format est un **brouillon**. Le jalon 0 le fige et produit `schemas/level.schema.json` ; tout changement ultérieur passe par un ADR.

## Emplacement

```
levels/
  act-01-read-the-map/
    01-tile-reading.yaml
  act-03-sort-and-assemble/
    04-join-terrain.yaml
    04-join-terrain/        # fichiers volumineux ou nombreux, si besoin
      map/...
```

## Champs

| Champ | Obligatoire | Mode | Description |
| --- | --- | --- | --- |
| `id` | oui | tous | Identifiant stable, kebab-case, unique |
| `act` | oui | tous | Numéro d'acte |
| `order` | oui | tous | Position dans l'acte |
| `kind` | oui | tous | `learn`, `fix` ou `optimize` |
| `mode` | oui | tous | `browser` ou `local` |
| `title` | oui | tous | `{ fr, en }` |
| `story` | oui | tous | `{ fr, en }`, neutre tant que l'univers n'est pas choisi |
| `goal` | oui | tous | `{ fr, en }`, l'objectif en une phrase |
| `concepts` | oui | tous | Liste de concepts enseignés (sert à l'index et aux statistiques) |
| `nextflow` | non | tous | Version minimale requise si le niveau utilise une fonctionnalité récente |
| `map` | oui | tous | La carte : liste de tuiles (relevés) ou générateur (`generator` + `seed` + paramètres) ; seuil de propreté `threshold` |
| `variants` | non | tous | Générateur de variantes cachées pour le classement (voir `11-classement.md`) |
| `leaderboard` | non | tous | `true` si le niveau est ouvert au classement (niveaux `optimize` en général) |
| `files` | non | tous | Fichiers initiaux autres que la carte : chemin → contenu (ou chemin relatif vers le dossier du niveau) |
| `starter` | oui | tous | Code de départ (`main.nf`), ou map de fichiers si plusieurs |
| `config` | non | tous | Contenu de `nextflow.config` |
| `stations` | non | browser | Stations virtuelles disponibles dans les process (identifiants du glossaire, paramètres surchargeables) |
| `executor` | non | browser | Modèle d'exécution simulé (`local`, `slurm`, `cloud`) et ses paramètres |
| `checks` | oui | tous | Vérifications (voir ci-dessous) |
| `scores` | non | tous | Axes notés (`depollution`, `wallTime`, `cost`, `residue`) et solutions de référence pour l'histogramme |
| `hints` | oui | tous | Trois indices `{ fr, en }`, du plus vague au plus précis |
| `solution` | oui | tous | Solution de référence (jamais montrée d'emblée) ; utilisée par la conformité |
| `tests` | non | local | Fichiers nf-test fournis |
| `environment` | non | local | Outils requis, profil de conteneur |
| `docs` | oui | tous | Liens vers la documentation officielle |

## Vérifications (`checks`)

Les vérifications ne portent que sur ce que le vrai Nextflow produit aussi, pour tourner à l'identique dans le simulateur et dans la conformité. Les chemins sont normalisés par rapport au dossier de lancement (le vrai Nextflow affiche des chemins absolus) : le préfixe `<dossier de lancement>/` est retiré, en prenant le chemin réel du dossier, liens symboliques résolus (sur macOS, Nextflow affiche `/private/tmp/…` même lancé depuis `/tmp/…`). Quand l'ordre d'émission n'est pas garanti (par exemple après `join`), la vérification `view` doit porter `unordered: true`.

| Type | Exemple | Vérifie |
| --- | --- | --- |
| `view` | `{ unordered: true, lines: [...] }` | Les lignes affichées par `view` |
| `published` | `{ path: results/B07.json, json: { "pollutants.oil": { lt: 5 } } }` | Un fichier publié et son contenu |
| `map` | `{ clean_ratio: { gte: 0.9 } }` ou `{ tiles: [B07], state: clean }` | L'état final de la carte |
| `score` | `{ residue: { eq: 0 } }` | Un score à atteindre |
| `tasks` | `{ process: TRIM, count: 2, status: COMPLETED }` | Les tâches exécutées |
| `uses_operator` | `join` | Le code utilise un opérateur donné (analyse syntaxique) |
| `not_uses` | `for` | Le code n'utilise pas une construction |
| `exit` | `success` ou `error` | Le statut final |
| `budget` | `{ cost_max: 1.50 }` | Actes cloud : le coût simulé reste sous le budget |

## Exemple

Voir [`levels/examples/04-join-terrain.yaml`](../levels/examples/04-join-terrain.yaml) : l'acte 3, niveau 4 (le relevé et le type de terrain arrivent séparément, `join`).

## Validation en intégration continue

Pour chaque niveau :

1. le YAML respecte le schéma ;
2. `starter` et `solution` passent `nextflow lint` à la version épinglée : aucune erreur pour les deux, aucun avertissement pour la solution ; le code de départ peut avoir des avertissements dus au code inachevé (par exemple « Variable was declared but not used ») ;
3. la solution réussit toutes les vérifications dans le simulateur, pour au moins 20 graines ;
4. le code de départ échoue au moins une vérification (sinon le niveau est déjà résolu) ;
5. niveaux navigateur : la solution donne les mêmes sorties dans le vrai Nextflow (conformité), lancé avec `NXF_AGENT_MODE=false` et `NXF_ANSI_LOG=false` (voir ci-dessous) ;
6. niveaux locaux : les tests nf-test passent avec la solution et échouent avec le code de départ.

**Mode agent de Nextflow.** Depuis la 26.04, Nextflow passe en « mode agent » quand la variable `AGENT` ou `CLAUDECODE` vaut vrai (cas d'une session Claude Code) : le journal est remplacé par des lignes `[PIPELINE]`, `[WORKDIR]`, `[SUCCESS]` sur la sortie standard, et en 26.10.7 les lignes de `view` n'y sont plus séparées par des retours à la ligne. Ce format est fait pour un agent, pas pour une comparaison ligne à ligne. Toute exécution dont on lit la sortie (conformité, classement, CLI) fixe donc `NXF_AGENT_MODE=false`, qui l'emporte sur la détection.
