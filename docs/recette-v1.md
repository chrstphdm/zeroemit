# Essais de la campagne avant la version 1.0

Ce protocole complète la [feuille de route](09-roadmap.md). Il distingue ce que la machine vérifie de ce qu’une personne comprend en jouant. Les 37 missions et la fin de l’histoire se jouent dans le navigateur. Les exercices externes sont [reportés](adr/0035-campagne-navigateur.md).

## Partie observée

[Dupliquer la fiche de séance](partie-observee-v1.md) et conserver les notes hors du dépôt. Poser les questions ouvertes avant de relancer sur un nombre précis ou de montrer les contrôles du Flux.

Noter la version et le commit affichés près du choix de langue, la langue, le navigateur, la taille de la fenêtre et l’expérience préalable en programmation. Employer un profil de navigateur neuf pour préserver les sauvegardes. Demander à la personne de décrire ce qu’elle cherche. Garder ses mots et le numéro du niveau au premier blocage, sans suggérer de commande ni de solution.

| Passage | Consigne donnée à la personne | Ce que l’observateur consigne |
| --- | --- | --- |
| Début | « Raconte-moi pourquoi tu es ici, puis aide Rachel à préparer la première tournée. » | Compréhension du lien avec Rachel, de la pollution, du rôle du seuil et de la première consigne. |
| Actes 2 et 3 | « Retrouve la provenance d’une fiche, puis termine le bilan de la parcelle. » | Un débutant sans connaissances en biologie termine l’acte 3 sans aide extérieure. Noter à quel moment le flux ou la carte ont aidé. |
| Actes 4 et 5 | « Explique ce qui arrive aux déchets à la fin de ta tournée. Essaie une autre façon de la terminer. » | Lecture des entrées et sorties, des résidus et du coût. Distinguer une tournée certifiée avec la solution à zéro point d’une résolution autonome. |
| Moulin, 5.6 | « Pourquoi y a-t-il trois reçus pour deux trajets ? Montre-moi où se prend cette décision. » | Le joueur retrouve la colonne ajoutée au laboratoire, explique le cas limite et distingue les trois fichiers des trois lignes du tableau. |
| Passage 5.6 → 8.1 | « Continue l’enquête. » | Vérifier que la personne arrive au centre régional sans chercher à installer un logiciel ni à débloquer les actes en chantier. |
| Centre régional | « Comment as-tu choisi le bras de rivière à remonter ? Montre-moi la mesure qui t’a décidé. » | Observer si la personne recoupe les fichiers par identifiant malgré leur ordre différent et retrouve la sortie du tamis. |
| Pont et épilogue | « Pourquoi Rachel remonte-t-elle la rivière ? Que se passe-t-il à la pluie suivante ? Retrouve la fin après avoir fermé le jeu. » | Distinguer les six flacons traités en 8.5 du relevé ultérieur du drone. Retrouver la fin après rechargement, sans relancer le programme. |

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
```

Signaler chaque ligne `skip`. La comparaison avec le vrai Nextflow se fait sur une copie de travail propre, car l’enregistreur écrit le fichier de référence. Inspecter le diff de `conformance/runs.json` et signaler toute divergence avant de la traiter. Garder les empreintes des niveaux existants intactes.

Pour les vérifications navigateur, servir le build sur une origine locale dédiée. Définir `GAME_URL` avec son URL, `RC_PLAYWRIGHT` avec le chemin absolu de l’installation de `@playwright/test` et, pour Chrome déjà installé, `RC_BROWSER_CHANNEL=chrome`. Les scripts ouvrent des profils temporaires. Les captures des écrans de comparaison et de sélection de fichier sont facultatives via `RC_SCREENSHOTS`, un dossier de sortie distinct.

```sh
for check in update welcome music campaign solution files field comparison panels workspace word-wrap editor story offline-course
do
  node "packages/game/browser/$check.mjs" || exit 1
