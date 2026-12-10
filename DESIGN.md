---
name: Zero Emit
description: Apprendre Nextflow en dépolluant une carte en tuiles ; écran de niveau en tableau de bord de données.
colors:
  ground: "#edf1f4"
  paper: "#ffffff"
  ink: "#1b2330"
  ink2: "#4a5566"
  mute: "#5f6b78"
  hair: "#d5dce3"
  hair2: "#e6ebf0"
  wash: "#f5f7f9"
  select: "#cfe0f7"
  treated: "#12806a"
  treated-deep: "#0d6654"
  treated-wash: "#e3f2ee"
  fault: "#b3261e"
  fault-wash: "#fbeceb"
  act-plot: "#2b59c3"
  act-wash: "#e6edfa"
  rail-text: "#c3ccd7"
  rail-text-off: "#8592a3"
  p-oil: "#2a2623"
  p-metals: "#7b4fa0"
  p-plastics: "#2f6fb5"
  p-solvents: "#e2b21c"
  p-forever: "#c8372d"
  t-sand: "#f3e7c4"
  t-clay: "#e7cdb6"
  t-rock: "#d9dee0"
  t-marsh: "#cfe5db"
  t-urban: "#e1e5ec"
typography:
  level-number:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "30px"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Jost Variable, Jost, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: 1.2
  goal:
    fontFamily: "Jost Variable, Jost, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 500
    lineHeight: 1.35
  body:
    fontFamily: "Jost Variable, Jost, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "\"tnum\" 1"
  panel-heading:
    fontFamily: "Jost Variable, Jost, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
  meta:
    fontFamily: "Jost Variable, Jost, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
  code:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "14px"
    fontWeight: 400
  console:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: "22px"
rounded:
  code: "4px"
  chip: "8px"
  panel: "10px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  panel-y: "14px"
  panel-x: "20px"
  lg: "24px"
components:
  button-pill:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0 18px"
    height: "40px"
  button-pill-hover:
    backgroundColor: "{colors.wash}"
  button-go:
    backgroundColor: "{colors.treated}"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
    padding: "0 18px"
    height: "40px"
  button-go-hover:
    backgroundColor: "{colors.treated-deep}"
  button-quiet:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0 14px"
    height: "34px"
  tile-chip:
    textColor: "{colors.ink}"
    typography: "{typography.code}"
    rounded: "{rounded.chip}"
    padding: "8px 10px 9px"
  side-panel:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.panel}"
    padding: "14px 20px 16px"
  level-item:
    textColor: "{colors.ink}"
    rounded: "{rounded.chip}"
    padding: "8px 10px"
    height: "44px"
  level-item-current:
    backgroundColor: "{colors.act-wash}"
  act-rail:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.rail-text}"
    width: "72px"
  stamp:
    textColor: "{colors.treated-deep}"
    size: "118px"
---

# Design System: Zero Emit

Relevé sur l'écran de niveau construit (`packages/game/src`, acte 1), captures de `packages/game/.impeccable/review/`. Le brief confirmé est `docs/12-ecran-de-jeu.md` ; le contexte produit est dans `PRODUCT.md`.

## Overview

**Creative North Star: "Le tableau de bord de la parcelle"**

Le code du joueur est le héros ; les données de la parcelle sont posées à côté, sous forme de vraies tuiles. L'écran refuse l'IDE à onglets (consignes, code, sortie dans des onglets séparés) et la console sombre de hacker. Fond gris froid, panneaux de papier blanc, rail d'encre à gauche. Une seule couleur d'action, le vert de Lancer et des états certifiés ; une teinte par échelle de l'histoire, portée par le numéro d'acte.

