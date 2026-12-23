# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Monorepo pnpm, TypeScript strict (`docs/08-stack-licences.md`). Le jeu navigateur est un site statique (GitHub Pages, hors ligne), éditeur CodeMirror 6, visualisation en SVG ou Canvas pilotée par le modèle, sans moteur de jeu. Framework : Vite + Svelte 5 (ADR 0003).

## Users

- **Joueur type** : connaît bash et un peu de Python ou de R ; ne connaît ni Nextflow, ni Groovy, ni les ordonnanceurs HPC, ni le cloud. Il veut devenir autonome sur Nextflow, en jouant.
- **Premier utilisateur** : un bio-informaticien qui rejoint une équipe et doit vite être autonome sur Nextflow.
- **Cible ensuite** : toute personne qui veut apprendre l'orchestration de workflows, quelle que soit sa discipline. Aucune connaissance en biologie n'est demandée.
- **Joueurs qui optimisent leurs tournées** — Ils comparent le coût, la durée simulée, la dépollution et les résidus de plusieurs stratégies.
- **Auteurs de packs** : des équipes qui écrivent leurs propres niveaux (par exemple sur leur gabarit de pipeline), chargés avec `--pack`.

## Product Purpose

Zero Emit est un jeu open source pour apprendre Nextflow en aidant Rachel à dépolluer la vallée. Le joueur découvre comment les relevés du drone et du laboratoire arrivent aux stations. À la fin de la [campagne v1](docs/adr/0035-campagne-navigateur.md), il sait lire un pipeline, relier des processus et retrouver les mesures qui expliquent un rejet en amont du pont. Le jeu complète la formation officielle Hello Nextflow.

Pendant la bêta publique de la campagne, observer un débutant sans connaissances en biologie terminer l’acte 3 sans aide. Vérifier ensuite qu’il peut expliquer le parcours des reçus du moulin et des analyses du pont.

## Positioning

- **Chaque concept Nextflow naît d'un problème visible sur la carte** : le joueur rencontre le problème, puis apprend le concept qui le résout.
- **Du vrai code, vérifié contre le vrai Nextflow** : le simulateur du navigateur couvre un sous-ensemble de la syntaxe stricte, et chaque solution de référence est rejouée dans le vrai Nextflow (test de conformité). Le mode local lance le vrai Nextflow et nf-test.
- **Le Flux** montre comment une donnée devient une entrée de tâche, puis un résultat utilisable ailleurs. La carte situe les équipes et les effets des traitements.
- **Les défis de la v1** proposent un bilan personnel et trois stratégies de référence. Le score de progression dépend de l’aide utilisée.

## Operating Context

- **Campagne sur ordinateur** — Les 37 missions des actes 1 à 5 et 8 se jouent dans le navigateur, avec éditeur, console, carte, Flux, indices, export et import. La progression reste sur l’appareil.
- **En chantier** — Les actes 6, 7, 9 et 10 restent indiqués dans la navigation. Les exercices externes, Codespaces, les profils de calcul et le cloud sont hors v1. Le moulin mène au centre régional puis à l’épilogue.
- **Un niveau** : un seul objectif vérifié automatiquement, trois indices progressifs, jamais la solution d'emblée, un lien vers la documentation officielle.
- Messages d'erreur : la forme de ceux du vrai Nextflow, suivie d'une phrase d'explication pédagogique.

## Capabilities and Constraints

- Syntaxe stricte de Nextflow (version épinglée dans `.nextflow-version`) ; le simulateur refuse clairement ce qu'il ne sait pas vérifier plutôt que de deviner.
- Un seul format de niveau (YAML) pour le navigateur, la CLI et l'intégration continue ; packs externes chargés avec `--pack`.
- Hasard toujours à graine : un lancement est reproductible.
- Textes du jeu en français et en anglais.
- Données des niveaux synthétiques et minuscules ; aucune donnée réelle (biologique, environnementale, personnelle).
- Rien de propre à une organisation dans le dépôt.
- Terminologie : le glossaire de `docs/02-univers.md` (polluants, stations, résidus, terrains, zones) fait foi ; on le complète, on ne le contredit pas.
- **Classement en développement** — Le [formulaire d’issue GitHub](docs/11-classement.md) est testé hors ligne avec des équipes fictives dans le bilan de 4.8. Le jeu ne transmet aucun code. Activer une compétition publique reste une décision distincte.
- **Non décidé** : une application de bureau autour de la CLI (Tauri ou Electron), envisagée mais pas décidée ; disponibilité du nom sur GitHub et du domaine.

## Brand Commitments

- **Nom** : Zero Emit, jeu sur « zéro émission » et le mot-clé `emit:` (ADR 0007).
- **Ton** : plein d'espoir, un peu d'humour, jamais moralisateur. La pollution est un problème à résoudre, pas un sermon.
- **Personnages** : peu nombreux, humains, au service de l'histoire ; pas d'animal mascotte.
- **Contraintes d'identité** (`docs/02-univers.md`, `docs/01-inspirations.md`) : une parcelle en blocs isométriques illustrés en haute définition (tuiles en bloc, terrains et décor discret, polluants reconnaissables à leur forme ; ADR 0021, ADR 0025) et une interface sobre autour. Ne rien reprendre de Gitvana (monastère, moines, chat juge, chemin de montagne, son personnage, ses images) ni de Terra Nil (ses images, un paysage peint continu ou qui reverdit, son interface, ses machines posées sur le terrain, ses biomes à débloquer et ses animaux à réintroduire). Ne jamais recopier le texte de la formation officielle Nextflow.

## Evidence on Hand

- Le pack dans `levels/` contient 37 missions navigateur et 14 prototypes externes. Le dossier `levels/examples/` illustre le format.
- Conception : `docs/00-vision.md` à `docs/11-classement.md`, décisions dans `docs/adr/`.
- Aucun témoignage, aucun chiffre d'usage, aucun joueur réel à ce jour : ne pas en inventer.

## Product Principles

1. Le problème avant le concept : chaque niveau part de ce que le joueur voit sur la carte.
2. Ne jamais mentir sur Nextflow : ce que le jeu montre, le vrai Nextflow le fait aussi.
3. Un objectif, un retour immédiat : le joueur sait toujours ce qui ne va pas et pourquoi.
4. Le joueur apprend en lisant du vrai code : tests, configuration et messages sont ceux de l'outil réel.
5. Le jeu reste autonome. Aucun code de joueur ne quitte le navigateur. Les essais du classement recalculent les résultats à partir de programmes fictifs.

## Accessibility & Inclusion

- Cible : **WCAG 2.2 AA** pour le jeu navigateur (contrastes, clavier complet pour l'éditeur et la carte, lecteurs d'écran, animations réduites sur demande).
- Palette lisible par les daltoniens : la couleur n'est jamais la seule information (motif ou icône par polluant et par état de tuile).
- Deux langues, français et anglais, sur tous les textes du jeu.
