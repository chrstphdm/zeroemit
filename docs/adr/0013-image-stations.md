# 0013 — Image de conteneur des stations et champ `environment`

- Statut : proposé
- Date : 2026-12-09

## Contexte

L'acte 7 enseigne les conteneurs : les tâches doivent trouver la commande `station` dans une image, et non plus dans le `bin/` de l'exercice (ADR 0011). Deux questions restent ouvertes : d'où vient cette image, et comment un niveau dit qu'il en a besoin (champ `environment`, réservé dans le format v1).

Quelques contraintes pèsent sur la réponse :

- les stations ne dépendent que de Node (aucun paquet npm à l'exécution) ;
- les valeurs des stations sont de l'équilibrage et changent sans ADR (`02-univers.md`) : l'image doit toujours correspondre aux stations de la CLI installée ;
- Nextflow ajoute le `bin/` du projet au `PATH` des tâches, dans les conteneurs aussi : une commande `station` dans `bin/` masquerait celle de l'image ;
- Nextflow a besoin de `ps` dans l'image pour mesurer les tâches.

## Décision

- **L'image est construite sur la machine du joueur**, à partir du paquet des stations de la CLI installée ; aucun registre n'est utilisé.
  - **Le nom** est `localhost/zeroemit-stations:<n>`, où `<n>` est `STATIONS_IMAGE_VERSION`, un entier de `packages/stations` qu'on incrémente à chaque changement de valeurs ou de commande.
  - **Le préfixe `localhost/`** désigne un registre local. Si l'image manque, Docker ne la cherche donc pas sur Docker Hub, où quelqu'un d'autre pourrait publier une image du même nom.
  - **Le Dockerfile** est livré avec la CLI. Il part de `node:24-slim` épinglé par empreinte (`@sha256:…`), ajoute `procps`, copie les fichiers compilés des stations et installe `/usr/local/bin/station`.
- **Construction** : `zeroemit init`, `reset` et `watch` construisent l'image si elle manque et que l'exercice en a besoin. `zeroemit doctor` indique si l'image est présente. La CI la construit avant de vérifier les niveaux locaux.
- **Champ `environment`** (ajout compatible, local seulement) :
  ```yaml
  environment:
    station: container   # bin (par défaut) | container
  ```
  - avec `container`, la CLI n'écrit pas `bin/station` et construit l'image. Le niveau référence l'image par son nom complet (`container 'localhost/zeroemit-stations:1'`) ;
  - un test du paquet `levels` vérifie que toute référence à `zeroemit-stations` dans un niveau porte la version courante.
- **Curriculum de l'acte 7, niveaux 1 et 2** (`06-curriculum.md`) :
  - 7.1 (A) : la machine n'a pas de station, donc la directive `container` et un profil `docker` ;
  - 7.2 (R) : une chaîne de deux process, dont un seul reçoit le conteneur. L'autre échoue avec le code 127 (`station: command not found`) ; le joueur lit `.command.err` dans `work/`, puis met le conteneur sur tous les process.

  On abandonne l'idée « deux régions n'obtiennent pas la même couleur ». Elle demanderait deux versions des stations en circulation à la fois.

## Conséquences

- Pas de publication à gérer, pas de compte de registre. L'image correspond toujours aux stations de la CLI, et un pack ou un fork construit la sienne de la même façon.
- La première construction demande le réseau, pour l'image de base et `procps`, et environ une minute. Ensuite, tout marche hors ligne.
- Docker devient obligatoire pour les niveaux `station: container` : `doctor` le signale déjà. Sans Docker sur la machine de développement, ces niveaux ne sont vérifiés qu'en CI.
- On n'enseigne pas le tirage depuis un registre public. La doc des niveaux et un indice en parleront ; un acte cloud pourra y revenir.
- Changer les valeurs des stations demande désormais d'incrémenter `STATIONS_IMAGE_VERSION` et de mettre à jour les niveaux concernés. Le test des niveaux le rappelle.

## Options écartées

- **Image publiée sur GHCR par une GitHub Action** : plus proche des pratiques réelles, mais il faut publier une image multi-architecture, garder sa version alignée sur la CLI, et les forks dépendent d'un registre qu'ils ne contrôlent pas. On pourra y venir plus tard, sous un nom de registre.
- **Image Docker Hub `zeroemit/stations`** : un espace de noms qu'on ne possède pas, d'où un risque de confusion avec l'image de quelqu'un d'autre.
- **Garder `bin/station` et ajouter seulement `container`** : la commande de `bin/` masque celle de l'image. Le conteneur ne changerait donc rien de visible, et le niveau n'enseignerait rien.
- **`node:24` complet** (où `ps` est déjà là) : près d'un gigaoctet à télécharger, contre une centaine de mégaoctets pour l'image `slim`.
