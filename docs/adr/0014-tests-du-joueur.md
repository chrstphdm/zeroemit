# 0014 — Vérifier les tests écrits par le joueur : stations défaillantes

- Statut : proposé
- Date : 2026-12-09

## Contexte

Aux niveaux 7.3 et 7.4, le joueur écrit ses propres tests nf-test (« certifier une station », « certifier une zone »). Vérifier qu'ils passent ne suffit pas : `assert true` passe aussi. Il faut s'assurer qu'un test détecte une vraie panne. C'est l'idée du test par mutation, ramenée ici à une seule panne simple.

Une variable d'environnement passe bien de `nf-test test` jusqu'aux tâches de l'exécuteur local (vérifié avec nf-test 0.9.5 et Nextflow 26.10.7).

## Décision

- **Panne simulée** : quand la variable `ZEROEMIT_FAULTY_STATION` vaut l'identifiant d'une station, la commande `station` de cette station tombe en panne et ne retire rien.
  - le relevé traité est égal au relevé d'entrée (mêmes octets que `readingJson`) ;
  - le résidu, s'il y en a un, a toutes ses concentrations à 0 ;
  - le code de sortie reste 0 : une panne silencieuse, celle qu'un bon test doit attraper.

  Le cœur `treat` ne change pas ; seule la commande lit la variable.
- **Nouvelle vérification `catches_fault`**, pour les niveaux locaux seulement (ajout compatible) :
  ```yaml
  checks:
    - catches_fault: separator
  ```
  Une fois les tests nf-test passés, la CLI les relance avec `ZEROEMIT_FAULTY_STATION=separator`. La vérification réussit si ces tests échouent. Un niveau navigateur qui l'emploie est refusé.
- **Dans `zeroemit watch`**, la panne devient une étape de plus, après nf-test : « Ton certificat a détecté la panne du séparateur » ou « … ne l'a pas détectée : il passe même quand la station ne retire rien ».
- **Validation des niveaux** (`check-local-levels.ts`) : la solution réussit `catches_fault`. Le code de départ échoue à au moins une étape, comme pour tout niveau.

## Conséquences

- Un test « vide » est refusé avec un message qui explique pourquoi. Le joueur apprend ce qui fait un bon test, et pas seulement la syntaxe de nf-test.
- La panne ne passe pas dans un conteneur, car Docker ne reçoit pas l'environnement de l'hôte. `catches_fault` est donc réservé aux niveaux `station: bin`, ce qui est le cas des niveaux 7.3 et 7.4.
- Un joueur peut tricher en lisant la variable dans son test. C'est sans enjeu : ces niveaux ne sont pas ouverts au classement.
- Les snapshots (7.4) marchent tels quels : le premier passage, avec la station saine, crée ou relit le snapshot, et le passage en panne le contredit.

## Options écartées

- **Analyser le fichier de test** (présence de `assert`, d'un `snapshot`) : facile à contourner, et cela ne dit rien de la qualité du test.
- **Fournir une copie cassée du pipeline** et y lancer les tests du joueur : il faudrait réécrire le chemin `script` de ses tests, ce qui est fragile, et tenir deux versions du code dans chaque niveau.
- **Plusieurs types de panne** (mauvais résidu, mauvais terrain) : une seule panne suffit pour ces deux niveaux. On en ajoutera si un niveau en a besoin.
