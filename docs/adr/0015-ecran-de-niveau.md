# 0015 — Écran de niveau : départ, flux, bidons

- Statut : accepté
- Date : 2026-12-09

## Contexte

`02-univers.md` prévoyait la carte en tuiles et le pipeline côte à côte, et une tuile qui change de couleur à chaque tâche terminée. Les esquisses du `shape` de l'écran principal (jalon 2, étape 1b) ont montré trois limites :

- une grande carte géographique ne montre ni les opérateurs, ni l'ordre d'arrivée, ni le parallélisme, c'est-à-dire ce que les actes 2 à 5 enseignent ;
- relier des tuyaux à une carte surcharge l'écran ;
- montrer la pollution « aspirée » hors des tuiles serait faux : Nextflow fait circuler des valeurs et des chemins, il ne déplace pas les fichiers d'origine.

## Décision

- **L'écran d'un niveau a trois bandes** : Départ (les tuiles du niveau en puces), Flux (le pipeline du joueur, un signe géométrique par concept, des jetons qui circulent), Bidons. Le détail est dans `12-ecran-de-jeu.md`.
- **Un bidon est une sortie nommée du pipeline** (branche, channel nommé, sortie de process), déclarée par le niveau avec une règle d'acceptation : combinaison de polluants autorisée, exclusion, seuil, type de résidu. Le remplissage des bidons rend la vérification du niveau visible.
- **La grande carte devient l'écran de campagne**, entre deux niveaux.
- **Un jeton est une copie du relevé.** À partir de l'acte 4, quand une station a traité un relevé, sa tuile se met à jour dans la bande Départ.
- **Le terrain est un attribut** (fond des puces et des jetons), pas un paysage.
- **Le flux est rejoué depuis la trace du simulateur**, jamais animé à la main : il ne montre que ce que le simulateur a calculé (ADR à venir sur la trace).

## Conséquences

- Les règles des bidons sont une nouvelle vérification du format de niveau, à ajouter au schéma (ADR 0009 complété ou nouvel ADR).
- Les règles de combinaison donnent aux niveaux un moyen simple d'obliger à coder des cas précis.
- Chaque concept a un élément visuel, ce qui oblige à concevoir un vocabulaire de signes (`DESIGN.md`).
- La trace du simulateur doit contenir assez d'information (jetons par arête, postes, horaires, attentes), ce qui fixe le contenu de l'ADR sur la trace.
- `02-univers.md` est mis à jour : la carte et le pipeline ne sont plus côte à côte dans un niveau.
- Les actes 8 et 9, avec des milliers de tuiles, demanderont une vue agrégée, encore à concevoir.
- L'écran de campagne demande sa propre conception.

## Options écartées

- **La carte géographique au centre, des tuyaux par-dessus** : illisible dès qu'il y a plus de deux opérateurs, et trompeur (la pollution aspirée).
- **Des tuiles isométriques remplies de cases de pollution** : belles, mais elles ne montrent rien du flux.
- **Des signes de plomberie** (vannes, raccords) : plus chargés, et moins lisibles que des signes géométriques à petite taille.
- **Une bande Arrivée qui répète les tuiles après traitement** : elle doublait la bande Départ et ne vérifiait rien.

## Amendement du 2026-12-15 : console en terminal, indices repliables (#136)

À la demande du propriétaire, la console quitte la colonne de droite et s'accroche sous l'éditeur, comme le terminal d'un éditeur de code : fond sombre, hauteur réglable par le joueur (poignée à la souris et au clavier, hauteur gardée). C'est la seule surface sombre de l'écran ; le reste garde le papier clair. « Attendu » reste dans la colonne de droite, à côté de la console. Les indices payés deviennent repliables : celui qu'on vient de payer s'ouvre, tous sont repliés à l'arrivée, rouvrir ne coûte rien. `DESIGN.md` et `12-ecran-de-jeu.md` sont alignés.
