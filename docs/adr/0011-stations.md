# 0011 — Stations de traitement : contrat et modèle

- Statut : accepté
- Date : 2026-12-08

## Contexte

À partir de l'acte 4, les process du joueur lancent des **stations de traitement** (`02-univers.md`, `04-simulateur.md`) : une commande lit le relevé JSON d'une tuile, applique son efficacité et écrit le relevé traité, avec parfois des résidus. Le jalon 1 en a besoin tout de suite : les niveaux locaux des actes 6 et 7 tournent avec le vrai Nextflow, qui doit trouver une vraie commande `station`. Plus tard, le simulateur devra donner exactement le même résultat : la conformité compare les relevés publiés octet par octet, et le classement recalcule les scores.

La doc fixe l'esprit (déterministe, aucune station meilleure partout, le terrain compte), mais rien de ce qu'il faut pour écrire du code : forme de la commande, formule, nature des résidus, langage, distribution.

## Décision

### Une seule implémentation

- Paquet `packages/stations` (TypeScript strict, aucune dépendance). Son cœur, `treat(station, reading)`, n'utilise ni Node ni le DOM : le simulateur l'importera tel quel.
- Une commande `station`, fine enveloppe Node autour du cœur, pour le vrai Nextflow. La CLI du mode local la copie dans le `bin/` de chaque exercice ; Nextflow ajoute ce dossier au `PATH` des tâches. Il faut donc Node dans l'environnement des tâches : c'est le cas dans le devcontainer. Pour les conteneurs de l'acte 7, l'image qui embarque `station` sera décidée avec ces niveaux.
- La conformité de l'acte 4 utilisera la même commande. Ainsi, le simulateur et le vrai Nextflow ne peuvent pas diverger sur les stations.

### La commande

```
station <id> --in <relevé.json> --out <traité.json> [--residue <résidu.json>]
```

- `<id>` est un identifiant du glossaire : `sieve`, `separator`, `filter`, `extractor`, `digester` ou `incinerator`.
- `--residue` est obligatoire pour une station qui produit des résidus, et refusé pour les autres. Le joueur doit donc décider quoi faire des résidus, ce qui est le cœur de l'axe « résidus ».
- Codes de sortie :
  - 0 : succès ;
  - 2 : usage (station inconnue, option manquante ou en trop) ;
  - 3 : relevé illisible ou invalide.
- Les messages vont sur la sortie d'erreur, sous la forme `station: <message>`. Ce sont les erreurs que le joueur apprend à lire dans `.command.err`.

### Les relevés

- **Entrée** : un relevé de tuile, au format de `map/tiles/<tile>.json` (`tile`, `zone`, `terrain`, `pollutants`), ou un relevé de résidus, qui a la même forme. Les concentrations sont des entiers positifs ou nuls.
- **Sortie** : la même forme et les mêmes clés, dans le même ordre ; une concentration tombée à 0 reste écrite. Les octets suivent `tileJson` (JSON indenté de deux espaces, retour à la ligne final).
- **Résidus** :
  - un relevé de même forme et de même tuile, dont les polluants sont des **résidus** ;
  - quatre identifiants, à ajouter au glossaire : `sludge` (boues), `spent_filters` (filtres saturés), `stored_metals` (métaux à stocker), `emissions` (émissions dans l'air) ;
  - une station peut traiter un résidu (le digesteur traite les boues), ce qui permet de chaîner.

### La formule (arithmétique entière, aucun hasard)

Pour chaque polluant `p` de concentration `c`, traité par la station `s` sur le terrain `t` :

```
taux    = min(100, floor(efficacité[s][p] × terrain[s][t] / 100))   // en %
retiré  = floor(c × taux / 100)
reste   = c − retiré
```

Pour chaque résidu `r` de la station : `quantité = floor(Σ retiré des polluants qui alimentent r × facteur[s][r] / 100)`. Le résidu est écrit même s'il vaut 0.

Valeurs de départ (pourcentages ; une case vide vaut 0 ; un terrain non cité vaut 100) :

| Station | Efficacité | Terrain | Résidus | Durée (s simulées) | Coût |
| --- | --- | --- | --- | --- | --- |
| `sieve` | plastics 90 | clay 80 | aucun | 10 | 1 |
| `separator` | oil 80, solvents 60 | clay 70, marsh 80 | `sludge` = 100 % de oil + solvents retirés | 30 | 3 |
| `filter` | solvents 85, forever 40 | urban 90 | `spent_filters` = 100 % du retiré | 15 | 3 |
| `extractor` | metals 90 | rock 70, clay 85 | `stored_metals` = 100 % du retiré | 60 | 8 |
| `digester` | oil 60, sludge 80 | marsh 120, urban 80 | aucun | 90 | 1 |
| `incinerator` | 95 sur tout, sauf metals et stored_metals (0) | — | `emissions` = 50 % du retiré | 5 | 15 |

La durée et le coût sont rendus par `treat` pour les scores du simulateur. La commande ne les utilise pas : en mode local, la durée est réelle.

### Ce qui demande un ADR, et ce qui n'en demande pas

- **Sans ADR** : régler les valeurs du tableau (équilibrage). La PR met alors à jour le tableau de `02-univers.md` et réenregistre les sorties de conformité.
- **Avec un nouvel ADR** : changer la commande, la forme des relevés ou la formule.

## Conséquences

- Les niveaux locaux peuvent s'écrire dès que la commande existe. Les tests nf-test des exercices comparent des relevés exacts, puisque tout est entier et déterministe.
- Le simulateur réutilisera le cœur sans portage. Le test de conformité de l'acte 4 se réduit à comparer des fichiers.
- Node devient nécessaire dans l'environnement des tâches, et donc dans l'image de conteneur de l'acte 7.
- La particularité du tamis (« libère les polluants retenus par les plastiques ») n'est pas modélisée en version 1. Elle viendra avec le niveau qui en a besoin, par un nouvel ADR puisqu'elle change la formule.

## Options écartées

- **Scripts Python ou shell pour le vrai Nextflow, TypeScript pour le simulateur** : deux implémentations à garder identiques. C'est le risque même que la conformité doit éviter.
- **Nombres décimaux** : les arrondis diffèrent d'un langage à l'autre, et les relevés deviennent moins lisibles pour le joueur.
- **Résidus toujours écrits dans un fichier implicite** : le joueur ne verrait pas les résidus dans son process. Or ils sont l'enjeu de l'axe « résidus » et du nom *zero emit*.
- **Efficacité aléatoire, avec une graine** : le hasard du jeu vient de l'ordonnancement, pas des stations (`04-simulateur.md`) ; une station déterministe se teste avec nf-test.
