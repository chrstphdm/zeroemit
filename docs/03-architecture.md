# 03 — Architecture

## Vue d'ensemble

Les niveaux sont écrits une seule fois, en YAML, puis joués dans l'un des deux modes. L'intégration continue vérifie que le simulateur et le vrai Nextflow donnent le même résultat.

```mermaid
flowchart TB
    L["levels/<br/>un YAML par niveau<br/>histoire, fichiers, code de départ,<br/>vérifications, indices, solution"]

    subgraph B["Navigateur — actes 1 à 5, 8 et 9 (simulé)"]
        E["Éditeur + console + visualisation"]
        S["Simulateur<br/>Groovy utile, channels, opérateurs,<br/>process, stations virtuelles"]
        M["Carte en tuiles<br/>état de chaque tuile"]
        X["Ordonnanceur simulé<br/>local, SLURM, cloud batch"]
        C1["Vérifications + scores"]
        E --> S --> X --> C1
        X --> M
    end

    subgraph LB["Classement (GitHub Actions + Pages)"]
        R["Rejoue la solution soumise<br/>sur des cartes cachées"]
    end
    C1 -. "soumission" .-> R

    subgraph CI["Intégration continue"]
        K["Conformité<br/>solution jouée dans nf-sim et dans le vrai Nextflow"]
        V["Schéma YAML + nextflow lint"]
    end

    subgraph LOC["Local — actes 6, 7, 10 (vrai Nextflow)"]
        CLI["CLI zeroemit<br/>init, watch, hint, reset"]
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

| Acte | Thème | Concepts | Mode | Pourquoi ce mode |
| --- | --- | --- | --- | --- |
| 1 | Lire la carte | Groovy utile | Navigateur | Retour instantané, aucune installation |
| 2 | Les tuiles en mouvement | Channels | Navigateur | Visualisation du dataflow sur la carte |
| 3 | Trier et assembler | Opérateurs | Navigateur | Idem |
| 4 | Les stations | Process | Navigateur | Stations virtuelles suffisantes, `work/` simulé |
| 5 | La chaîne de traitement | Pipelines | Navigateur | Modules et sous-workflows dans un système de fichiers virtuel |
| 6 | Sur le terrain | Le vrai Nextflow | Local | `work/`, cache, configuration réels |
| 7 | Kits scellés et certificats | Conteneurs et tests | Local | Apptainer et nf-test réels |
| 8 | Le centre régional | HPC | Navigateur (+ local en option) | L'ordonnancement se simule bien ; un vrai SLURM en conteneurs est proposé en bonus |
| 9 | La flotte mondiale | Cloud | Navigateur | Aucun compte cloud requis ; coûts et interruptions simulés |
| 10 | La source | Pipeline final | Local | Le même pipeline lancé avec trois profils |

## Conformité : ce qui est vérifié, et ce qui ne l'est pas

- **Vérifié** pour chaque niveau navigateur : la solution de référence produit les mêmes sorties (lignes de `view`, fichiers publiés, nombre de tâches, état final de la carte) dans le simulateur et dans le vrai Nextflow lancé avec l'exécuteur local. Les stations virtuelles y sont remplacées par de petits scripts équivalents (`conformance/stations/`).
- **Vérifié** pour les actes HPC et cloud : la configuration de la solution est valide pour le vrai Nextflow (`nextflow config`, `nextflow lint`), et ses sorties sont identiques avec l'exécuteur local.
- **Non vérifié** : les temps d'attente, les durées et les coûts simulés. Ce sont des modèles pédagogiques, documentés comme tels dans le jeu (« modèle simplifié »).
