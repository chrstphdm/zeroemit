# 0026 — Fabrication et consommation des premiers agents

- Statut : proposé
- Date : 2026-12-15

## Contexte

ADR 0019 prévoit les agents, leur préparation et leur application, sans fixer les commandes. Le niveau 4.5 doit enseigner deux entrées de file, la pénurie et flatten.

## Décision proposée

Deux nouvelles sous-commandes additives de `station`, implémentées dans un seul module pur, appelé par la CLI et la capacité injectée par le jeu :

- `station braid --agent hair_boom --out booms.json --count N` : N entier 1..64, liste JSON de jetons distincts boom-1 à boom-N ; une seule fabrication dans cette leçon, à partir de la fiche du catalogue. Ce sont des identifiants locaux au lot, pas des identifiants mondiaux.
- `station hair_boom --in reading.json --boom boom-N --out treated.json --residue residue.json` : capture floor(60 % de oil), tous les autres polluants conservés, nouveau résidu soaked_booms contenant la quantité capturée. Les deux sorties ont le format de relevé existant. Les noms de fichiers sont simples et distincts. La valeur de 60 % est un équilibrage provisoire du jeu, pas une affirmation de rendement réel. Les stations historiques ne traitent pas encore ce nouveau résidu.

Une tâche consomme un item de chaque file. Les deux files conservent leur ordre local, sans produit cartésien ; les items restants ne lancent aucune tâche. La trace enregistre les deux parents, sans nouveau type d'événement. La capacité virtuelle vérifie que le jeton interpolé dans la commande correspond à celui reçu. Le contrôle pédagogique vérifie aussi le lot effectivement fabriqué, les jetons distincts et leur filiation via flatten. Le simulateur ne dépend pas du métier ; le host appelle le module pur. La CLI native ne maintient aucun état global de stock : la consommation des items vient de Nextflow, et le contrôle du jeu refuse les jetons dupliqués ou artificiels.

## Conséquences

La CI compare les fichiers natifs de la solution et vérifie indépendamment la pénurie du starter, sans imposer l'identité des deux tuiles traitées. Les contrôles de provenance détaillée restent côté simulateur. Les cultures partageables, lots multiples, coût, durée et traitement des boudins imbibés sont reportés. Aucun changement de format Trace V2.

## Options écartées

Un compteur global caché ne permettrait pas d'enseigner les channels. Une nouvelle implémentation des traitements en shell divergerait du modèle. La règle 60 % n'a aucune vocation scientifique.