Le terrain reste une donnée : une teinte derrière une puce, jamais un paysage peint (pas d'esthétique Terra Nil). Les polluants sont des barres fines, chacune avec sa couleur et son motif. Le mouvement est rare : les lignes de console se posent, et un seul moment est écrit, le tampon « certifiée ».

**Key Characteristics:**
- Clair uniquement (`color-scheme: light`), bureau uniquement (1100px minimum).
- Jost pour la voix de l'interface ; JetBrains Mono pour le code, les identifiants de tuile et les nombres.
- Boutons en pilule, puces de tuile à contour d'encre, séparateurs en filet, pas de carte dans une carte.
- La couleur n'est jamais seule : motif par polluant, icône et mot pour chaque état de vérification.

## Colors

Une palette froide et sourde où trois couleurs seulement prennent la parole : le vert d'action, le rouge de faute et la teinte de l'acte.

### Primary
- **Vert traité** (#12806a, `--treated`) : bouton Lancer, Niveau suivant, vérification réussie, niveau certifié, liseré de la marque. Aussi `accent-color`.
- **Vert traité profond** (#0d6654, `--treated-deep`) : survol et état occupé du bouton vert, texte du tampon et du titre de succès, chaînes dans l'éditeur.
- **Lavis traité** (#e3f2ee, `--treated-wash`) : fond du panneau de succès.

### Secondary
- **Bleu de la parcelle** (#2b59c3, `--act-plot`, exposé sous `--act`) : teinte de l'échelle « parcelle » (acte 1). Numéro du niveau, numéro des indices, acte courant du rail, liens, anneau de focus.
- **Lavis d'acte** (#e6edfa, `--act-wash`) : niveau courant dans la liste, ligne de console survolée, crochet apparié dans l'éditeur.

### Tertiary
- **Rouge de faute** (#b3261e, `--fault`) et **lavis de faute** (#fbeceb) : vérification échouée, ligne manquante, erreur de console et son lien vers la ligne fautive.

### Neutral
- **Fond** (#edf1f4, `--ground`) : le sol gris froid ; sépare les panneaux de la colonne droite.
- **Papier** (#ffffff, `--paper`) : tête, liste, éditeur, panneaux.
- **Encre** (#1b2330, `--ink`) : texte, rail, contour des pilules et des puces. **Encre 2** (#4a5566) : texte secondaire. **Sourdine** (#5f6b78) : méta, coûts, états verrouillés.
- **Filet** (#d5dce3, `--hair`) et **filet clair** (#e6ebf0, `--hair2`) : séparateurs. **Lavis** (#f5f7f9, `--wash`) : survol des pilules et des niveaux, fond du code en ligne. **Sélection** (#cfe0f7).
- Sur le rail d'encre : texte #c3ccd7, actes non ouverts #8592a3.

### Polluants et terrains
Polluants (glossaire de `docs/02-univers.md`) : hydrocarbures `oil` #2a2623, métaux `metals` #7b4fa0, plastiques `plastics` #2f6fb5, solvants `solvents` #e2b21c, polluants éternels `forever` #c8372d. Terrains, teinte de fond d'une puce : `sand` #f3e7c4, `clay` #e7cdb6, `rock` #d9dee0, `marsh` #cfe5db, `urban` #e1e5ec.

### Named Rules
**The One Action Colour Rule.** Le vert ne sert qu'à l'action principale et à ce qui est traité ou certifié. Rien de décoratif n'est vert.

**The Act Hue Rule.** La teinte d'acte se lit via `--act` uniquement ; un nouvel acte change la valeur de `--act`, jamais les composants. Seule `act-plot` existe aujourd'hui ; les teintes des autres échelles ne sont pas encore fixées.

**The Pattern Twin Rule.** Une couleur de polluant n'apparaît jamais seule : on la peint toujours avec son motif (`url(#pat-<polluant>)`, `Patterns.svelte`).

## Typography

**Interface :** Jost Variable (`@fontsource-variable/jost`), repli `system-ui`. Géométrique et calme, chiffres tabulaires sur tout le corps.
**Code et nombres :** JetBrains Mono 400 et 600 (`@fontsource/jetbrains-mono`), repli `ui-monospace`. Réservée au code, aux identifiants de tuile, aux numéros de niveau et d'acte, aux scores et aux coûts.

### Hierarchy
- **Numéro de niveau** (Mono 600, 30px, 1, -0.02em) : en tête, couleur de l'acte. Le tampon reprend le numéro en Mono 600 22px.
- **Titre** (600, 20px, 1.2) : titre de l'acte dans la liste, titre du succès.
- **Objectif** (500, 17px, 1.35, 75ch max) : la phrase d'objectif en tête.
- **Corps** (400, 15px, 1.5) : briefing (1.6, 68ch max), boutons.
- **Titre de panneau** (600, 14px) : Briefing, La parcelle, Indices, Console, Vérifications. Noms de niveaux en 14px.
- **Méta** (13px, sourdine) : compteurs, états, coûts ; 12px pour terrains et légende.
- **Code** (Mono 14px dans l'éditeur ; console Mono 13px/22px ; attendus Mono 13px/21px).

Seule capitale de l'interface : le mot « certifiée » du tampon (600, 13px, 0.14em). Elle appartient au tampon et ne se réutilise pas en titre.

## Layout

Écran plein, sans défilement de page, grille `72px 240px minmax(0, 1fr)` : rail d'actes, liste des niveaux de l'acte, puis tête et corps. Tête de 84px minimum (padding 12px 24px 12px 28px). Corps en `minmax(0, 3fr) minmax(360px, 2fr)` : éditeur à gauche (environ 60 %), colonne de panneaux à droite qui défile seule.

Colonne droite : panneaux de papier empilés sur le fond, séparés par 8px de fond et non par des filets ; ordre succès (quand il existe), briefing, parcelle, indices, console, vérifications. Rythme interne : padding de panneau 14px 20px, écarts de 8 et 12px.

Sous 1100px, l'écran est remplacé par un avis plein écran sur fond d'encre (« bureau seulement ») au lieu d'une grille qui défile de côté.

## Elevation & Depth

Plat, par superposition tonale : fond, papier, lavis. Trois ombres seulement, toutes fonctionnelles :
- `--shadow-pop` (`0 10px 30px rgb(27 35 48 / 0.14), 0 2px 6px rgb(27 35 48 / 0.08)`) : la fiche de détail d'une tuile.
- Puce allumée (`0 6px 14px rgb(27 35 48 / 0.18)`, levée de 2px) : quand une ligne de console nomme la tuile.
- Bouton de langue actif (`0 1px 3px rgb(27 35 48 / 0.16)`).

**The Lift Means Named Rule.** Une puce ne se soulève que parce qu'une ligne de console la nomme ; aucune ombre au repos.

## Shapes

Pilule (999px) pour tous les boutons, le sélecteur de langue et les annonces. 10px (`--radius`) pour les panneaux de la colonne droite, arrondis à droite seulement (`0 10px 10px 0`) car ils touchent l'éditeur. 8px pour les puces et les entrées de la liste. 4px pour le code en ligne et les lignes de console. Cercle pour les actes du rail, les marques de vérification (22px) et le tampon (118px). Contours en encre 1.5px sur les pilules et les puces ; filets de 1px ailleurs.

Icônes dessinées à la main (`Icon.svelte`) : grille 16px, trait 1.75, extrémités rondes (check, cross, play, lock, reset, hint, arrow, dot).

## Components

**Pilules.** La seule forme de bouton. Base : papier, contour encre 1.5px, 40px de haut, 500 15px ; survol en lavis ; désactivée en contour filet et texte sourdine. `go` : vert traité, texte blanc 600, survol et occupé en vert profond, raccourci clavier dans un `kbd` blanc à 18 %. `quiet` : contour filet, 34px, 14px, survol en contour encre 2. Le bouton Indice porte son coût en Mono sourdine.

**Puce de tuile (signature).** Identifiant Mono 600 14px, terrain en 12px, barre de pollution de 8px peinte avec les motifs ; fond à la teinte du terrain, contour encre 1.5px, rayon 8px, grille `auto-fill, minmax(112px, 1fr)`. Au survol ou au focus, une fiche (196px, `--shadow-pop`) montre la grille de 16 cases (14px, 1 case = 5 unités) et les valeurs exactes. Allumée par une ligne de console : levée, contour d'encre 3px, ombre. Une légende des polluants présents suit la bande.

**Rail et liste.** Rail d'encre de 72px : marque « ZE » en Mono soulignée de vert, actes en cercles de 40px, acte courant plein à la teinte de l'acte, sélecteur FR/EN en bas. Liste de 240px : tête d'acte (titre 20px, ligne d'échelle à la teinte de l'acte, compte certifié), puis niveaux de 44px minimum (numéro Mono, nom, état : check vert, cadenas sourdine).

**Console.** Lignes Mono 13px/22px qui se posent (`settle`, 0.42s, 28ms de décalage par ligne). Une ligne qui nomme une tuile prend le lavis d'acte au survol et au focus et allume les puces. Erreur en rouge, lien souligné vers la ligne fautive, puis une explication en Jost 14px.

**Vérifications.** Marque ronde 22px : vide en filet, réussie pleine verte avec check, échouée en lavis rouge avec croix ; état écrit à droite (« réussie »). Attendus en Mono, ligne manquante en rouge.

**Indices.** Numéro Mono à la teinte de l'acte, texte 14px, coût à droite ; filet pointillé entre deux indices ; chaque indice se pose à l'ouverture.

**Tampon « certifiée ».** Le seul moment écrit : cercle de 118px, double anneau vert, incliné de -8°, numéro du niveau et mot en capitales ; il tombe en 0.55s (échelle 1.7 vers 1, flou levé). Sur le lavis traité, à côté du score local et du bouton Niveau suivant.

**Éditeur.** CodeMirror sur papier, 14px, numéros de ligne en gouttière, ligne active #f3f6f9. Coloration : mots-clés #6c3f94 600, chaînes #0d6654, nombres #9a4a00, commentaires #5f6b78 italique, noms en encre, ponctuation en encre 2.

### Flux (actes 2 et suivants) : prototype, non construit
La maquette `docs/maquettes/ecran-flux.html` montre stations rondes à signes géométriques, jetons, modules de process à postes et bidons ; elle sert de référence, pas de règle. Le tableau des signes est dans `docs/12-ecran-de-jeu.md`, section 4. **Pas encore dessinés** : `map`, `groupTuple`, `combine`, `collect`/`toList`, channel de valeur, tuple. Ne pas les inventer : ils seront fixés ici quand le flux sera construit.

## Do's and Don'ts

### Do:
- **Do** poser chaque nouveau panneau en papier sur le fond (#edf1f4), séparé par 8px de fond.
- **Do** utiliser `.pill`, `.pill.go` ou `.pill.quiet` pour tout bouton.
- **Do** peindre les polluants avec `pollutantFill()` (couleur et motif) et écrire leur nom dans une légende.
- **Do** mettre code, identifiants de tuile, numéros et scores en JetBrains Mono, et tout le reste en Jost.
- **Do** passer par `var(--act)` pour la teinte d'acte et par `:focus-visible` (anneau 3px `--act`, décalage 2px) pour le focus.
- **Do** doubler chaque état de couleur d'une icône et d'un mot.
- **Do** neutraliser animations et transitions sous `prefers-reduced-motion` (le tampon apparaît sans mouvement).

### Don't:
- **Don't** utiliser le vert (#12806a) ailleurs que pour l'action principale et les états traités ou certifiés.
- **Don't** construire d'onglets consignes/code/sortie ni de thème sombre de console.
- **Don't** dessiner de paysage : le terrain est une teinte de fond, rien de plus.
- **Don't** mettre une carte dans une carte, ni d'ombre au repos.
- **Don't** ajouter de surtitre en capitales au-dessus d'un titre ; les capitales appartiennent au seul tampon.
- **Don't** utiliser une police d'icônes ou des glyphes comme icônes : icônes SVG de `Icon.svelte`.
