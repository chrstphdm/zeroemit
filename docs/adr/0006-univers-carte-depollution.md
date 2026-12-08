# 0006 — Univers : dépolluer une carte en tuiles

- Statut : accepté
- Date : 2026-12-08

## Contexte

Il fallait un univers qui rende visibles les forces de Nextflow (dataflow, parallélisme, conteneurs, reprise, passage à l'échelle), qui porte une histoire, et qui ne doive rien à Gitvana. Plusieurs pistes ont été étudiées (port, expédition océanographique, cuisine, delta, enquête dans les sols). Deux constats ont orienté la décision :

- Nextflow est surtout utilisé en biologie, mais c'est un orchestrateur généraliste : un univers biologique exclurait les autres disciplines et lasserait les biologistes.
- Un univers qui change de discipline à chaque acte fait catalogue ; les concepts y sont plaqués.

## Décision

- Le monde est une **carte découpée en tuiles** à dépolluer. Chaque tuile a un relevé JSON ; sa couleur montre son état ; la carte se nettoie au rythme des tâches du pipeline.
- **Chaque concept Nextflow arrive pour résoudre un problème visible sur la carte** (table de `02-univers.md`).
- Progression par **passage à l'échelle** : parcelle, vallée, région, pays, continent, puis la source.
- Fil rouge : un polluant qui revient ; sa source, en amont, est révélée au dernier acte.
- Aucune connaissance disciplinaire requise ; esthétique de tableau de bord de données.

## Conséquences

- Le simulateur n'a qu'un type de données (relevé de tuile) et des stations virtuelles déterministes : plus simple que des outils par discipline.
- La compétition se lit directement sur la carte (quatre scores).
- Thème voisin de Terra Nil : l'esthétique doit s'en distinguer nettement (`01-inspirations.md`).

## Options écartées

- Port franc, Abysses, Brigade, Delta, Terres vivantes (voir l'historique git de `02-univers.md`).
- Une discipline différente par acte (capteurs, satellites, simulation, apprentissage automatique) : effet catalogue.
