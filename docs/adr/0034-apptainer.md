# 0034 — Kit des stations au format SIF

Décision du 23 décembre 2026. Le propriétaire retient Apptainer pour les exercices en conteneur. Cette décision remplace le choix de Docker dans l’[ADR 0013](0013-image-stations.md).

## Motivation

Charles et Rachel peuvent avoir le même script et obtenir deux résultats si leurs programmes de traitement diffèrent. En 6.6 le joueur fixe la révision du script. En 7.1 il choisit le programme des stations. En 7.2 il contrôle quels processus ont effectivement accès au kit.

## Fonctionnement

- Le format des niveaux reste inchangé. Avec `environment.station: container`, la CLI omet `bin/station`. Les autres exercices conservent leur commande locale et leurs tests de panne [ADR 0014](0014-tests-du-joueur.md).
- Au premier `watch` concerné, la CLI prépare une [définition Apptainer](https://apptainer.org/docs/user/latest/definition_files.html) et les fichiers JavaScript compilés de sa version des stations. Elle lance `apptainer build` comme utilisateur courant. Le kit inclut Node 24, la commande `station` et `ps` pour Nextflow. Le premier montage nécessite un accès au réseau.
- La source OCI de Node est épinglée par empreinte multiarchitecture. Dans la définition, `Bootstrap: docker` désigne le transport du registre. Seul Apptainer construit et exécute l’image. Le kit de l’association n’est publié dans aucun registre.
- Le kit terminé est placé dans `~/.cache/zeroemit/zeroemit-stations-1.sif`. Une construction en cours ne peut pas écraser le résultat d’une autre session. Un fichier existant passe par `apptainer inspect` avant réutilisation. Changer les valeurs ou la commande impose d’incrémenter `STATIONS_IMAGE_VERSION` et de mettre à jour les niveaux.
- Les exercices donnent à `params.kit` une URL locale absolue avec `file://`. La [configuration de Nextflow](https://docs.seqera.io/nextflow/container/apptainer) active Apptainer, puis la directive `container` associe l’image aux processus. Les exercices 10.1 et 10.3 gardent l’exécution locale. Aucun changement dans le simulateur du navigateur.

## Vérification et limites

Sous Ubuntu 24.04 ARM64 avec Apptainer 1.6.1 sans setuid, Nextflow 26.10.7 et nf-test 0.9.5, l’image se construit sans démon Docker. Le compte dispose d’une plage d’identifiants subordonnés pour la construction [sans privilèges](https://apptainer.org/docs/admin/latest/user_namespace.html). Les trois tâches de 7.1 et les six de 7.2 exécutent le kit après correction. Avant correction, `SEPARATE` en 7.1 et `FINISH` en 7.2 échouent faute de commande locale.

La CI exige les deux exercices. En local, l’absence d’Apptainer est signalée et ces deux exercices sont ignorés par le contrôle global. Une construction qui échoue reste un échec. La capacité à exécuter des conteneurs imbriqués dépend de l’hôte. Le bonus SLURM réel reste à concevoir séparément.
