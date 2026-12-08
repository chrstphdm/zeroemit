# Zero Emit

Un jeu open source pour apprendre Nextflow en dépolluant le monde : une carte découpée en tuiles, des polluants, des stations de traitement, et un pipeline qui nettoie la carte sous les yeux du joueur.

Le joueur part de zéro et finit capable d'écrire, tester et exécuter un pipeline Nextflow en local, sur un cluster HPC et dans le cloud. Les joueurs se mesurent entre eux : taux de dépollution, durée, coût, résidus rejetés. Le meilleur score sur ce dernier axe, c'est littéralement *zero emit*.

> Le nom joue sur deux sens : « zéro émission », que tout le monde comprend, et le mot-clé `emit:` des sorties de process Nextflow.

> **État : jalon 0.** Le squelette du monorepo est en place ; la conception est dans `docs/`, l'avancement dans [docs/STATUS.md](docs/STATUS.md).

## Le principe

- **Un seul monde** : une carte en tuiles. Chaque concept Nextflow arrive pour résoudre un problème que le joueur vient de rencontrer sur la carte.
- **Deux modes** : les niveaux sont écrits une fois, en YAML, puis joués dans le navigateur grâce à un simulateur de Nextflow, ou en local avec le vrai Nextflow. Une intégration continue vérifie que les deux donnent le même résultat.
- **Pas que pour les biologistes** : Nextflow est un orchestrateur de workflows généraliste ; le jeu ne demande aucune connaissance en biologie.

## Lire dans cet ordre

| Fichier | Contenu |
| --- | --- |
| [docs/00-vision.md](docs/00-vision.md) | Objectif, public, compétences visées, périmètre |
| [docs/01-inspirations.md](docs/01-inspirations.md) | Jeux dont on s'inspire, ce qu'on reprend, ce qu'on ne copie jamais |
| [docs/02-univers.md](docs/02-univers.md) | L'univers : la carte, les polluants, les stations, l'histoire |
| [docs/03-architecture.md](docs/03-architecture.md) | Architecture hybride navigateur + local |
| [docs/04-simulateur.md](docs/04-simulateur.md) | Spécification du simulateur, y compris HPC et cloud simulés, scores |
| [docs/05-mode-local.md](docs/05-mode-local.md) | CLI locale, devcontainer, cluster SLURM en conteneurs |
| [docs/06-curriculum.md](docs/06-curriculum.md) | Actes et niveaux |
| [docs/07-format-niveau.md](docs/07-format-niveau.md) | Format YAML d'un niveau |
| [docs/08-stack-licences.md](docs/08-stack-licences.md) | Stack technique, arborescence, licences |
| [docs/09-roadmap.md](docs/09-roadmap.md) | Jalons et critères de passage |
| [docs/10-risques-questions.md](docs/10-risques-questions.md) | Risques et questions ouvertes |
| [docs/11-classement.md](docs/11-classement.md) | Compétition et classement sans serveur |
| [docs/adr/](docs/adr/) | Décisions d'architecture |
| [docs/STATUS.md](docs/STATUS.md) | Journal d'avancement, mis à jour à chaque session |
| [docs/sources.md](docs/sources.md) | Liens de référence |

Zero Emit est un projet indépendant, sans lien avec Seqera, l'éditeur de Nextflow.

## Licence

- Code : [Apache-2.0](LICENSE), y compris le code Nextflow des niveaux (code de départ, solutions, tests nf-test).
- Contenu du jeu (textes et données des niveaux, illustrations) : [CC BY 4.0](LICENSE-CONTENT).

## Travailler sur ce dépôt avec Claude

Les instructions pour les sessions Claude Code sont dans [CLAUDE.md](CLAUDE.md). Chaque session commence par lire `CLAUDE.md` et `docs/STATUS.md`, et finit par mettre à jour `docs/STATUS.md`.
