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
  channel: "#5478bc"
  act-plot: "#2b59c3"
  act-wash: "#e6edfa"
  rail-text: "#c3ccd7"
  rail-text-off: "#8592a3"
  p-oil: "#30334a"
  p-metals: "#c8612b"
  p-plastics: "#f38cc9"
  p-solvents: "#b66cf4"
  p-forever: "#c4f9ef"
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
  station-name:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "13px"
    fontWeight: 600
  plan-label:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "11px"
    fontWeight: 400
  token-text:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "10.5px"
    fontWeight: 600
  pixel-score:
    fontFamily: "Silkscreen, JetBrains Mono, monospace"
    fontSize: "28px"
    fontWeight: 400
    lineHeight: 1
  pixel-count:
    fontFamily: "Silkscreen, JetBrains Mono, monospace"
    fontSize: "13px"
    fontWeight: 400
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
  plot-tile:
    textColor: "{colors.ink}"
    typography: "{typography.code}"
    width: "92px"
  side-panel:
    backgroundColor: "{colors.paper}"
    rounded: "0px"
    padding: "14px 20px 16px"
  workspace-tabs:
    backgroundColor: "{colors.wash}"
    height: "44px"
  level-item:
    textColor: "{colors.ink}"
    rounded: "0px"
    padding: "7px 14px"
    height: "38px"
  level-item-current:
    backgroundColor: "{colors.act-wash}"
  act-rail:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.rail-text}"
    width: "56px"
  stamp:
    textColor: "{colors.treated-deep}"
    size: "118px"
  flow-station:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    size: "40px"
  flow-token:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.token-text}"
    height: "24px"
  flow-controls:
    backgroundColor: "{colors.wash}"
    rounded: "{rounded.pill}"
    padding: "4px"
  flow-control:
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    size: "32px"
  flow-control-hover:
    backgroundColor: "{colors.hair2}"
---

# Design System: Zero Emit

Relevé sur l'écran de niveau construit (`packages/game/src`, acte 1), captures de `packages/game/.impeccable/review/`. Le brief confirmé est `docs/12-ecran-de-jeu.md` ; le contexte produit est dans `PRODUCT.md`.

## Overview

**Creative North Star: "Le tableau de bord de la parcelle"**

Le code du joueur est le héros ; les données de la parcelle sont posées à côté, sous forme de vraies tuiles. L'écran refuse l'IDE à onglets (consignes, code, sortie dans des onglets séparés). La console est la seule surface sombre : un panneau de terminal sous l'éditeur, comme dans un éditeur de code (demande du propriétaire, #136). Fond gris froid, panneaux de papier blanc, rail d'encre à gauche. Une seule couleur d'action, le vert de Lancer et des états certifiés ; une teinte par échelle de l'histoire, portée par le numéro d'acte.

Aujourd'hui, le terrain est une teinte derrière une tuile. L'ADR 0021 fait passer la parcelle en blocs isométriques (tuiles en bloc, terrains dessinés, décor discret, polluants reconnaissables à leur forme), et l'ADR 0025 les illustre en haute définition, dans le style du pack Disgusting ; ce document sera refait quand la parcelle sera construite. Rien de Terra Nil (images, paysage peint continu ou qui reverdit, machines, biomes et animaux à réintroduire). Les polluants sont des cases, chacune avec sa couleur et son motif. Les données se dessinent en style 16 bits (ADR 0020) : le plan de la parcelle, plateau d'encre, cases en relief, motifs en pixels qui bougent par paliers, score de pollution à faire tomber. Le mouvement est rare. Les lignes de console se posent et le tampon marque la certification. Le départ du drone reste dans le briefing de 4.3.

