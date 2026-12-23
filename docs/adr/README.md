# Décisions d'architecture (ADR)

Une décision structurante = un fichier `NNNN-titre-court.md`, jamais réécrit après acceptation : on le remplace par un nouvel ADR qui le rend caduc.

| N° | Titre | Statut |
| --- | --- | --- |
| [0001](0001-architecture-hybride.md) | Architecture hybride navigateur + local | Accepté |
| [0002](0002-syntaxe-stricte.md) | Cibler uniquement la syntaxe stricte | Accepté |
| [0003](0003-typescript-monorepo.md) | TypeScript et monorepo pnpm | Accepté |
| [0004](0004-licences.md) | Licences du code et du contenu | Accepté |
| [0005](0005-inspiration-sans-copie.md) | S'inspirer de Gitvana sans rien en copier | Accepté |
| [0006](0006-univers-carte-depollution.md) | Univers : dépolluer une carte en tuiles | Accepté |
| [0007](0007-nom-zero-emit.md) | Nom : Zero Emit | Accepté |
| [0008](0008-classement-sans-serveur.md) | Classement sans serveur | Accepté |
| [0009](0009-format-niveau-v1.md) | Format de niveau, version 1 | Accepté |
| [0010](0010-analyseur-syntaxique.md) | Analyseur syntaxique : grammaire ANTLR officielle | Accepté |
| [0011](0011-stations.md) | Stations de traitement : contrat et modèle | Accepté |
| [0012](0012-packs.md) | Packs de niveaux, version 1 | Accepté |
| [0013](0013-image-stations.md) | Image de conteneur des stations et champ `environment` | Accepté, moteur remplacé par 0034 |
| [0014](0014-tests-du-joueur.md) | Vérifier les tests écrits par le joueur : stations défaillantes | Accepté |
| [0015](0015-ecran-de-niveau.md) | Écran de niveau : départ, flux, bidons | Accepté |
| [0016](0016-trace-execution.md) | Trace d'exécution du simulateur | Accepté |
| [0017](0017-progression-locale.md) | Progression locale, export, pénalité des indices | Accepté |
| [0018](0018-bidons-sorties-workflow.md) | Les bidons sont des sorties de workflow | Accepté |
| [0019](0019-agents-depollution.md) | Agents de dépollution et chaînes de fabrication | Accepté |
| [0020](0020-style-16-bits.md) | Style 16 bits pour la parcelle et les jetons | Accepté, en partie remplacé par 0021 (décor) |
| [0021](0021-parcelle-pixel-iso.md) | La parcelle en pixel art isométrique | Accepté, en partie remplacé par 0025 (pixel art) |
| [0022](0022-architectural-boundaries.md) | Frontières architecturales et indépendance de l'univers | Accepté |
| [0023](0023-trace-console-replay.md) | Trace v2 et console synchronisée | Accepté |
| [0024](0024-biomerenderer-adapter.md) | Adaptateur de parcelle vers BiomeRenderer | Accepté |
| [0025](0025-parcelle-illustree-hd.md) | La parcelle illustrée en haute définition | Accepté |

| [0026](0026-agent-consumables.md) | Fabrication et consommation des premiers agents | Proposé, règle 5.2 acceptée |
| [0027](0027-couverture-du-simulateur.md) | Le simulateur couvre ce qu'un débutant peut écrire | Accepté |
| [0028](0028-configuration-et-profil-navigateur.md) | Configuration, profil et infrastructure simulée en mode navigateur | Accepté |
| [0029](0029-ordonnanceur-simule.md) | Ordonnanceur simulé : temps simulé, ressources et garanties | Accepté |
| [0030](0030-versions-et-livraison.md) | Versions, branches de release et livraison | Accepté |
| [0031](0031-debrief-et-ecrans-d-acte.md) | Débrief de niveau et écrans d'acte | Accepté |
| [0032](0032-listes-de-fichiers-et-stage-as.md) | Listes de fichiers et renommage à l’entrée d’une tâche | Accepté |
| [0033](0033-fichiers-de-terrain.md) | Les fichiers de la tournée | Proposé |
| [0034](0034-apptainer.md) | Kit des stations au format SIF avec Apptainer | Accepté |
| [0035](0035-campagne-navigateur.md) | Terminer la v1 dans le navigateur, ateliers externes reportés | Accepté |
| [0036](0036-enquete-du-pont.md) | Résoudre l’enquête avec les fichiers du terrain, profils archivés | Accepté |

## Gabarit

```markdown
# NNNN — Titre

- Statut : proposé | accepté | remplacé par NNNN
- Date : AAAA-MM-JJ

## Contexte
Ce qui oblige à décider.

## Décision
Ce qu'on fait.

## Conséquences
Ce que ça implique, en bien et en moins bien.

## Options écartées
Et pourquoi.
```