done
```

Le parcours hors ligne utilise « Solution » pour vérifier les certifications à zéro point et le fichier de progression. Refaire le parcours avec `RC_ENTER_REFERENCES=1 node packages/game/browser/offline-course.mjs` pour saisir la référence dans l’éditeur et utiliser « Lancer ». Dans les deux langues, vérifier le code exporté, les 100 points sans indice et l’absence de marque d’assistance. Le test vérifie aussi la lecture des notices hors ligne. Il ne valide ni la difficulté ni le passage pédagogique entre les actes. Conserver les comptes rendus de ces essais séparément des résultats d’intégration.

## Construction graphique locale

La campagne de développement reprend les quatre révisions de `release/components.json`. Les sources de BiomeRenderer et FlowRenderer vont dans `.zeroemit/biomerenderer` et `.zeroemit/flowrenderer`. Les deux révisions de Zero Emit pour les illustrations et le terrain vont dans `.zeroemit/rc-art-source` et `.zeroemit/rc-terrain-source`. Partir de copies propres de ces quatre révisions. La compilation des moteurs et du consommateur installe leurs dépendances verrouillées. Le test historique de BiomeRenderer 6.2 utilise son propre dossier, distinct de la version 6.7 du rendu HD.

```sh
(cd .zeroemit/biomerenderer && npm ci && npm run test:consumer)
(cd .zeroemit/flowrenderer && npm ci && npm run build && npm run check:visual)
pnpm typecheck
bash scripts/release/prepare-renderers.sh
export ZEROEMIT_RC_RENDERERS="$PWD/.zeroemit"
export VITE_RC_FLOW=1 VITE_RC_BIOME=1 VITE_RC_HD=1
pnpm --filter @zeroemit/game check
pnpm build
pnpm exec vitest run packages/game/src/lib/rc-renderer-contract.test.ts
node packages/game/browser/check-notices.mjs --rc
pnpm release:artifacts
```

Le manifeste identifie le jeu, les sources de la CLI et les niveaux par révision. Le ZIP contient le jeu navigateur. La CLI se construit dans la même copie de travail et reste séparée. Sans les trois variables Vite, la construction ordinaire conserve le graphe SVG et les tuiles accessibles. Son manifeste indique des références graphiques nulles.

Servir le ZIP extrait et vérifier que `build-info.json` correspond au commit attendu. Depuis la racine du dépôt, avec les variables de navigateur définies plus haut, lancer `node packages/game/browser/renderers.mjs`. Vérifier les missions 4.1, 5.1 et 8.1. À 1 100 × 600, les nœuds doivent apparaître dans le cadre dès la sélection de FlowRenderer. Le retour en SVG conserve la hauteur de l’éditeur.

Pour reproduire la bêta publique de campagne, ajouter `export VITE_PUBLIC_BETA=1` avant la construction HD. Vérifier `beta: true` dans `build-info.json`, « Zero Emit · Bêta » à l’accueil puis la mention près de la version. Vérifier aussi « Beta » en anglais. Le numéro de version reste celui de `package.json`. Le classement de développement est exclu. La [procédure Pages](RELEASING.md#bêta-publique-de-la-campagne-navigateur) fixe la révision indépendamment des prochains commits de développement.

## Mise à jour et retour arrière

Vérifier les deux archives avec `shasum -a 256 -c SHA256SUMS` dans chaque dossier de livraison. Extraire chaque ZIP dans son propre répertoire. Avec les variables Playwright ci-dessus, passer au test les deux répertoires qui contiennent `build-info.json`, dans cet ordre.

```sh
node packages/game/browser/archives.mjs ancienne/zeroemit-0.0.0 nouvelle/zeroemit-0.0.0
```

Le test sert les deux versions successivement à la même adresse locale dans un profil temporaire. Il accepte la mise à jour dans le jeu, revient à la version précédente, puis recommence la mise à jour. Après chaque changement, il recharge hors ligne et contrôle la révision, la langue, le brouillon de 1.2 et la certification à zéro point de 1.1 dans la sauvegarde exportée. Utiliser deux versions du même canal de sauvegarde.
