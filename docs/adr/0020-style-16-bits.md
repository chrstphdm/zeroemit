# 0020 — Style 16 bits pour la parcelle et les jetons

- Statut : accepté
- Date : 2026-12-11

## Contexte

L'univers (ADR 0006, `02-univers.md`) a choisi une esthétique de tableau de bord de données : des tuiles nettes, des couleurs franches et une typographie de console. Il voulait ainsi se distinguer de Terra Nil, avec son paysage qui reverdit, et du pixel art rétro de Gitvana (ADR 0005).

Le joueur trouvait pourtant le plan de la parcelle « pas très sexy » et voulait qu'il fasse plus « jeu vidéo ». La PR #48 a donc essayé un style 16 bits sur ce seul plan, avec :

- un plateau d'encre et des cases en relief ;
- des motifs de polluants dessinés au pixel, qui bougent par paliers ;
- un score de pollution à faire tomber ;
- un nettoyage case par case à la réussite.

Le joueur a gardé l'essai et a demandé d'y aligner les jetons du Flux.

## Décision

- **Les données du jeu se dessinent en 16 bits.** Cela couvre :
  - le plan de la parcelle (`DepartureBand.svelte`) ;
  - les jetons du Flux (`Flow.svelte`, `lib/pixel.ts`) ;
  - la fiche de détail d'une tuile (`TileDetail.svelte`).

  Leurs traits communs :
  - des coins et des pentes en escalier de 2 unités ;
  - un relief (clair en haut, sombre en bas) ;
  - des motifs de polluants au pixel près (`Patterns.svelte`), qui gardent les couleurs de `--p-*` ;
  - un contour d'encre de 2 unités.
- **Le reste de l'interface ne change pas :**
  - les panneaux, les boutons, l'éditeur, la console et les vérifications ;
  - les stations et les liens du Flux, qui restent ronds ;
  - le texte, qui reste en Jost et en JetBrains Mono.

  La police pixel Silkscreen ne sert qu'aux nombres du plan : le score, les totaux et les lettres de zone.
- **Ce qui reste interdit, pour rester loin de Gitvana :**
  - un personnage, un avatar ou une mascotte ;
  - un décor (montagne, ciel, bâtiment) ;
  - le moindre élément visuel ou sonore de Gitvana.

  Le style s'applique aux **données** (tuiles, cases, jetons), jamais à un monde illustré.
- **Pour rester loin de Terra Nil :**
  - pas de paysage qui reverdit ;
  - le nettoyage efface des cases, il ne fait pas pousser de végétation.

## Conséquences

- Le jeu a plus de caractère, et le plan et le Flux parlent la même langue. Un relevé a la même allure dans le plan, dans un jeton et dans sa fiche.
- La règle « jumeau à motif » tient toujours : une couleur de polluant ne va jamais sans son motif, qui est maintenant en pixels partout.
- Le dessin des jetons est plus chargé : un contour plus épais et des bandes de relief. Les états « maintenant » (3) et focus (3.5) ont donc été épaissis pour rester plus marqués que le contour.
- À l'acte 1, le nettoyage à la réussite est une récompense, pas ce que le code du joueur a fait.

## Options écartées

- **Garder les motifs lisses partout** : c'est ce que le joueur trouvait plat.
- **Un style 8 bits ou pixel art complet, avec personnage et décor** : trop proche de Gitvana, et hors de notre esthétique de données.
- **Le 16 bits sur toute l'interface (panneaux, boutons, police pixel pour le texte)** : on perdrait en lisibilité et en accessibilité. Silkscreen se lit mal en texte courant.
