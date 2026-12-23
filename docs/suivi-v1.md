# Zero Emit · Suivi des chantiers vers la v1

**Point de reprise du 23 décembre 2026 — 14, comparaison des stratégies.** Les étapes 12 et 13 sont intégrées à la bêta privée et restent obligatoires avant la candidate.

La campagne de départ est `feat/dev-v1-local` à `07ee06c`. Elle contient 51 missions sur neuf actes, dont 37 dans le navigateur et 14 avec Nextflow. Les essais antérieurs servent de points de comparaison. La bêta graphique des actes 1 à 4 et cette campagne ont des périmètres différents.

**Périmètre retenu le 23 décembre, étape 09.** La [v1 navigateur](adr/0035-campagne-navigateur.md) couvre 37 missions sur six actes. Le moulin mène au centre régional et 8.5 se termine par un épilogue relisible. Les tests précédents des exercices externes restent consignés. Ces exercices et Codespaces sont désormais hors v1.

## Comment avancer

1. Lire la première ligne ouverte dans l’ordre du tableau. Les numéros restent stables. Les étapes 12 et 13 se font pendant la 19, avant la 20. Un seul chantier en cours. Au démarrage, inscrire son responsable, la branche, le SHA de départ et le résultat attendu dans le journal ci-dessous. Codex tient le suivi. Le leader Claude et les agents peuvent relire ou tester cette même étape sur des branches distinctes.
2. Marquer la ligne **En cours**, puis exécuter son contrôle. À chaque reprise, comparer les SHA à ceux du journal avant de réutiliser une preuve.
3. Marquer **Validé** uniquement avec une preuve datée qui satisfait le critère de sortie. Consigner le SHA ou l’archive, les tests, les résultats, les contrôles omis et le lien vers le rapport. Un contrôle requis ignoré reste ouvert. Mettre à jour le point de reprise et le [journal du dépôt](STATUS.md) avant de passer au numéro suivant.
4. Si un critère échoue, rester sur la ligne. En cas de blocage, écrire **Bloqué**, la cause et l’action de reprise. Si une régression invalide une preuve précédente, rouvrir la première étape touchée et rejouer les contrôles dépendants. Les autres travaux restent dans la file. Pour une étape longue, noter le dernier contrôle réussi et le premier restant à exécuter.
5. Les décisions de périmètre se traitent à leur tour. Une exclusion explicite se note **Reporté** avec sa raison et sa condition de reprise. Elle ne compte jamais comme une réussite. Si une option revient au programme, insérer ses étapes à l’endroit indiqué avant de poursuivre.