**Key Characteristics:**
- Clair uniquement (`color-scheme: light`), bureau uniquement (1100px minimum).
- Jost pour la voix de l'interface ; JetBrains Mono pour le code, les identifiants de tuile et les nombres.
- Boutons en pilule, tuiles posées sur un plateau d'encre, séparateurs en filet, pas de carte dans une carte.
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
- **Fond** (#edf1f4, `--ground`) : le sol gris froid du bureau.
- **Papier** (#ffffff, `--paper`) : tête, liste, éditeur, panneaux.
- **Encre** (#1b2330, `--ink`) : texte, rail, contour des pilules, plateau de la parcelle. **Encre 2** (#4a5566) : texte secondaire. **Sourdine** (#5f6b78) : méta, coûts, états verrouillés.
- **Filet** (#d5dce3, `--hair`) et **filet clair** (#e6ebf0, `--hair2`) : séparateurs. **Lavis** (#f5f7f9, `--wash`) : survol des pilules et des niveaux, fond du code en ligne. **Sélection** (#cfe0f7).
- Sur le rail d'encre : texte #c3ccd7, actes non ouverts #8592a3.

### Polluants et terrains
Polluants (glossaire de `docs/02-univers.md`), couleurs du catalogue de BiomeRenderer, les mêmes sur le plan et dans le Flux (décision du 2026-12-14, #67), sauf les métaux en rouille (ADR 0025, amendement du 2026-12-14) : hydrocarbures `oil` #30334a, métaux `metals` rouille #c8612b, microplastiques `plastics` #f38cc9, solvants `solvents` #b66cf4, polluants éternels `forever` #c4f9ef. Dans un motif en pixels, la couleur est le fond, et les pixels une teinte sombre de la même famille (#7fc8b8 reflet irisé sur les hydrocarbures, #4a1d0c, #8e2f6c, #4b1f78, #1f7a72) : chaque motif garde une partie à 3:1 contre le papier, et 3:1 entre ses deux teintes. Terrains, teinte de fond d'une tuile : `sand` #f3e7c4, `clay` #e7cdb6, `rock` #d9dee0, `marsh` #cfe5db, `urban` #e1e5ec.

Plan isométrique (ADR 0021, brief `docs/13-parcelle-isometrique.md`, maquette #66) : les taches viennent du catalogue de BiomeRenderer, avec les mêmes couleurs que les jetons ci-dessus. La forme de la tache dit le polluant ; la couleur ne le dit jamais seule.

### Named Rules
**The One Action Colour Rule.** Le vert ne sert qu'à l'action principale et à ce qui est traité ou certifié. Rien de décoratif n'est vert.

**The Act Hue Rule.** La teinte d'acte se lit via `--act` uniquement ; un nouvel acte change la valeur de `--act`, jamais les composants. Seule `act-plot` existe aujourd'hui ; les teintes des autres échelles ne sont pas encore fixées.

**The Pattern Twin Rule.** Une couleur de polluant n'apparaît jamais seule : on la peint toujours avec son motif en pixels (`pollutantFill`, `url(#pxs-<polluant>)`, motifs fixes définis une fois dans `Patterns.svelte`, pour la légende, les jetons et la fiche). Les cases du plan prennent leurs jumeaux vivants (`pxl-<polluant>`, `DepartureBand.svelte`), même fond, mêmes pixels, qui bougent par paliers.

**The Act Line Rule.** Les liens de la bande Flux sont tracés en bleu (`--channel`), jamais en vert : un lien transporte, il ne certifie rien.

## Typography

**Interface :** Jost Variable (`@fontsource-variable/jost`), repli `system-ui`. Géométrique et calme, chiffres tabulaires sur tout le corps.
**Code et nombres :** JetBrains Mono 400 et 600 (`@fontsource/jetbrains-mono`), repli `ui-monospace`. Réservée au code, aux identifiants de tuile, aux numéros de niveau et d'acte, aux scores et aux coûts.
**Pixel (16 bits, ADR 0020, nombres du plan de la parcelle seulement) :** Silkscreen 400 (`@fontsource/silkscreen`, latin, licence OFL), variable `--font-pixel`. Pour le score de pollution (28px), les totaux des tuiles (13px) et les lettres de zone (14px), jamais pour un texte. Pixelify Sans a été écartée : son 5 se lit S et son B se lit G.

### Hierarchy
- **Numéro de niveau** (Mono 600, 30px, 1, -0.02em) : en tête, couleur de l'acte. Le tampon reprend le numéro en Mono 600 22px.
- **Titre** (600, 20px, 1.2) : titre de l'acte dans la liste, titre du succès.
- **Objectif** (500, 17px, 1.35, 75ch max) : la phrase d'objectif en tête.
- **Corps** (400, 15px, 1.5) : briefing (1.6, 68ch max), boutons.
- **Titre de panneau** (600, 14px) : Briefing, La parcelle, Indices, Console. Les deux titres Sortie attendue et Vérifications passent à 17px. Noms de niveaux en 14px.
- **Méta** (13px, sourdine) : compteurs, états, coûts ; 12px pour terrains et légende.
- **Code** (Mono 14px dans l'éditeur ; console et lignes attendues Mono 13px/22px).

- **Données du plan** (Mono, dans le SVG de la bande Flux seulement) : nom de station 600 13px ; appel sous le nom, nom de lien (500), compte `+n` (600) et « n → console » en 11px ; texte des jetons 600 10.5px.

**The Plan Data Exception Rule.** Le plancher de 12px vaut partout sauf pour les données dessinées dans le plan du Flux : 11px pour les étiquettes en Mono, 10.5px pour le texte d'un jeton. Ces tailles restent dans le SVG (qui ne descend pas sous 80 % de sa taille et défile au-delà) ; aucun texte HTML ne les reprend, et la valeur complète d'un jeton se lit dans sa fiche en Mono 12px.

Seule capitale de l'interface : le mot « certifiée » du tampon (600, 13px, 0.14em). Elle appartient au tampon et ne se réutilise pas en titre.

## Layout

Écran plein sans défilement de page. La grille `56px 232px minmax(0, 1fr)` réunit le rail, la liste et le bureau. La tête fait au moins 84px sur grand écran et descend à 72px sur bureau court. Les actions passent sur deux lignes quand la place manque. Le volet droit prend 32 % de la fenêtre entre 368 et 560px. L’éditeur utilise toute la largeur restante.

Avec la bande Flux, la colonne gauche devient une pile de deux surfaces jointives séparées par un filet de 1px : Flux au-dessus, code dessous, en `32fr / 68fr` avec des minimums de 180 et 358px. Sur un bureau court, le plan peut descendre à 154px pour garder 200px de code et 96px de console. Le lancement conserve cette répartition. « Agrandir le flux » passe à `60fr / 40fr` (minimums de 240 et 258px) et le corps à `minmax(0, 2fr) minmax(360px, 1fr)` : le flux prend aussi de la largeur à la colonne droite. Les deux bascules glissent en 0.45s `--ease-out`. Le plan SVG s'ajuste à la largeur de la bande, jamais au-dessus de sa taille réelle ni sous 80 % ; au-delà, la scène défile.

La barre du fichier et celle des onglets mesurent 44px. Le fichier et l’onglet sélectionnés utilisent le même repère supérieur à la teinte de l’acte. Le volet de droite garde ses quatre onglets en place tandis que le contenu défile. « Mission » ouvre le récit illustré. « Résultats » regroupe les attendus, les vérifications, les diagnostics et le bilan. « Parcelle » réunit le rendu HD et le relevé accessible. « Aide » donne accès aux liens et aux indices. Le changement de vue conserve les défilements, le code et la position du rejeu. Le lancement affiche les résultats dans le volet, même s’il est replié. La demande d’indice rend l’aide visible. Un autre niveau rouvre la mission.

Sous 1100px, l'écran est remplacé par un avis plein écran sur fond d'encre (« bureau seulement »). Comme un zoom réduit aussi la largeur, l'avis propose « Continuer quand même » (pilule de papier pleine, anneau de focus blanc) : la grille garde alors 1100 × 600px au minimum et la page défile. Le choix dure le temps de la session (WCAG 1.4.4).

## Elevation & Depth

Plat, par superposition tonale : fond, papier, lavis. Trois ombres seulement, toutes fonctionnelles :
- `--shadow-pop` (`0 10px 30px rgb(27 35 48 / 0.14), 0 2px 6px rgb(27 35 48 / 0.08)`) : la fiche de détail d'une tuile, et la fiche d'un jeton du Flux (même contenu de tuile, `TileDetail.svelte`).
- Relief des tuiles du plan (16 bits) : biseau intérieur de 2px, clair en haut à gauche (`rgb(255 255 255 / 0.55)`), sombre en bas à droite (`rgb(27 35 48 / 0.14)`) ; les cases de pollution ont le même biseau sur 1px, les cases vides sont en creux. Au survol, la tuile monte de 2px sur une ombre d'encre de 2px, par paliers (`steps(2)`). Allumée, elle monte de 4px, avec un anneau d'encre de 3px et une ombre pleine de 7px.
- Bouton de langue actif (`0 1px 3px rgb(27 35 48 / 0.16)`).

**The Lift Means Named Rule.** Une tuile ne quitte vraiment le plateau (4px, anneau d'encre) que parce qu'une ligne de console la nomme ; le survol ne la fait monter que d'un cran ; aucune ombre au repos.

## Shapes

Pilules pour les actions principales et le sélecteur de langue. Boutons compacts de rayon 5px dans les barres du fichier et du Flux. Angles droits pour les onglets et la liste des niveaux. Tuiles du plan à coins droits, jetons du Flux à coins en escalier, code en ligne à rayon 4px. Cercle pour les actes du rail, les marques de vérification et le tampon.

Icônes dessinées à la main (`Icon.svelte`) : grille 16px, trait 1.75, extrémités rondes (check, cross, play, lock, reset, hint, arrow, dot ; pour le Flux : pause, step, end, expand, shrink).

Le plan du Flux a sa propre géométrie : stations rondes, liens épais à bouts ronds, paliers reliés par des diagonales à 45°, jetons de 24px de haut dont la silhouette dit le type de donnée (voir Components).

## Components

**Pilules.** Base : papier, contour encre 1.5px, 40px de haut, 500 15px ; survol en lavis ; désactivée en contour filet et texte sourdine. `go` : vert traité, texte blanc 600, survol et occupé en vert profond, raccourci clavier dans un `kbd` voilé d'encre à 30 % (blanc à 18 % ne donnait que 3,5:1). `quiet` : contour filet, 34px, 14px, survol en contour encre 2. Le bouton Indice porte son coût en Mono sourdine.

**Plan de la parcelle (signature, 16 bits).** `DepartureBand.svelte`. Un plateau : cadre et joints d'encre de 2px, une rangée par zone, sa lettre en Silkscreen 14px gris clair sur l'encre, une colonne par numéro de tuile (92px au plus). Une place sans tuile reste en creux, couleur du fond. Une tuile : fond à la teinte du terrain, coins droits, biseau de 2px ; en haut l'identifiant (Mono 600 13px) et son total (Silkscreen 13px, encre 2) ; au centre la grille de 16 cases de 12px à joints de 2px (1 case = 5 unités), rendue au pixel (`crispEdges`), cases pleines peintes avec le motif vivant et un biseau de 1px, cases vides en creux ; en bas le terrain en 12px. Les motifs vivants bougent par paliers (`calcMode="discrete"`) : hydrocarbures qui suintent, métaux qui avancent, microplastiques qui dérivent, solvants qui ondulent ; les polluants éternels ne bougent pas. Arrêtés hors de la vue et absents en mouvement réduit. En tête du panneau, le score : pollution totale de la parcelle en Silkscreen 28px, « unités de pollution » en 12px dessous, vert foncé à 0. La relecture actualise les valeurs selon les fichiers produits. Certifier une mission de lecture laisse les tuiles intactes. Au survol ou au focus, la fiche (196px, `--shadow-pop`) donne les valeurs exactes. La légende montre les polluants présents avec leurs motifs fixes. Quand la mission utilise un seuil, la consigne au-dessus des tuiles précise la mesure, la règle de tournée ou l’objectif de traitement. Les cases arrondies de la grille ne servent pas à décider du franchissement du seuil.

**Disposition.** Dans l’en-tête, trois rectangles de 22px sur des cibles de 34px représentent la liste des niveaux, la console et le panneau de mission. Leur portion pleine indique le panneau visible. Un contour vide garde sa position quand le panneau est replié. Une erreur ou une réussite reste signalée sur la commande du panneau concerné. Le rail et le Flux restent disponibles. La disposition dure jusqu’au rechargement. L’indice demandé rouvre la mission et le bouton de l’acte courant permet de retrouver la liste.

**Rail et liste.** Rail d'encre de 56px : marque « ZE » en Mono soulignée de vert, actes en cercles de 40px, acte courant plein à la teinte de l'acte ; les actes en chantier ont un cercle pointillé et chaque acte jouable est un bouton (survol : voile blanc à 10 %, anneau de focus blanc, car la teinte d'acte est trop sombre sur l'encre). Liste de 232px : tête d'acte (titre 20px, ligne d'échelle à la teinte de l'acte, compte certifié), puis niveaux défilants de 38px minimum (36px sur bureau court) (numéro Mono, nom, état : check vert, cadenas sourdine). Pied de liste, sous un filet : « Ta progression » (14px, 600), une phrase en sourdine 13px, Exporter et Importer en pilules discrètes de 32px sur deux colonnes égales, puis le sélecteur FR/EN.

**Import de progression.** `<dialog>` modale quand un choix détruit des données (l’import qui remplace) : papier, rayon 10px, `--shadow-pop`, fond voilé d'encre à 32 %. Titre 20px, un tableau de deux lignes entre filets, une explication en encre 2, puis les actions à droite : Annuler sans contour, l'action destructive en pilule à contour, le choix sûr en pilule d'encre pleine, focalisé à l'ouverture. Jamais de vert : ce n'est pas l'action principale du jeu.

**Opérateurs dans l’éditeur.** Désactiver les ligatures et les variantes contextuelles de JetBrains Mono pour que chaque caractère de `->`, `!=` et `<=` reste visible. En cas de débordement horizontal, la commande de retour à la ligne montre aussi le raccourci de la plateforme.

**Focus de l'éditeur.** CodeMirror n'a pas de contour : quand l'éditeur a le focus, la barre du fichier prend un filet de 2px à la teinte d'acte, et le nom `main.nf` passe à cette teinte. Le retour visuel à la ligne, désactivé par défaut, se règle dans la barre du fichier (Alt+Z, Option+Z sur Mac) et le navigateur mémorise ce choix sans modifier le code.

**Recherche et définitions.** La loupe remplace temporairement les commandes de la barre du fichier par le sélecteur Texte, Ligne ou Définition. La hauteur du code reste stable. Ctrl+F (⌘+F sur Mac) recherche dans le fichier actif, Entrée passe au résultat suivant, Maj+Entrée au précédent. La coche garde la sélection. Échap retrouve la position de départ. Ctrl+G vise un numéro de ligne du fichier, indépendamment du retour visuel. F12 suit un appel local ou ouvre le module fourni en lecture seule. La flèche de retour et Alt+← ramènent à l’appel. Les déclarations et les appels se détachent en demi-gras, les sections et les qualificateurs en italique. Les noms dans les commentaires et les commandes entre guillemets gardent leur apparence habituelle.

**Annonces.** Pilules d'encre en bas au centre, empilées (nouvelle version, import fait, autre onglet, stockage refusé), qui se posent avec `settle` ; les annonces passagères partent après 5 s et sont aussi lues par la région `aria-live`. Seule l'annonce de nouvelle version porte une action : un bouton « Recharger » en pilule de papier, à l'intérieur de la pilule d'encre, avec un anneau de focus blanc.

**Console.** Panneau de terminal sous l'éditeur (#136) : fond `--term-bg` #11151b, texte `--term-ink` #e3e8ee, titre et explications en `--term-mute` #9ba6b2, erreurs en `--term-fault` #ff8f86 (tous au-dessus de 4.5:1 sur le fond). Hauteur choisie par le joueur avec une poignée (`role=separator`, souris ou flèches haut et bas, Maj pour un grand pas, Début et Fin, double-clic pour retrouver la hauteur automatique de 29 % du bloc code et console, plafonnée à 220px), gardée dans le navigateur. La console garde au moins 96px et laisse au code 200px, ou 100px quand le joueur agrandit le flux. Lignes Mono 13px/22px qui se posent (`settle`, 0.42s, 28ms de décalage par ligne). Une ligne qui nomme une tuile prend le lavis d'acte au survol et au focus et allume les tuiles du plan. Erreur en rouge clair, lien souligné vers la ligne fautive, puis une explication en Jost 14px. La ligne que `view` imprime pendant une relecture du Flux prend le lavis d'acte et un anneau intérieur d'acte de 1.5px. Sur le fond sombre, lavis et anneau dérivent de `--act` (`color-mix` avec le fond, ou avec du blanc pour l'anneau et le focus), pour que la teinte d'acte reste la seule source.

**Indices.** Chaque indice payé est une ligne repliable : numéro Mono à la teinte d'acte, « Indice n », coût en sourdine, chevron. L'indice qu'on vient de payer s'ouvre déplié ; tous sont repliés à l'arrivée sur le niveau. Replier et rouvrir ne coûte rien et ne se sauvegarde pas.

**Sortie attendue.** Les lignes que le niveau attend (`stdout` ou `view`) sont regroupées sur fond lavé dans l’onglet Résultats, sous le score quand celui-ci est présent. Sous le titre, la source et l'ordre en Jost 13px encre 2 (« Dans la console, dans cet ordre », « Affiché par `view`, dans n'importe quel ordre ») ; à droite, « pas encore lancé » en sourdine, puis le compte « 1/2 justes », vert foncé quand tout est juste, rouge sinon. Chaque ligne : une icône 14px (point sourdine, check vert foncé, croix rouge) et la ligne en Mono 13px/22px, toujours en encre, car la ligne attendue est la cible, jamais la faute. Sous une ligne fausse, « obtenu : » (Jost 13px encre 2) puis la ligne obtenue en Mono encre 2, en retrait suspendu ; le premier caractère qui diffère porte le lavis de faute, le rouge et un soulignement de 2px. Une ligne trop courte finit par une case vide de 1ch soulignée de rouge. Les lignes en trop sont comptées en rouge (« 1 ligne obtenue en trop, à voir dans la console »). Pour un lecteur d'écran, chaque ligne commence par « juste : » ou « fausse : ».

**Vérifications.** Le titre annonce le nombre de critères, puis le compte des réussites. Les titres « Sortie attendue » et « Vérifications » permettent de replier les détails et de conserver les compteurs. Marque ronde 22px : vide en filet, réussie pleine verte avec check, échouée en lavis rouge avec croix ; état écrit à droite (« réussie »).

**Indices.** Numéro Mono à la teinte de l'acte, texte 14px, coût à droite ; filet pointillé entre deux indices ; chaque indice se pose à l'ouverture.

**Tampon « certifiée ».** Le seul moment écrit : cercle de 118px, double anneau vert, incliné de -8°, numéro du niveau et mot en capitales ; il tombe en 0.55s (échelle 1.7 vers 1, flou levé). Sur le lavis traité, à côté du score local et du bouton Niveau suivant.

**Éditeur.** CodeMirror sur papier, 14px, numéros de ligne en gouttière, ligne active #f3f6f9. Coloration : mots-clés #6c3f94 600, chaînes #0d6654, nombres #9a4a00, commentaires #5f6b78 italique, noms en encre, ponctuation en encre 2.

**Documentation.** Dans le briefing, dans Aide et après un essai infructueux, un ou deux liens portent le nom des notions à chercher. Les identifiants gardent la casse du code dans les deux langues. Les liens soulignés ouvrent la section précise dans un autre onglet. Le premier indice propose une piste de lecture. Les deux suivants permettent de continuer hors ligne.

**Relevés de mission.** Le sélecteur au-dessus du code propose uniquement les pièces utiles à l’exercice. La lecture prend la place du code en conservant le brouillon, le Flux, la console et les dimensions de l’éditeur. Les CSV et TSV simples utilisent une table à en-têtes, chiffres tabulaires et traits horizontaux. Le bouton « Texte brut » montre le chemin et le contenu de chaque fichier. Les résultats suivent le lancement et disparaissent à la modification du script.

### Prologue en plein écran

La rivière se découvre au défilement, du dernier lacet de la route jusqu’au bureau de Rachel. Le petit voilier en pixels rappelle les bateaux en liège du premier souvenir. Les sept scènes occupent chacune la fenêtre. La zone sombre suit le côté du texte pour laisser voir le sujet sur l’autre rive. Le décor défile plus lentement que le récit et se fond dans le suivant. Avec la réduction des animations, le décor change directement. Les disques et les lignes du Flux sont réservés aux opérations du jeu.

La molette, le pavé tactile, les flèches et les touches de page permettent de parcourir le récit dans les deux sens. La dernière scène présente la fiche A01 et le départ du camion. Un nouveau geste vers le bas ou le bouton « Commencer » ouvre le jeu. « Reprendre » permet de revenir directement au dernier niveau. Les liens de mission restent directs.

Au premier départ, le pont occupe tout l’écran. Le bateau en liège du premier souvenir glisse sous l’arche et s’immobilise. Le message de Rachel reste lisible jusqu’au clic sur « À toi de jouer » ou à la touche Entrée. Les accès directs et la reprise sautent cette étape. En mouvement réduit, le voilier est à l’arrêt.

Le haut-parleur apparaît près du choix de langue dans le prologue, en haut à droite du départ et au pied du rail des actes en jeu. Cliquer coupe ou rétablit la musique. Le survol ou le focus clavier révèle le titre et le réglage de volume. Chaque acte jouable a sa propre boucle musicale. Le premier geste lance la lecture si le navigateur le permet. La coupure et le volume restent propres à ce navigateur. Aucune information de jeu ne dépend du son.

À la station mobile, le schéma reprend la simulation du niveau 4.1. Les trois étapes décrivent le prélèvement, le tamis et la mesure. Le joueur compare le sable et l’argile au clic ou au clavier. Les noms des opérateurs attendent les niveaux qui les enseignent. Le briefing de 1.1 reprend le poste de travail. Le briefing de 4.2 montre le drone orange à quai, sous le pont des ateliers. À la certification, le PC réapparaît dans le débrief avec A02 à l’écran. Le trait continu remplace la croix, ce qui rend le changement visible sans dépendre de la couleur.

À l’ouverture du briefing de 4.3, le drone quitte le quai et recueille une bouteille entre ses deux coques. Le mouvement dure 3,2 secondes, puis le dessin reste fixe. Le joueur peut le revoir en rouvrant le briefing. En mouvement réduit, la bouteille est déjà dans le panier. La scène occupe la place du panorama existant. La vue Flux reste réservée au code du joueur.

Sous le saule en 8.4, la même coque orange porte une botte jaune. En 8.5, les deux portoirs sur le parapet rappellent les deux groupes de trois prélèvements. Ces deux images sont fixes. Après une tournée complète en 8.5, le bilan repliable sous les vérifications compare l’essai à trois profils, y compris si le budget est dépassé. La durée et le coût simulés sont chiffrés et utilisent des échelles séparées. Toute modification du brouillon masque la comparaison précédente.

### Récit d’acte

Le bandeau de l’acte porte un livre ouvert et « Ouverture ». « Clôture » ou « Épilogue » apparaît après la certification de la dernière mission. Le clic ouvre une fenêtre de papier de 640px avec une vue du lieu, un titre de 24px, un passage du manifeste en 17px (15px sur écran bas), une action et une croix. L’encre du voile laisse voir le jeu. Le mouvement réduit supprime l’entrée animée. Échap ferme la fenêtre. La relecture ramène le focus au bouton qui l’a ouverte.

La première arrivée au début de l’acte présente le récit une fois. Si le joueur vient de terminer le prologue, le texte fait partie de l’écran avec Rachel. Au dernier niveau, la première certification ouvre la conclusion après le rejeu. Le bouton de clôture permet aussi d’y aller directement depuis un rejeu en pause.

### Carte de campagne

Sur ordinateur, le bouton « Carte » dans la liste des niveaux ouvre une fenêtre au-dessus de l’éditeur. Le dessin de la vallée reste fixe. Le tracé de la tournée se lit en pointillés pour les étapes à venir et en trait plein à partir d’une mission certifiée. Les numéros relient chaque étape à son titre dans le carnet de droite. Le point bleu cerclé marque la position actuelle, le cadenas une mission verrouillée et la coche une certification. Les compteurs des actes reflètent les certifications locales. On peut consulter un autre acte sans quitter son niveau.

Le chevron de « La parcelle » regroupe le panorama HD, les tuiles accessibles, la règle de tournée et les stocks. Le nombre de tuiles reste lisible sur une ligne quand le volet est fermé.

### Bande Flux (signature)

Le titre « Flux » replie les deux rendus sur une bande de 36px. Le curseur va alors au dernier événement pour libérer la sortie complète. Rouvrir rend les contrôles du même moteur sans relancer le programme. Flux et parcelle restent indépendants et se rouvrent au rechargement.
Le plan du pipeline du joueur, puis la relecture pas à pas de son lancement (`Flow.svelte`, géométrie dans `packages/game/src/lib/flow.ts`, jetons dans `packages/game/src/lib/token.ts`). Panneau de papier au-dessus de l'éditeur ; tête « Flux » en titre de panneau 14px, méta 13px sourdine (« graine n · pas i/n », compte des pas en Mono), pilule `quiet` « Autre graine » (icône de chemins croisés, infobulle qui dit que l'ordre d'arrivée peut changer) quand la graine peut changer le lancement, puis pilule `quiet` Agrandir le flux / Agrandir le code. « Autre graine » est désactivée pendant un lancement. La barre passe à la ligne quand la colonne est étroite : la méta garde 12rem, les pilules descendent ensemble, alignées à droite.

- **Station :** disque de 20px de rayon, encre, contour de 2.75px, survol en teinte d’acte ; focus clavier en contour d'acte 4px. Nom de l'opérateur en Mono 600 13px et appel en Mono 11px encre 2, tous deux au-dessus de la station. Un anneau d'acte (3.5px) marque la station qui agit ; un anneau de faute (3.5px, fond de faute) marque l'erreur à la fin du lancement. Un clic ou Entrée mène à la ligne dans le code ; une source `fromPath` survolée allume les tuiles que son motif lit. Gardent une colonne d'attente : `join` (un jeton y attend son partenaire), `combine` (un jeton y reste pour s'associer à chaque élément de l'autre channel, jusqu'à la fermeture des deux entrées), `groupTuple`, `collect` et `toList` (un jeton y attend la fin du channel). `mix` a plusieurs entrées mais laisse passer chaque jeton aussitôt. L'appel est coupé à 21 caractères (environ 139 unités en Mono 11px), pour que deux stations voisines ne se touchent pas.
- **Signes,** dessinés en blanc (trait 2.3, bouts ronds) au centre de la station : `of`, `fromPath`, `fromList` et `fromFilePairs` une flèche montante ; `mix` deux traits qui se rejoignent en un ; `filter` un triangle plein pointe en bas ; `map` un cercle, un chevron, un carré plein ; `view` un œil ; `splitCsv` trois traits ; `join` deux anneaux ; `branch` un trait qui se sépare en deux ; `groupTuple` une gerbe, trois traits liés par le haut ; `combine` un carré partagé en quatre ; `collect` et `toList` un bac ouvert qui tient trois points ; `SIEVE` un tamis à trois points, tout autre opérateur un point plein. Sous `view`, « n → console » en Mono 11px sourdine.
- **Liens :** trait de 5px en `--channel` sur une trame de points espacés de 16px, bouts et jonctions ronds, sous tout le reste ; un lien qui monte vers un palier plus haut le rejoint par une diagonale à 45° (plus raide quand la place manque, après 44 unités de palier) ; un lien qui descend vers un palier plus bas tombe à la verticale 36 unités après sa station de départ, puis court à plat jusqu'à sa cible, sous l'appel de celle-ci. Vers une station à plusieurs entrées (`mix`, `join`), un lien venu d'un autre palier garde sa diagonale jusqu'à l'anneau : sa file ne partage jamais l'entrée à plat des autres. Nom du lien en Mono 500 11px encre 2, juste après la station de départ, au-dessus des jetons en file ; quand une station a plusieurs liens sortants (`branch`, channel lu deux fois), le nom d'un lien qui quitte son palier s'écrit à côté de sa descente. Toutes les étiquettes du SVG portent un halo de papier (contour papier 4px peint dessous) qui les garde lisibles là où un lien passe.
- **Plan :** colonnes de 156 unités, couloirs de 176 (116 quand aucune station ne garde de colonne sous elle), marges 84 de côté, 70 en haut pour nom et appel ; une diagonale garde 44 unités de palier pour l'étiquette.
- **Jetons (16 bits, `lib/pixel.ts`) :** copies des valeurs, 24px de haut, contour d’encre 2 à joints en onglet, texte Mono 600 10.5px. Coins et pentes en escalier de 2 unités (coin d'un rectangle : retraits 3 puis 1 ; bout d'une pilule : 7, 4, 2, 1), jamais d'arc ni de diagonale. Relief : bande claire de 2 unités sous le bord haut (`rgb(255 255 255 / 0.55)`), bande sombre au-dessus du bord bas (`rgb(27 35 48 / 0.14)`). Cinq silhouettes : **relevé de tuile** (rectangle en escalier teinté du terrain, identifiant, barre de pollution de 4 unités au pixel : piste en creux, chaque charge peinte avec son motif fixe et un liseré clair, bords arrondis à l'unité ; dans un tuple, document au coin plié en escalier) ; **fiche CSV** (étiquette au bout coupé en escalier, percée d'un trou carré de 4 unités au fond gris, premier champ) ; **tuple** (segments accrochés par un trait de 1.6px, trois au plus puis « … » ; un groupe de fichiers, comme la paire de `fromFilePairs`, tient dans un segment qui dit ce qui les distingue, dans leur ordre : « after·before » ; une liste de valeurs, comme les tuiles d'un groupe, se lit de même, « A01·A03 », mais une liste d'un seul membre garde ses crochets, « [B02] » ; une fiche (meta map) garde sa forme d'étiquette percée, dans un tuple comme seule, et montre sa première valeur, teintée du terrain quand elle nomme une tuile de la parcelle) ; **document** (fichier au coin plié en escalier, nom du fichier) ; **valeur** (pilule au bout en escalier ; teintée du terrain quand la valeur est un nom de terrain). Largeur tirée du texte (6.4 unités par caractère).
- **États des jetons :** « maintenant » (l'élément de l'événement courant) contour d'acte 3 ; focus clavier contour d'acte 3.5 ; écarté opacité 0.55 et contour pointillé (3 2).
- **Colonne sous une station :** légende Jost 12px sourdine « en attente n · écartées n » (en attente d'un partenaire ou de la fin du channel, selon la station) (compte en Mono encre 2), un filet pointillé sourdine (trait 2, `2 5`, opacité 0.55) qui descend de la station dès que la colonne tient un jeton, en attente ou écarté, trois rangées de 28 unités, puis un compte « +n ».
- **Pile :** au bout d'une ligne que personne ne lit, ce qui sort s'empile à droite de la dernière station : les trois derniers jetons, décalés de 4 unités, et « +n » pour ceux qu'on ne dessine pas. La place n'est réservée que s'il y a une pile, et sa largeur suit la plus large valeur qui y arrive dans ce lancement.
- **Fiche d'un jeton :** au survol ou au focus, fiche de papier (filet, rayon 10px, `--shadow-pop`, 280px max) : valeur complète en Mono 12px, place du jeton en 13px encre 2, puis le détail de tuile partagé avec le plan (`TileDetail.svelte` : grille 4 × 4 de cases carrées de 14px aux motifs en pixels, valeurs exactes). Le jeton allume aussi les tuiles du plan que son texte nomme, comme une ligne de console.
- **Commandes :** une pilule de lavis (filet clair, padding 4px) qui tient des boutons ronds de 32px à icône (lecture/pause, pas suivant, fin, rejouer), survol en filet clair, désactivés en `color-mix(in srgb, var(--mute) 55%, var(--paper))` ; puis la bascule de vitesse « ×1 / ×3 » en Mono 600 12px. À droite, la phrase du pas en 14px encre 2, code en puces (lavis, filet clair, rayon 4px) ; en rouge de faute quand le pas est une erreur. Avant tout lancement, la bande montre le plan seul, sans commandes.
- **Mouvement :** les jetons glissent par une transition de `transform` à 0.85 fois la cadence du pas (`--step`, 460ms pour une livraison à ×1, divisé par la vitesse), en `--ease-out`. Un nouveau jeton sort de sa station (360ms au plus, `cubicOut`, opacité qui monte) ; un jeton consommé s'efface en 140ms. Mouvement réduit : aucune transition, et la relecture démarre en pause.

**Pas encore dessinés :** channel de valeur, modules de process (postes et bidons de la maquette `docs/maquettes/ecran-flux.html`). Aujourd'hui ils tomberaient sur le point générique ; ils seront fixés ici quand un niveau les amènera.

## Do's and Don'ts

### Do:
- **Do** poser chaque nouveau panneau en papier sur le fond (#edf1f4), séparé par 8px de fond.
- **Do** utiliser `.pill`, `.pill.go` ou `.pill.quiet` pour tout bouton.
- **Do** peindre les polluants avec `pollutantFill()` (couleur et motif) et écrire leur nom dans une légende.
- **Do** mettre code, identifiants de tuile, numéros et scores en JetBrains Mono, et tout le reste en Jost.
- **Do** passer par `var(--act)` pour la teinte d'acte et par `:focus-visible` (anneau 3px `--act`, décalage 2px) pour le focus.
- **Do** doubler chaque état de couleur d'une icône et d'un mot.
- **Do** neutraliser animations et transitions sous `prefers-reduced-motion` (le tampon apparaît sans mouvement).
- **Do** dessiner un jeton du Flux comme une copie de la donnée (son texte en Mono, sa silhouette selon le type, sa teinte de terrain et sa barre à motifs pour une tuile).
- **Do** poser un halo de papier sous toute étiquette du SVG du Flux.
- **Do** montrer la ligne de console que `view` imprime par le lavis d'acte et l'anneau intérieur d'acte 1.5px.

### Don't:
- **Don't** utiliser le vert (#12806a) ailleurs que pour l'action principale et les états traités ou certifiés.
- **Don't** construire d'onglets consignes/code/sortie, ni assombrir autre chose que la console (#136).
- **Don't** placer un paysage sous les données du Flux ou des fiches. Le prologue et le briefing ouvert ont leurs propres panoramas, distincts des tuiles de la parcelle (ADR 0021).
- **Don't** mettre une carte dans une carte, ni d'ombre au repos.
- **Don't** ajouter de surtitre en capitales au-dessus d'un titre ; les capitales appartiennent au seul tampon.
- **Don't** utiliser une police d'icônes ou des glyphes comme icônes : icônes SVG de `Icon.svelte`.
- **Don't** tracer en vert les liens, stations ou jetons du Flux.
- **Don't** faire d'un jeton un pictogramme : un jeton est une copie de la donnée, jamais une icône qui la représente.
- **Don't** descendre sous 12px hors du SVG du Flux ; 11px et 10.5px y restent l'exception des données du plan.
- **Don't** inventer un signe de station : un opérateur sans signe fixé ici prend le point.

### Aperçu local avec les moteurs graphiques

Le rendu HD partage la colonne de mission avec les données des tuiles. Ces dernières restent consultables au clavier. La molette fait défiler la colonne et Alt + molette zoome sur le terrain. Le Flux conserve le dessin SVG et propose la vue détaillée de FlowRenderer sur le même pas de lecture. Dans une bande basse, le graphe occupe la hauteur disponible et le détail de la transition se lit en faisant défiler la bande. La sélection du moteur ne redimensionne pas l’éditeur.
