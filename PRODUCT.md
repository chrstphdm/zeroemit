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
- **Joueurs en compétition** : ceux qui optimisent leurs solutions pour le classement.
- **Auteurs de packs** : des équipes qui écrivent leurs propres niveaux (par exemple sur leur gabarit de pipeline), chargés avec `--pack`.

## Product Purpose

Un jeu open source pour apprendre Nextflow en dépolluant une carte découpée en tuiles. Il fait passer le joueur de « je n'ai jamais écrit de Nextflow » à « j'écris un pipeline testé, et je le lance sur mon poste, sur un cluster SLURM et dans le cloud ». Il complète la formation officielle Hello Nextflow sans la remplacer : la formation explique, le jeu entraîne les réflexes et récompense la maîtrise.

Réussite (jalon 1) : un débutant termine l'acte 6 dans Codespaces sans aide extérieure. Réussite (jalon 2) : un non-biologiste termine l'acte 3 dans le navigateur sans aide.

## Positioning

- **Chaque concept Nextflow naît d'un problème visible sur la carte** : le joueur rencontre le problème, puis apprend le concept qui le résout.
- **Du vrai code, vérifié contre le vrai Nextflow** : le simulateur du navigateur couvre un sous-ensemble de la syntaxe stricte, et chaque solution de référence est rejouée dans le vrai Nextflow (test de conformité). Le mode local lance le vrai Nextflow et nf-test.
- **Le passage à l'échelle comme fil d'Ariane** : une parcelle, une vallée, une région, un pays, un continent ; le même pipeline, de son poste au cloud.
- **Une compétition sans serveur** : les scores (dépollution, durée, coût, résidus) sont recalculés par une GitHub Action sur des variantes cachées des cartes ; jamais de confiance au score envoyé par le joueur.

## Operating Context

- **Mode navigateur** (actes 1 à 5, 8 et 9 simulés) : éditeur, console, carte en tuiles animée, flux, indices, progression locale, export et import. 100 % statique : aucun backend n'exécute le code des joueurs.
- **Mode local** (actes 6, 7 et 10) : la CLI `zeroemit` (`init`, `watch`, `hint`, `reset`, `list`, `doctor`) dans un terminal, à côté de l'éditeur du joueur, à la manière de rustlings. Environnement de référence : devcontainer, GitHub Codespaces en un clic.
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

- Niveaux réels : `levels/` (actes 6 et 7 complets en mode local), exemple de format dans `levels/examples/`.
- Conception : `docs/00-vision.md` à `docs/11-classement.md`, décisions dans `docs/adr/`.
- Aucun témoignage, aucun chiffre d'usage, aucun joueur réel à ce jour : ne pas en inventer.

## Product Principles

1. Le problème avant le concept : chaque niveau part de ce que le joueur voit sur la carte.
2. Ne jamais mentir sur Nextflow : ce que le jeu montre, le vrai Nextflow le fait aussi.
3. Un objectif, un retour immédiat : le joueur sait toujours ce qui ne va pas et pourquoi.
4. Le joueur apprend en lisant du vrai code : tests, configuration et messages sont ceux de l'outil réel.
5. Aucun serveur, aucune confiance aveugle : tout tourne chez le joueur, et le classement est recalculé.

## Accessibility & Inclusion

- Cible : **WCAG 2.2 AA** pour le jeu navigateur (contrastes, clavier complet pour l'éditeur et la carte, lecteurs d'écran, animations réduites sur demande).
- Palette lisible par les daltoniens : la couleur n'est jamais la seule information (motif ou icône par polluant et par état de tuile).
- Deux langues, français et anglais, sur tous les textes du jeu.