Synchroniser la campagne avec `origin/feat/dev-v1-local` après chaque lot vérifié et commité, conformément au [protocole de coordination](../CLAUDE.md#protocole-de-coordination-github). Les archives et les notes de séance restent locales. Distinguer une validation technique d’une autorisation de publier. Les extensions Nextflow se décident une à une. Conserver les règles de [séparation des moteurs](adr/0022-architectural-boundaries.md), de [conformité](adr/0027-couverture-du-simulateur.md) et de [livraison](RELEASING.md).

## P0 · Obtenir une version commune vérifiable

| N° | État | Chantier | Critère de sortie et preuve attendue |
| --- | --- | --- | --- |
| 01 | Validé | [#198 · Ressources et mémoire](https://github.com/chrstphdm/zeroemit/pull/198) | Relever la base actuelle de `main` et la tête de la PR. Comparer les corrections locales `4f068cb` et `f8d0f77` avec la campagne avant de résoudre le conflit en local. Vérifier le refus contrôlé de 8 192 TB et l’exécution successive de deux tâches de 3 GB sur 4 GB. Joindre les résultats natifs applicables et le diff des empreintes. |
| 02 | Validé | [#199 · Chaînes de caractères](https://github.com/chrstphdm/zeroemit/pull/199) | Comparer `99511fe` à la révision retenue. Conserver les 106 lignes historiques. Vérifier les retours de `each`, les indices et la dernière valeur de `eachLine`, y compris l’entrée vide, face à Nextflow sur 20 graines. |
| 03 | Validé | [#200 · Entiers et erreurs](https://github.com/chrstphdm/zeroemit/pull/200) | Comparer `58e62d2` à la révision retenue. Tester les deux bornes signées, les dépassements et la conversion invalide. Isoler l’erreur volontaire pour que les sorties valides restent comparées sur 20 graines. |
| 04 | Validé | Simulateur réuni | Rejouer les trois corrections ensemble sur une base actualisée. Comparer à l’essai `e75074d`. Vérifier architecture, types, tests et conformité native. Expliquer toute divergence avant de modifier une référence. |
| 05 | Validé | [#197 · Bêta HD](https://github.com/chrstphdm/zeroemit/pull/197) | Résoudre localement le conflit avec `release/0.1`. Reprendre les preuves de `ad09368`, `09f14bd` et `599d4cd`. Relever les SHA de BiomeRenderer, FlowRenderer, des illustrations et du terrain. Refaire le parcours des 26 missions de la bêta dans les deux langues, premier rechargement hors ligne compris. |
| 06 | Validé | Campagne et rendu dans une même version de travail | Assembler localement les résultats 04 et 05 avec les 51 missions. Produire un manifeste qui identifie le jeu, la CLI, les niveaux et les composants. Vérifier le numéro et le commit affichés, le dessin de la carte, le Flux et le repli SVG. Conserver la ligne de bêta séparée et ne pas déclencher Pages. |
| 07 | Validé | Recette technique intégrale | Sur la révision 06, exécuter la [recette](recette-v1.md), dont les dix parcours Chrome, les 37 missions navigateur FR/EN en ligne et hors ligne, l’export et la reprise d’une ancienne sauvegarde. Vérifier les 14 exercices locaux, départs et solutions, avec la même révision des outils du jeu. Rapprocher les journaux par système, sans compter les exercices ignorés. |

## P1 · Vérifier l’apprentissage et la jouabilité

| N° | État | Chantier | Critère de sortie et preuve attendue |
| --- | --- | --- | --- |
| 08 | Validé | Linux AMD64 et Codespaces | Rejouer sur AMD64 la construction et le réemploi du [kit Apptainer](adr/0034-apptainer.md) de 7.1 et 7.2, déjà essayés sur ARM64. Vérifier la reprise sur Linux avec la progression, les indices et les fichiers modifiés. Codespaces reporté avec les ateliers en 09 (option D). |
| 09 | Validé | Récit et progression pédagogique | Contrôler la [revue FR/EN](revues/campagne/niveaux.md) des 51 missions, distinguer les 37 livrées des 14 prototypes gelés. Suivre les indices de Rachel, la pollution, les seuils et les fichiers du drone aux reçus. Corriger la datation de 2.2. Vérifier 5.6 → 8.1 et l’épilogue de 8.5 après rechargement hors ligne. Conserver les constats sur 6.3, 6.6, 6.7 et 7.1 sans ouvrir de travaux externes supplémentaires. |
| 10 | Validé | Direction artistique et Flux | Vérifier la vallée du prologue, la continuité géographique des cartes, la progression, les jetons du flux et les apparitions du drone. Confirmer que le Flux montre les exécutions observables et que le scénario distingue déplacement simulé et traitement de fichiers. Conserver captures et comparaison avec la trace. |
| 11 | Validé | Confort de l’interface de bureau | Refaire la [revue Socrate et Impeccable](revues/campagne/interface.md). Vérifier les huit dispositions dès 1 100 × 600, la taille du code après lancement, la console, le clavier, les erreurs, les trois icônes de repli, les panneaux rouverts au chargement, le sélecteur de fichiers, les vues tableau et texte brut des relevés utiles, la molette, Alt + molette, Échap et la réduction des animations. Joindre les captures et résultats d’accessibilité. Aucun chantier mobile. |

## P1 · Scores et compétition

| N° | État | Chantier | Critère de sortie et preuve attendue |
| --- | --- | --- | --- |
| 14 | En cours | Comparaison des stratégies | Rejouer les références de 4.8, 5.5 et 8.5. Comparer les résultats affichés et recalculés, y compris le plafond de 14 crédits en 5.5, les résidus, le compost et les tentatives échouées. Documenter les différences entre trois stratégies par défi et vérifier que l’épilogue ne crée aucun score. |
| 15 | En attente | Fiabilité du classement local | Reprendre le [rejeu isolé de 4.8](11-classement.md). Vérifier sous Linux les limites et l’isolation, le rejet des réponses figées, l’égalité avec le score du jeu et la reproductibilité du tirage hebdomadaire. Conserver des exemples acceptés et refusés. |
| 16 | En attente | Formulaire et classement public | Préparer localement le parcours formulaire d’issue → rejeu de confiance → résultats JSON → affichage. Signaler au joueur que son code sera public. Faire valider les défis éligibles et l’inclusion du service dans la v1. Sans accord d’activation, garder le service inactif et consigner son report ou le blocage de sortie. |

## P2 · Arrêter le périmètre et livrer

| N° | État | Chantier | Critère de sortie et preuve attendue |
| --- | --- | --- | --- |
| 17 | En attente | Périmètre de la v1 | Confirmer les six actes navigateur, la mention des chantiers reportés et le sort du classement. Le parcours du moulin au centre puis à l’épilogue est décidé. Respecter les reports A à D. |
| 18 | En attente | Relecture finale et droits | Vérifier FR/EN, aides, consignes, documentation d’installation, crédits, licences et provenance des ressources. Vérifier le poids du chargement initial, les avertissements de compilation et le contenu du ZIP. Lister les exceptions acceptées. |
| 19 | En attente | Bêta privée de campagne | Identifier le canal privé approuvé et préparer une archive du jeu navigateur reproductible avec manifeste, inventaire des dépendances, notices et empreintes SHA-256. Tester installation, mise à jour, reprise de progression, épilogue hors ligne et retour arrière. Diffuser uniquement après accord, puis traiter les retours bloquants. Effectuer ensuite les étapes 12 puis 13 avant de clore la bêta. |
| 12 | À la bêta | Partie observée avec des débutants | Suivre la [grille de recette](recette-v1.md). Observer une personne non biologiste terminant l’acte 3 sans aide, le passage 5.6 → 8.1 et la fin après 8.5. Faire expliquer les trois reçus du moulin, les mesures du pont et le retour du drone. Noter la première hésitation sur les actes en chantier, les aides et les abandons. |
| 13 | À la bêta | Corrections de la partie observée | Classer chaque retour, traiter les blocages un par un et faire rejouer les passages corrigés. Vérifier que « Solution · 0 pt » reste à zéro après rechargement et préserve le meilleur score. Rattacher chaque retour à une correction vérifiée ou à une décision documentée. |
| 20 | En attente | Version candidate | Figer les SHA de la candidate et répéter les contrôles 07 à 16 concernés sur son archive. Vérifier les plateformes prises en charge, les corrections du parcours débutant et les éventuels reports. Produire un bilan de sortie avec anomalies restantes et recommandation. |
| 21 | En attente | Publication et contrôle de la v1 | Obtenir les accords explicites prévus pour la publication du code, les fusions, le tag, la livraison et le déploiement. Utiliser Release Please sans modifier la version à la main. Vérifier l’archive publiée, le démarrage, la reprise et le mode hors ligne. Annoncer la version seulement après autorisation. |

## Options suivies séparément

| Repère | État actuel | Condition de reprise | Vérification avant réintégration |
| --- | --- | --- | --- |
| A · 8.6 | Reporté hors v1 | Choisir un environnement SLURM réel et autorisé. | Vérifier la soumission, le partage des fichiers et les mesures de temps et de CPU. Apptainer fournit le kit des stations. Il faut aussi un ordonnanceur. |
| B · Acte 9 | Reporté par le propriétaire | Rouvrir le cloud, avec accord pour chaque extension Nextflow. | Traiter dans l’ordre les six objectifs du [programme](06-curriculum.md), du profil batch au coût des transferts et au compromis coût/durée. Vérifier la configuration native et distinguer les coûts simulés. |
| C · 10.2 | Reporté avec le cloud | Après B et accord sur les trois profils. | Comparer le même pipeline en local, sous SLURM et en profil cloud. Vérifier les transitions 10.1 → 10.2 → 10.3. |
| D · Exercices externes | Reporté hors v1, y compris Codespaces | Proposer un accès simple depuis le jeu avant de rouvrir les actes 6, 7 et les exercices 10.1 et 10.3. | Vérifier le retour des résultats et la conservation du code. Obtenir un accord avant tout hébergement ou transfert. |

Pour toute option retenue, finir ses contrôles puis rejouer les étapes affectées avant de reprendre au 18. Un changement de périmètre modifie le décompte des missions et la recette correspondante.

## Journal de reprise

| Date | Étape | Responsable et révision | Résultat et preuve | Limite ou prochaine action |
| --- | --- | --- | --- | --- |
| 2026-12-23 | Préparation | Codex · `07ee06c` | [Campagne](revues/campagne/niveaux.md) de 51 missions. GitHub signale des conflits sur #198 et #197. Les PR #199 et #200 sont sans conflit à cette date. | Aucune intégration effectuée pendant la planification. Commencer 01 en comparant la branche de #198, `main` et les correctifs locaux. |
| 2026-12-23 | 01 · Début | Codex · `fix/v1-01-admission-local` · `51e0f02` | Reprendre `cec14d3`, `4f068cb` et `f8d0f77`. Vérifier les refus, le partage de mémoire et les empreintes. | Vérifier les critères de la ligne 01 avant de poursuivre. |
| 2026-12-23 | 01 · Validé | Codex · `ab45587` | 913 tests sur base `51e0f02`, 1 156 dans la campagne `86afb79`. 621 empreintes historiques identiques. Nextflow 26.10.7 confirme les refus et les deux régimes de concurrence. | [Rapport](https://github.com/chrstphdm/zeroemit/pull/198#issuecomment-7997598379). Suite en 02. |
| 2026-12-23 | 02 · Début | Codex · `fix/v1-02-strings-local` · `51e0f02` | Reprendre `4c7bd07` et `99511fe` et comparer les sorties des deux cas sur 20 graines. | Vérifier les critères de la ligne 02 avant de poursuivre. |
| 2026-12-23 | 02 · Validé | Codex · `df74216` | 893 tests. Nextflow 26.10.7 confirme les 106 et 56 sorties sur les deux cas, comparées au simulateur sur 20 graines. | [Rapport](https://github.com/chrstphdm/zeroemit/pull/199#issuecomment-7997631843). Suite en 03. |
| 2026-12-23 | 03 · Début | Codex · `fix/v1-03-integers-local` · `51e0f02` | Vérifier `966d1bc` avec le correctif `58e62d2`, la série valide et la conversion invalide séparée. | Vérifier les critères de la ligne 03 avant de poursuivre. |
| 2026-12-23 | 03 · Validé | Codex · `40a629a` | 903 tests, 290 tests ciblés sur `4ab7c05`. 38 sorties valides, erreur isolée, 20 graines et huit sondes natives complémentaires. | [Rapport](https://github.com/chrstphdm/zeroemit/pull/200#issuecomment-7997676668). Suite en 04. |
| 2026-12-23 | 04 · Début | Codex · `test/v1-04-simulator-local` · `ab45587` | Assembler `ab45587`, `df74216` et `40a629a` sur `51e0f02`, contrôler la couverture et comparer à `e75074d`. | Vérifier les critères de la ligne 04 avant de poursuivre. |
| 2026-12-23 | 04 · Validé | Codex · `c98d10c` | 938 tests, 1 166 sur `7f60930`, cinq sondes de l’acte 4, cinq cas de ressources, sorties et couverture identiques à `e75074d`. | [Rapport](https://github.com/chrstphdm/zeroemit/issues/137#issuecomment-7997783340). Suite en 05. |
| 2026-12-23 | 05 · Début | Codex · `test/v1-05-beta-local` · `599d4cd` | Vérifier la résolution déjà présente sur `80123e4`, construire les quatre composants épinglés et jouer les 26 missions hors ligne dans les deux langues. | Vérifier les critères de la ligne 05 avant de poursuivre. |
| 2026-12-23 | 05 · Validé | Codex · `0c02164` | 761 tests, 26 missions FR/EN hors ligne, 324 comparaisons HD, deux ZIP identiques sur macOS ARM64. | [Rapport](https://github.com/chrstphdm/zeroemit/pull/197#issuecomment-7997942890). Suite en 06. |
| 2026-12-23 | 06 · Début | Codex · `feat/v1-06-campaign-hd-local` · `74674ff` | Réunir la campagne et les deux rendus de `0c02164` sans modifier la branche de bêta. Vérifier le manifeste, les deux modes du Flux et la carte. | Vérifier les critères de la ligne 06 avant de poursuivre. |
| 2026-12-23 | 06 · Validé | Codex · `350d159` | 1 167 tests Vitest, 15 Node, 4 143 positions contrôlées, 456 comparaisons HD. Manifeste du jeu, de la CLI et des 51 niveaux vérifié. | [Rapport](https://github.com/chrstphdm/zeroemit/issues/97#issuecomment-7998191455). Suite en 07. |
| 2026-12-23 | 07 · Début | Codex · `feat/v1-06-campaign-hd-local` · `350d159` | Contrôler les dix parcours, la sauvegarde, les références natives et les 14 exercices locaux, dont deux sous Linux. | Vérifier les critères de la ligne 07 avant de poursuivre. |
| 2026-12-23 | 07 · Validé | Codex · `350d159` | Dix parcours, deux modes de score (148 vérifications), migration depuis `f184753`, 14 exercices locaux, 153 références et 340 exemples natifs identiques. | [Rapport](https://github.com/chrstphdm/zeroemit/issues/68#issuecomment-7998683089). Suite en 08. |
| 2026-12-23 | 08 · Début | Codex · `feat/v1-06-campaign-hd-local` · `350d159` | Construire puis réutiliser le kit sur AMD64. Vérifier séparément le démarrage de Codespaces et le parcours des actes 6 et 7. | Vérifier les critères de la ligne 08 avant de poursuivre. |
| 2026-12-23 | 08 · Report partiel | Propriétaire | Essai technique et observation spécifique à Codespaces reportés à la bêta privée. Aucun accès distant accordé. | Reprendre en 19. Continuer en 09 après validation Linux. |
| 2026-12-23 | 08 · Validé | Codex · `350d159` | AMD64 émulé, 300 fichiers restaurés. Kit identique, 3 et 6 tâches réussies après relance de nf-test en 7.2. Codespaces reporté en 19. | [Rapport](https://github.com/chrstphdm/zeroemit/issues/68#issuecomment-7999149841). Suite en 09. |
| 2026-12-23 | 09 · Début | Codex · `feat/dev-v1-local` · `f6c191d` | Revoir les 51 missions FR et EN en reliant récit, entrées, sorties, indices et objectifs dans chaque acte. | Vérifier les critères de la ligne 09 avant de poursuivre. |
| 2026-12-23 | 09 · Décision | Propriétaire | 37 missions dans le navigateur. Les ateliers externes restent en chantier. [ADR 0035](adr/0035-campagne-navigateur.md). | Remplace le report de Codespaces en 19. Pas de terminal dans le parcours v1. |
| 2026-12-23 | 09 · Validé | Codex · `856b3e8` | 51 missions relues, 37 retenues. Parcours FR/EN, transition 5.6 → 8.1 et relecture hors ligne après 8.5. Ateliers et Codespaces retirés de la v1. | [Rapport](https://github.com/chrstphdm/zeroemit/issues/68#issuecomment-7999574013). Suite en 10. |
| 2026-12-23 | 10 · Début | Codex · `feat/v1-09-campaign-hd-local` · `856b3e8` | Conserver les captures et comparer les trajets, le départ du drone et les jetons aux résultats des programmes. | Vérifier les critères de la ligne 10 avant de poursuivre. |
| 2026-12-23 | 10 · Validé | Codex · `61dc113` | Six cartes vérifiées, confluent corrigé, départ et arrêt du drone contrôlés. 113 tests et 4 143 positions concordantes. [Revue](revues/campagne/flux.md). | [Rapport](https://github.com/chrstphdm/zeroemit/issues/68#issuecomment-7999717736). Suite en 11. |
| 2026-12-23 | 11 · Début | Codex · `feat/v1-09-campaign-hd-local` · `61dc113` | Rejouer les huit dispositions, contrôler éditeur, clavier, accessibilité, fichiers, défilement et zoom. | Vérifier les critères de la ligne 11 avant de poursuivre. |
| 2026-12-23 | 11 · Validé | Codex · `fa94986` | Huit dispositions, quatre tailles, douze états sans violation axe détectée. En 5.6, six étapes visibles dans 419 px, éditeur de 200 px. [Mesures et captures](revues/campagne/interface.md). 1 168 tests Vitest, 15 Node et 148 résolutions hors ligne. | [Rapport](https://github.com/chrstphdm/zeroemit/issues/68#issuecomment-8000166531). Suite en 12. |
| 2026-12-23 | 12 · Début | Codex · `feat/v1-09-campaign-hd-local` · `fa94986` | Observer une personne débutante non biologiste, acte 3 sans aide, moulin, centre et dénouement. Distinguer les indices et les solutions des résolutions autonomes. | Vérifier les critères de la ligne 12 avant de poursuivre. |
| 2026-12-23 | 12 · Bloqué | Codex · `fa94986` | [Fiche prête](partie-observee-v1.md). Aucune observation humaine de cette révision disponible. Les essais Chrome ne mesurent pas la compréhension. | Reprendre en 12 avec une personne débutante non biologiste. Consigner le parcours, les aides et les interruptions avant de classer les retours en 13. |
| 2026-12-23 | 12 et 13 · À la bêta | Propriétaire | La partie observée et les corrections restent obligatoires pendant la bêta privée. | Reprendre en 19 avec la [fiche de séance](partie-observee-v1.md). |
| 2026-12-23 | 14 · Début | Codex · `feat/dev-v1-local` · `472bd51` | Rejouer les neuf références et comparer les bilans à la simulation. | Vérifier aussi les échecs et la sauvegarde après l’épilogue. |
