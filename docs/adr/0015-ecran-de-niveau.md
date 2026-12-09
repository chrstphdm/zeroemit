# 0015 — Écran de niveau : départ, flux, arrivée

- Statut : proposé
- Date : 2026-12-09

## Contexte

`02-univers.md` prévoyait la carte en tuiles et le pipeline côte à côte, et une tuile qui change de couleur à chaque tâche terminée. Les esquisses du `shape` de l'écran principal (jalon 2, étape 1b) ont montré trois limites :

- une grande carte géographique ne montre ni les opérateurs, ni l'ordre d'arrivée, ni le parallélisme, c'est-à-dire ce que les actes 2 à 5 enseignent ;
- relier des tuyaux à une carte surcharge l'écran ;
- montrer la pollution « aspirée » hors des tuiles serait faux : Nextflow fait circuler des valeurs et des chemins, il ne déplace pas les fichiers d'origine.

## Décision

- **L'écran d'un niveau a trois bandes** : Départ (les tuiles du niveau en puces), Flux (le pipeline du joueur, un signe géométrique par concept, des jetons qui circulent), Arrivée (les tuiles après le lancement). Le détail est dans `12-ecran-de-jeu.md`.
- **La grande carte devient l'écran de campagne**, entre deux niveaux.
- **Un jeton est une copie du relevé.** À partir de l'acte 4, un relevé traité revient sur sa tuile, dans la bande Arrivée.
- **Le terrain est un attribut** (fond des puces et des jetons), pas un paysage.
- **Le flux est rejoué depuis la trace du simulateur**, jamais animé à la main : il ne montre que ce que le simulateur a calculé (ADR à venir sur la trace).

## Conséquences

- Chaque concept a un élément visuel, ce qui oblige à concevoir un vocabulaire de signes (`DESIGN.md`).
- La trace du simulateur doit contenir assez d'information (jetons par arête, postes, horaires, attentes), ce qui fixe le contenu de l'ADR sur la trace.
- `02-univers.md` est mis à jour : la carte et le pipeline ne sont plus côte à côte dans un niveau.
- Les actes 8 et 9, avec des milliers de tuiles, demanderont une vue agrégée, encore à concevoir.
- L'écran de campagne demande sa propre conception.

## Options écartées

- **La carte géographique au centre, des tuyaux par-dessus** : illisible dès qu'il y a plus de deux opérateurs, et trompeur (la pollution aspirée).
- **Des tuiles isométriques remplies de cases de pollution** : belles, mais elles ne montrent rien du flux.
- **Des signes de plomberie** (vannes, raccords) : plus chargés, et moins lisibles que des signes géométriques à petite taille.
