# Essais de la campagne avant la version 1.0

Ce protocole complète la [feuille de route](09-roadmap.md). Il distingue ce que la machine vérifie de ce qu’une personne comprend en jouant. Utiliser une même révision pour le jeu, les niveaux et la CLI.

## Partie observée

Noter la version et le commit affichés près du choix de langue, la langue, le navigateur, la taille de la fenêtre et l’expérience préalable en programmation. Employer un profil de navigateur neuf pour préserver les sauvegardes. Demander à la personne de décrire ce qu’elle cherche. Garder ses mots et le numéro du niveau au premier blocage, sans suggérer de commande ni de solution.

| Passage | Consigne donnée à la personne | Ce que l’observateur consigne |
| --- | --- | --- |
| Début | « Raconte-moi pourquoi tu es ici, puis aide Rachel à préparer la première tournée. » | Compréhension du lien avec Rachel, de la pollution, du rôle du seuil et de la première consigne. |
| Actes 2 et 3 | « Retrouve la provenance d’une fiche, puis termine le bilan de la parcelle. » | Un débutant sans connaissances en biologie termine l’acte 3 sans aide extérieure. Noter à quel moment le flux ou la carte ont aidé. |
| Actes 4 et 5 | « Explique ce qui arrive aux déchets à la fin de ta tournée. Essaie une autre façon de la terminer. » | Lecture des entrées et sorties, des résidus et du coût. Distinguer une tournée certifiée avec la solution à zéro point d’une résolution autonome. |
| Moulin, 5.6 | « Pourquoi y a-t-il trois reçus pour deux trajets ? Montre-moi où se prend cette décision. » | Le joueur retrouve la colonne ajoutée au laboratoire, explique le cas limite et distingue les trois fichiers des trois lignes du tableau. |
| Passage 5 → 6 | « Continue la mission sur le terrain. » | Le joueur trouve le guide, ouvre le bon dossier et repère ce qui change entre la simulation et le vrai Nextflow. Relever les erreurs d’installation séparément. |
| Acte 6 | « Termine la tournée dans Codespaces. » | Le joueur finit les exercices sans intervention extérieure. Relever le niveau, la première erreur et le moyen de la résoudre. |
| Sondes, 6.7 | « Le même script marche sur ton poste et échoue chez Charles. Où cherche-t-il sa table ? » | La personne distingue le dossier de lancement, le dossier du projet et le cache Git. Elle sait expliquer les deux valeurs corrigées de F01. |
| Centre régional | « Montre-moi où le programme s’exécute et combien de temps ça prend. » | La personne distingue configuration, demande de ressources, durée simulée et temps mesuré. |
| Retour à la vallée | « Montre-moi où Rachel devrait retourner prélever de l’eau et explique ce que le tamis a changé. » | La personne distingue le plastique retenu des mesures des polluants persistants. Elle situe le tronçon à examiner et sait ce qu’il reste à vérifier. |

Ne pas présenter un essai assisté comme une réussite autonome. Noter les indices ouverts, les recours à la solution, l’aide extérieure et les interruptions séparément. Pour chaque blocage reproductible, conserver les étapes, l’attendu, l’observé et la révision où la correction est retestée. Collecter uniquement les informations utiles à la reproduction.

## Vérification technique

Depuis la racine du dépôt, après l’[installation](../README.md), utiliser les versions épinglées du projet.

```sh
pnpm architecture:check
pnpm typecheck
pnpm --filter @zeroemit/game check
pnpm build
pnpm test
node --test scripts/leaderboard/*.test.mjs scripts/release/licenses.test.mjs
NXF_AGENT_MODE=false node conformance/check-retry.ts
NXF_AGENT_MODE=false node conformance/check-calibration.ts
NXF_AGENT_MODE=false node conformance/check-local-levels.ts
```

Signaler chaque ligne `skip`. La comparaison avec le vrai Nextflow se fait sur une copie de travail propre, car l’enregistreur écrit le fichier de référence. Inspecter le diff de `conformance/runs.json` et signaler toute divergence avant de la traiter. Garder les empreintes des niveaux existants intactes.

Pour les vérifications navigateur, servir le build sur une origine locale dédiée. Définir `GAME_URL` avec son URL, `RC_PLAYWRIGHT` avec le chemin absolu de l’installation de `@playwright/test` et, pour Chrome déjà installé, `RC_BROWSER_CHANNEL=chrome`. Les scripts ouvrent des profils temporaires. Les captures des écrans de comparaison et de sélection de fichier sont facultatives via `RC_SCREENSHOTS`, un dossier de sortie distinct.

```sh
for check in update welcome campaign solution files field comparison panels story offline-course
do
  node "packages/game/browser/$check.mjs" || exit 1
done
```

Le parcours hors ligne utilise les solutions pour tester toutes les certifications et le fichier de progression. Il ne valide ni la difficulté ni le passage pédagogique entre les actes. Conserver les comptes rendus de ces essais séparément des résultats d’intégration.
