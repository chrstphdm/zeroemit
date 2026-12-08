# nf-quest (nom provisoire)

Un jeu open source pour apprendre Nextflow en jouant : des niveaux courts, du vrai code, un retour immédiat.
Le joueur part de zéro et finit capable d'écrire, tester et exécuter un pipeline Nextflow en local, sur un cluster HPC et dans le cloud.

> **État : conception.** Aucune ligne de code n'est écrite. Tout ce qu'il faut pour démarrer est dans `docs/`.
> L'univers narratif et le nom définitif ne sont pas encore choisis (voir `docs/02-univers.md`).

## Le principe en une phrase

Les niveaux sont écrits une fois, en YAML, puis joués soit dans le navigateur grâce à un simulateur de Nextflow, soit en local avec le vrai Nextflow ; une intégration continue vérifie que les deux donnent le même résultat.

## Lire dans cet ordre

| Fichier | Contenu |
| --- | --- |
| [docs/00-vision.md](docs/00-vision.md) | Objectif, public, compétences visées, périmètre |
| [docs/01-inspirations.md](docs/01-inspirations.md) | Jeux dont on s'inspire, ce qu'on reprend, ce qu'on ne copie jamais |
| [docs/02-univers.md](docs/02-univers.md) | Propositions d'univers narratif (décision en attente) |
| [docs/03-architecture.md](docs/03-architecture.md) | Architecture hybride navigateur + local |
| [docs/04-simulateur.md](docs/04-simulateur.md) | Spécification du simulateur, y compris HPC et cloud simulés |
| [docs/05-mode-local.md](docs/05-mode-local.md) | CLI locale, devcontainer, cluster SLURM en conteneurs |
| [docs/06-curriculum.md](docs/06-curriculum.md) | Actes et niveaux |
| [docs/07-format-niveau.md](docs/07-format-niveau.md) | Format YAML d'un niveau |
| [docs/08-stack-licences.md](docs/08-stack-licences.md) | Stack technique, arborescence, licences |
| [docs/09-roadmap.md](docs/09-roadmap.md) | Jalons et critères de passage |
| [docs/10-risques-questions.md](docs/10-risques-questions.md) | Risques et questions ouvertes |
| [docs/adr/](docs/adr/) | Décisions d'architecture |
| [docs/STATUS.md](docs/STATUS.md) | Journal d'avancement, mis à jour à chaque session |
| [docs/sources.md](docs/sources.md) | Liens de référence |

## Travailler sur ce dépôt avec Claude

Les instructions pour les sessions Claude Code sont dans [CLAUDE.md](CLAUDE.md). Chaque session commence par lire `CLAUDE.md` et `docs/STATUS.md`, et finit par mettre à jour `docs/STATUS.md`.
