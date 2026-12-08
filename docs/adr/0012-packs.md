# 0012 — Packs de niveaux, version 1

- Statut : proposé
- Date : 2026-12-09

## Contexte

`zeroemit --pack <chemin>` doit charger des niveaux qui vivent hors de ce dépôt, par exemple le pack privé d'une équipe (`06-curriculum.md`, `09-roadmap.md`). La CLI doit aussi trouver les niveaux du jeu lui-même. Rien ne dit encore ce qu'est un pack sur le disque. C'est pourtant un contrat avec des dépôts que nous ne voyons pas : le changer après coup casserait leurs packs sans que la CI de ce dépôt le remarque.

## Décision

- **Un pack est un dossier** qui contient un manifeste `pack.yaml` et des niveaux au format de `07-format-niveau.md`. Tout fichier `*.yaml` du dossier et de ses sous-dossiers est un niveau, sauf le manifeste. Les autres fichiers sont ignorés. La façon de ranger les niveaux est libre.
- **Le manifeste**, format version 1 ; tout champ inconnu est refusé :
  ```yaml
  format: 1            # version du format de pack
  id: team-template    # minuscules, chiffres et tirets ; unique parmi les packs chargés
  title: { fr: …, en: … }
  description: { fr: …, en: … }   # facultatif
  ```
- **Règles du pack** :
  - identifiants de niveaux uniques dans le pack ;
  - un seul niveau par couple (`act`, `order`) ;
  - les actes sont numérotés à l'intérieur de chaque pack (de 1 à 10, comme dans le format de niveau).
- **Les niveaux du jeu forment un pack** : `levels/pack.yaml`, d'identifiant `zeroemit`. La CLI le charge toujours en premier, puis chaque `--pack`, dans l'ordre (l'option est répétable). Deux packs de même identifiant sont refusés.
- **Ce que joue la CLI** : les niveaux `mode: local`. Les niveaux `browser` d'un pack sont validés mais pas listés. Le jeu navigateur ne charge pas de pack externe pour l'instant.
- **Validation** : `loadPack(dossier)` dans `@zeroemit/levels/node` rend le manifeste, les niveaux triés par acte puis ordre, et les problèmes avec fichier, ligne, colonne et chemin JSON.
- **Évolution** : comme pour le format de niveau, un ajout compatible se fait par PR ; tout changement incompatible demande un ADR et une nouvelle valeur de `format`.

## Conséquences

- Écrire un pack ne demande aucun code : un dossier, un manifeste, des YAML. Le schéma des niveaux et les messages d'erreur sont les mêmes que dans ce dépôt.
- La progression du joueur pourra être rangée par `<pack>/<niveau>`, sans collision entre packs (étape 4).
- La façon dont le paquet npm de la CLI embarque `levels/` n'est pas décidée : dans le dépôt et dans Codespaces, la CLI lit `levels/` directement. À trancher avec `init` (étape 4).

## Options écartées

- **Liste explicite des niveaux dans le manifeste** : un fichier de plus à tenir à jour, et un oubli fait disparaître un niveau sans bruit.
- **Pas de manifeste (un dossier de YAML suffit)** : pas d'identifiant stable pour ranger la progression, et pas de numéro de format pour faire évoluer le contrat.
- **Packs publiés sur npm** : demande de publier un paquet, même pour un pack privé. Un dossier (un clone de dépôt) suffit.
