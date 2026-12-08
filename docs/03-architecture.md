# 03 — Architecture

## Vue d'ensemble

Les niveaux sont écrits une seule fois, en YAML, puis joués dans l'un des deux modes. L'intégration continue vérifie que le simulateur et le vrai Nextflow donnent le même résultat.

```mermaid
flowchart TB
    L["levels/<br/>un YAML par niveau<br/>histoire, fichiers, code de départ,<br/>vérifications, indices, solution"]

    subgraph B["Navigateur — actes 1 à 5, 8 et 9 (simulé)"]
        E["Éditeur + console + visualisation"]
        S["Simulateur nf-sim<br/>Groovy utile, channels, opérateurs,<br/>process, outils virtuels"]
        X["Ordonnanceur simulé<br/>local, SLURM, cloud batch"]
        C1["Vérifications + scores"]
        E --> S --> X --> C1
    end

    subgraph CI["Intégration continue"]
        K["Conformité<br/>solution jouée dans nf-sim et dans le vrai Nextflow"]
        V["Schéma YAML + nextflow lint"]
    end

    subgraph LOC["Local — actes 6, 7, 10 (vrai Nextflow)"]
        CLI["CLI nf-quest<br/>init, watch, hint, reset"]
        NF["Vrai Nextflow + nf-test"]
        DC["Devcontainer<br/>+ cluster SLURM en conteneurs (option)"]
        CLI --> NF
    end

    P["Pack privé (ex. template d'équipe)<br/>dépôt séparé"]

    L --> B
    L --> CI
    L --> LOC
    P -- "--pack" --> LOC
```

## Pourquoi pas le vrai Nextflow dans le navigateur

Gitvana peut faire tourner un vrai git dans le navigateur grâce à isomorphic-git, une implémentation JavaScript complète de git. Nextflow n'a pas d'équivalent : il s'exécute sur la JVM, et ses process lancent de vrais outils dans un shell. Deux autres pistes ont été écartées :

- **Java dans le navigateur (WebAssembly)** : trop lourd au chargement, et il resterait à émuler un shell et des outils.
- **Serveur qui exécute le code des joueurs** : coût d'hébergement, et risque de sécurité pour un jeu public.

Le simulateur couvre donc ce qui rend Nextflow difficile au début (Groovy utile, logique dataflow, process), plus une simulation d'ordonnancement pour le HPC et le cloud. Le vrai Nextflow prend le relais pour ce qui demande une exécution réelle : `work/`, conteneurs, configuration, tests.

## Répartition des actes

| Acte | Thème | Mode | Pourquoi ce mode |
| --- | --- | --- | --- |
| 1 | Groovy utile | Navigateur | Retour instantané, aucune installation |
| 2 | Channels | Navigateur | Visualisation du dataflow |
| 3 | Opérateurs | Navigateur | Idem |
| 4 | Process | Navigateur | Outils virtuels suffisants, `work/` simulé |
| 5 | Pipelines | Navigateur | Modules et sous-workflows dans un système de fichiers virtuel |
| 6 | Le vrai Nextflow | Local | `work/`, cache, configuration réels |
| 7 | Conteneurs et tests | Local | Docker et nf-test réels |
| 8 | HPC | Navigateur (+ local en option) | L'ordonnancement se simule bien ; un vrai SLURM en conteneurs est proposé en bonus |
| 9 | Cloud | Navigateur | Aucun compte cloud requis ; coûts et interruptions simulés |
| 10 | Pipeline final | Local | Le même pipeline lancé avec trois profils |

## Conformité : ce qui est vérifié, et ce qui ne l'est pas

- **Vérifié** pour chaque niveau navigateur : la solution de référence produit les mêmes sorties (lignes de `view`, fichiers publiés, nombre de tâches) dans le simulateur et dans le vrai Nextflow lancé avec l'exécuteur local. Les outils virtuels y sont remplacés par de petits scripts équivalents fournis par le niveau.
- **Vérifié** pour les actes HPC et cloud : la configuration de la solution est valide pour le vrai Nextflow (`nextflow config`, `nextflow lint`), et ses sorties sont identiques avec l'exécuteur local.
- **Non vérifié** : les temps d'attente, les durées et les coûts simulés. Ce sont des modèles pédagogiques, documentés comme tels dans le jeu (« modèle simplifié »).
