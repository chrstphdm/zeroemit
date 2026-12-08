# 0004 — Licences du code et du contenu

- Statut : accepté
- Date : 2026-12-08

## Contexte

Le projet sera open source. Il mêle du code et du contenu pédagogique (textes, données, illustrations).

## Décision

- Code : Apache-2.0 (la licence de Nextflow).
- Code Nextflow des niveaux (code de départ `starter`, solution `solution`, tests nf-test), qu'il soit dans le YAML ou dans des fichiers à part : Apache-2.0, comme le reste du code. Il est fait pour être copié dans de vrais pipelines.
- Textes et données des niveaux, illustrations : CC BY 4.0.
- Fichier `LICENSE` (code), `LICENSE-CONTENT` (contenu), `CREDITS.md` (inspirations et ressources tierces).

## Conséquences

- Le texte de la formation officielle (CC BY-NC-SA) ne peut pas être repris : on renvoie par lien.
- Les dépendances doivent être compatibles avec Apache-2.0.
- Un fichier de niveau mêle deux licences : l'en-tête de `LICENSE-CONTENT` le précise.

## Options écartées

- MIT pour le code : possible aussi ; Apache-2.0 retenu pour l'alignement avec Nextflow et la clause de brevets.
- CC BY-SA pour le contenu : plus restrictive pour les formations qui voudraient le réutiliser.
