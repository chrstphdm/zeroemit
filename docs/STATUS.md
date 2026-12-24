# STATUS — journal d'avancement

À lire en début de session, à compléter en fin de session (entrée la plus récente en haut).

## État actuel

**Développement du 23 décembre 2026** sur [`feat/dev-v1-local`](https://github.com/chrstphdm/zeroemit/tree/feat/dev-v1-local). Les 37 missions de la [v1 navigateur](adr/0035-campagne-navigateur.md) se jouent de bout en bout sans installation. La campagne passe de 5.6 à 8.1 et se termine par un épilogue relisible en 8.5. Les cinq missions de [l’enquête du pont](adr/0036-enquete-du-pont.md) se jouent dans `main.nf`. Les anciens exercices SLURM sont archivés pour les tests du moteur. Les 14 exercices externes sont conservés en chantier et Codespaces est hors v1. [Revue des 51 missions du dépôt](revues/campagne/README.md). La version publique, la branche principale et la bêta HD ne suivent pas automatiquement cet aperçu. Les jalons historiques ci-dessous décrivent le programme initial.

**Bêta publique.** La [bêta 6](https://github.com/chrstphdm/zeroemit/pull/298) a publié la campagne `6262b52` sur [/zeroemit/](https://chrstphdm.github.io/zeroemit/). La [version servie](https://chrstphdm.github.io/zeroemit/build-info.json) identifie le déploiement effectif. La première partie observée et le traitement des retours restent ouverts ([#284](https://github.com/chrstphdm/zeroemit/issues/284), [#285](https://github.com/chrstphdm/zeroemit/issues/285)).

### 24 décembre 2026 · Bêta 6 publiée

[Déploiement Pages](https://github.com/chrstphdm/zeroemit/actions/runs/51605490455) de `0.1.0-beta.6`. Les onze corrections de l’éditeur et les douze points pédagogiques sont livrés ensemble depuis la bêta 4. La [campagne #297](https://github.com/chrstphdm/zeroemit/pull/297) reste sur `6262b522e3bbcf45edac82b199b56aa3200a510a`. Après les contrôles des deux révisions, seule [#298](https://github.com/chrstphdm/zeroemit/pull/298) a été fusionnée sur main en `27330d9`. Aucun tag ni GitHub Release.

Les contrôles Nextflow, dont les stratégies alternatives et la comparaison aux références, sont passés. La construction HD permet de terminer les 37 missions hors ligne avec et sans aide dans les deux langues. Sur le site public, Chrome a conservé les 100 points de 1.1, le brouillon de 1.2 et le son coupé lors de la mise à jour, puis au rechargement hors ligne. Le récit, les rendus, les dossiers de tâches, la recherche et les diagnostics ont aussi été vérifiés en français et anglais. Le [suivi de la revue](https://github.com/chrstphdm/zeroemit/issues/220#issuecomment-8029560375) compte 45 points livrés sur 54. Restent la séance avec une personne débutante, la reprise des blocages et sept améliorations de confort de l’éditeur.

### 24 décembre 2026 · Lots bêta 5 et 6 avant publication

La [branche de travail](https://github.com/chrstphdm/zeroemit/tree/fix/beta6-workflow-220) contient les onze points du lot 5 et les douze points du lot 6 de la [revue pédagogique](https://github.com/chrstphdm/zeroemit/issues/220). [Révision testée 485cd14](https://github.com/chrstphdm/zeroemit/commit/485cd14851647ed135f76933f88fe401f463e8f3). Le lot 6 révise quatorze missions en français et anglais. Les 37 solutions, données et options de lancement correspondent à la bêta 4. Le jeu conserve les anciens brouillons. Pour voir le nouveau départ de 4.1 ou de 5.4, ouvrir une partie neuve ou sauvegarder son travail avant de réinitialiser le niveau.

- #242, #255, #277 et #259. En 4.1, compléter le nom du fichier de sortie puis alimenter `view` directement ou via une variable. A01 et A02 ont chacun leur `treated.json`. En 4.7, distinguer la reprise native, la persistance du brouillon et le rejeu du Flux.
- #251, #276 et #257. Les exercices distinguent déclaration locale, affectation et paramètre de lancement, regroupement des chemins et renommage, puis `take:` et `.take(n)`. En 5.4 la certification vérifie aussi un relevé modifié et un troisième fichier. Les anciens départs de 4.1 et 5.4 restent testés sur leurs empreintes originales. Les nouveaux ont des tests séparés. Aucun changement de moteur.
- #256, #245 et #258. Prévoir les tâches simultanées et le nombre de reçus, expliquer le coût des stratégies puis décider quand un script suffit. Les justifications restent orales ou personnelles et ne changent pas le score.
- #260 et #283. Comparer les colonnes CSV comme texte puis comme nombres. Distinguer 12 émissions, 36 combinaisons et 6 correspondances. En 8.2 et 8.5 le critère du panneau Résultats décrit le résultat attendu avant de nommer l’opérateur une fois le critère réussi.
- #265. Après une recherche, la ligne active pouvait sortir de l’éditeur au redimensionnement. Sur 48 essais de réduction de fenêtre, 24 pertes de visibilité avant correction, aucune après.
- Nextflow 26.10.7 en local. Vérifications ciblées des déclarations et dossiers de tâche, de la reprise, des paramètres, des modules, des trois stratégies à 6, 12 et 14 crédits, des dépendances du moulin et des CSV réordonnés. En 5.2, le premier bordereau peut changer selon l’ordre d’arrivée. Sur le départ, 15 unités observées en natif et 30 dans le jeu pour deux bordereaux différents. Après regroupement, trois fichiers distincts et 69 unités dans les deux cas.
- Architecture, typage, Svelte, 1 377 tests Vitest, 18 tests Node et 44 notices du jeu HD. Sur vingt graines, 740 références acceptées et 740 départs refusés. Les 37 workflows vides et 37 copies des lignes attendues échouent. Chrome vérifie aussi les deux langues, 80 liens vers 45 destinations, 111 indices par langue, la navigation et les parcours hors ligne avec et sans aide. La mise à jour depuis `ab45ea0`, le retour et la seconde mise à jour conservent le brouillon, la langue et la certification.

Le numéro affiché reste celui de la bêta 4. Le rejeu natif intégral et les contrôles GitHub restent à faire sur la révision de livraison. La publication groupée sur Pages attend l’accord de fusion. Les quatre questions ajoutées à la [fiche d’observation](partie-observee-v1.md) sont facultatives. La séance humaine #284 et le traitement des retours #285 restent ouverts.

### 24 décembre 2026 · Lot bêta 5 préparé pour une publication groupée

La [branche de travail](https://github.com/chrstphdm/zeroemit/tree/fix/beta5-editor-220) reprend la bêta 4 et la recette hors ligne #296. Les onze corrections de la [revue pédagogique](https://github.com/chrstphdm/zeroemit/issues/220) sont réunies dans [2ff7c02](https://github.com/chrstphdm/zeroemit/commit/2ff7c026a900218e2825d74a14738d82f9d120ac). La version affichée reste `0.1.0-beta.4` jusqu’à la préparation de la prochaine livraison. Pages sert toujours `ab45ea0`. Aucun changement du moteur, des exercices ou du barème.

- #263, #286, #287 et #278 à #282. En cas de sortie vide, la console distingue motif sans fichier, filtre, valeur `null` et canal sans affichage. Le diagnostic utilise les événements de la trace terminée. Une suggestion orthographique exige un candidat unique. Cinq écritures valides dans Nextflow natif reçoivent un conseil pour le sous-ensemble du jeu. Les formes non reconnues conservent le diagnostic général.
- #264, #265 et #267. La barre du fichier permet de chercher du texte, une ligne ou une définition. En 4.8, F12 sur l’appel en ligne 89 montre la déclaration en ligne 47 et Alt+← restaure la sélection. Le module de 5.4 reste en lecture seule. La coloration et le repérage des noms sont lexicaux, sans serveur de langage. Les tableaux de données conservent leur lecteur.
- Recette locale. Architecture, typage, Svelte, 1 366 tests Vitest, 18 tests Node et notices des 44 composants du jeu HD. Sur les 37 missions, 740 références acceptées et 740 départs, 37 workflows vides et 37 copies de sortie refusés. Les agents ont vérifié les variantes ciblées avec Nextflow 26.10.7.
- Chrome sur ordinateur en français et anglais. Diagnostics, navigation, huit dispositions, parcours hors ligne avec et sans aide, liens et indices affichés. Les essais répétés couvrent 60 retours à l’appel en 4.8 et 40 retours depuis le module de 5.4. Le passage de la bêta 4 à `2ff7c02`, le retour et la seconde mise à jour préservent brouillon, langue et certification.

Pour la suite, intégrer le lot sur la construction des workflows puis vérifier ensemble les révisions depuis la dernière version publique. Le rejeu natif intégral et les contrôles GitHub restent à faire sur la révision retenue. La publication Pages demande un accord distinct. Le suivi des livraisons et les observations humaines #284 et #285 restent ouverts.

### 24 décembre 2026 · Recette du premier chargement hors ligne

Sur [#296](https://github.com/chrstphdm/zeroemit/issues/296), les scénarios Chrome attendent explicitement la fin de l’installation avant de couper le réseau. Sur deux profils neufs, le prédicat asynchrone utilisé jusque-là avait rendu la main avant la mise en cache de la page. La nouvelle vérification couvre une réponse HTML retardée et le parcours bêta 3 → bêta 4 → bêta 3 → bêta 4. Le brouillon, la langue et la certification restent intacts. Les 37 missions passent hors ligne en français et anglais avec et sans aide. Le correctif `136a05d` modifie uniquement les tests. La reprise depuis une sauvegarde de la bêta 3 a également réussi sur Pages, avec le record, le brouillon et le son coupé, puis hors connexion.

### 24 décembre 2026 · Bêta 4 publiée

La branche [fix/beta4-foundations-220](https://github.com/chrstphdm/zeroemit/tree/fix/beta4-foundations-220) part de la [campagne bêta 3](https://github.com/chrstphdm/zeroemit/pull/289). Les révisions jusqu’à `75cc4a1` modifient les explications de 20 missions en français et anglais. Les scripts, les données, les identifiants, les vérifications et le score sont conservés. [Suivi de la revue](https://github.com/chrstphdm/zeroemit/issues/220).

- #246 à #249 · Groovy, paramètres de closure, absence de clé, zéro mesuré et différence entre une valeur renvoyée et un affichage. La première station reprend la distinction entre fonction et processus.
- #237, #238, #240, #250 · chemin et contenu, indexation, ordre des fichiers, arrivée de deux équipes et décomposition du premier tuple. Le modèle de 3.2 reste gratuit.
- #241, #252 à #254, #275 · lecture JSON fournie, filtrage, paramètres ignorés, conditions de branchement, clés partagées et moment du regroupement.
- #291 et #293 · le contrôle navigateur compare chaque lien au niveau. Deux relectures indépendantes ont conduit à expliciter le tri des paires, le choix des clés et les deux emplois de `collect`.
- 1 332 tests avec les deux moteurs de rendu. 37 missions terminées hors ligne avec et sans aide dans les deux langues. Les 75 liens pointent sur 43 sections vérifiées. La [fiche d’observation](partie-observee-v1.md) permet de vérifier le transfert sur de nouveaux exemples. La séance humaine reste à faire (#284).

Les contrôles de [#294](https://github.com/chrstphdm/zeroemit/pull/294) et [#295](https://github.com/chrstphdm/zeroemit/pull/295) ont réussi. Seule #295 a été fusionnée sur main (`d748359`). Le [déploiement](https://github.com/chrstphdm/zeroemit/actions/runs/51584995928) sert `0.1.0-beta.4`, sans tag ni GitHub Release. Le [rejeu des 504 cas de la campagne](https://github.com/chrstphdm/zeroemit/issues/292#issuecomment-8032675994) a pris 15 min 46 s, contre 23 min 31 s sur la bêta 3. Le temps global reste dépendant du contrôle de la PR Pages.

### 24 décembre 2026 · Bêta 3 publiée

Le [suivi des 37 missions](https://github.com/chrstphdm/zeroemit/issues/220#issuecomment-8029560375) réunit les 54 issues de revue. Les neuf urgences ouvrent la livraison. Les étapes suivantes concernent les prérequis, le débogage puis la construction autonome de workflows.

- #235, #236, #239, #243 et #244 corrigent en français et anglais les exemples de regroupement, la distinction erreur et avertissement, la formation des paires et la lecture des entrées des stations. Les huit missions concernées conservent leurs scripts et critères de score.
- #261, #262 et #272 distinguent le diagnostic du lancement de ceux du lint, soulignent la flèche complète et maintiennent la ligne cible à l’écran quand le Flux s’ouvre. Vérification dans Chrome avec et sans retour visuel.
- #288 distingue le chemin seul d’un tuple attendu, sans élargir le langage. La sonde native de processus et le simulateur signalent tous deux une incompatibilité de tuple. Le test navigateur vérifie la visibilité du conseil et le lien vers la ligne.
- Les contrôles de #289 et #290 ont réussi. Seule #290 a été fusionnée sur main (`782d29b`), sans tag ni GitHub Release. Le [déploiement](https://github.com/chrstphdm/zeroemit/actions/runs/51574364543) sert `0.1.0-beta.3`. Après mise à jour dans Chrome et rechargement hors ligne, la sauvegarde de la bêta 2 conserve les 100 points de 1.1, le brouillon de 1.2 et le son coupé.

## Historique des jalons

- **Phase** : jalon 0 terminé (PR #1 à #8 fusionnées le 2026-12-08). Jalon 1 (mode local) : code terminé, essai par un débutant encore à faire (étape 8, par l'utilisateur), en parallèle du jalon 2.
- **Jalon en cours** : jalon 2 (jeu navigateur, actes 1 à 3). Étape 1 en cours : 1a faite (plan, ADR 0003 accepté), 1b et 1c faites (ADR 0015 à 0019 acceptés). Étape 2 faite (#31, #32). Étape 3 faite (#33). Étape 4 faite (#34, #35). Étape 5 faite (#36, #38). Étape 6 faite (#39, #40). Étape 7 faite (#41, #42, #43). Jeu publié sur https://chrstphdm.github.io/zeroemit/ depuis le 2026-12-11. Reste l'étape 8.
- **Décidé** : architecture hybride (0001), syntaxe stricte (0002), TypeScript, monorepo et Svelte 5 (0003), licences (0004), inspiration sans copie (0005), univers carte en tuiles (0006), nom Zero Emit (0007), classement sans serveur (0008), format de niveau v1 (0009), analyseur ANTLR officiel (0010), stations de traitement (0011), packs de niveaux (0012), image des stations (0013), stations en panne (0014), écran de niveau (0015), trace d'exécution (0016), progression locale (0017), bidons = sorties de workflow (0018), agents de dépollution (0019), style 16 bits pour les données (0020), parcelle en pixel art isométrique (0021, essai), frontières architecturales et indépendance de l'univers (0022), trace v2 et console synchronisée (0023), adaptateur de parcelle vers BiomeRenderer (0024), parcelle illustrée en haute définition (0025).
- **En attente** : disponibilité GitHub et domaine du nom, passage du formulaire d’issue local à une compétition publique.

## Plan initial du jalon 2

Jalon 2 (`09-roadmap.md`), dans cet ordre. Critère de passage : conformité verte sur tous les niveaux ; retours d'un testeur débutant intégrés ; un non-biologiste termine l'acte 3 sans aide.

1. **Cadrage**, sans code d'interface :
   - 1a. Ce plan ; ADR 0003 complété (framework du jeu : Svelte 5). Accepté (#25).
   - 1b. `/impeccable shape` de l'écran principal : brief confirmé (`12-ecran-de-jeu.md`), ADR 0015 accepté, maquette animée dans `docs/maquettes/`.
   - 1c. ADR 0016 (trace d'exécution), 0017 (progression locale, export, pénalité des indices), 0018 (bidons = sorties de workflow, vérification `drum`). Acceptés (#27 à #29).
2. **Simulateur, acte 1** (Groovy utile manquant : fonctions, `?:`, `?.`, `in`, `inject`, `groupBy`, `sum`, `sort`… voir `04-simulateur.md`), chaque construction avec ses tests et son cas de conformité ; niveaux 1.1 à 1.6. Jouables par les tests seulement, l'interface n'existant pas encore.
3. **`packages/game`, squelette jouable** : Vite et le framework retenu, niveaux embarqués, éditeur CodeMirror avec les diagnostics de `lintScript`, console, simulateur dans un Web Worker, vérifications, indices, progression. L'acte 1 se joue de bout en bout. Déploiement sur GitHub Pages.
4. **Monde visuel et carte** : `DESIGN.md` écrit à partir du premier écran ; carte en tuiles animée à partir de la trace d'exécution (1c).
5. **Simulateur et niveaux, acte 2** : `channel.value`, `channel.fromList`, `channel.fromFilePairs`, ordre d'arrivée.
6. **Simulateur et niveaux, acte 3** : `branch`, `groupTuple`, `combine`, `collect`, `flatten`, `toList`, options de `join` ; le niveau d'exemple `04-join-terrain` rejoint l'acte 3.
7. **Finitions** : export et import de la progression, hors ligne (PWA), choix de la langue ; `/impeccable audit` (WCAG 2.2 AA) puis `/impeccable polish`.
8. Essai par un non-biologiste débutant (par l'utilisateur), corrections.

Le test initialement prévu dans Codespaces est reporté avec les exercices externes (ADR 0035).

## Journal

### 24 décembre 2026 · Deuxième bêta de la campagne navigateur (#188)

Release Please 17.13.1 a calculé `0.1.0-beta.2` depuis la première bêta et les 17 commits suivants. La campagne reprend les quatre onglets, les corrections de progression, les exercices remaniés et les contrôles pédagogiques. La publication sur la même adresse passe par une PR Pages distincte. Vérifier la réouverture d’une partie de la bêta 1 et le rechargement hors ligne. Aucun tag ni GitHub Release.

### 24 décembre 2026 · Rejeu de contrôle du score en 4.8 (#211)

Le chargeur Node du test de tirage reconnaît les modules pédagogiques `lesson-*` importés par les contrôles du jeu. Les 18 tests locaux du classement et des licences passent sans préchargement. Aucun changement dans le navigateur ou dans le processus isolé de rejeu.

### 24 décembre 2026 · Bureau de jeu et quatre onglets (#230)

Le bureau de développement organise le volet droit en Mission, Résultats, Parcelle et Aide. Le lancement sélectionne les résultats. Le changement de vue préserve le brouillon, le défilement et le rejeu. La grille de 8.1 garde les six totaux lisibles et le bilan aligne les lignes de clé unique. Tests des onglets en français et anglais, 1 291 tests locaux, typage, architecture et Svelte conformes. Aucun changement de notation ni de publication Pages.

### 24 décembre 2026 · Se repérer dans le jeu sur ordinateur (#228)

[Revue de webdesign](revues/campagne/visite.md) sur la version HD `66fc3bb`. Trois agents en profils vierges ont certifié les trois premières missions. Deux autres ont examiné séparément la composition et les alertes techniques. Constats reproduits dans Chrome, notamment la fin de ligne masquée en 1.1, le bilan précédent après modification et la grille comprimée en 8.1. Aucune modification du jeu. Reste à confronter ces observations à la séance humaine des étapes 12 et 13.

### 24 décembre 2026 · Modification du code après une exécution au moulin (#220)

Si le joueur modifie le programme alors que l’éditeur affiche encore un schéma plus court, le Flux efface les jetons de l’exécution précédente avant de dessiner les nouvelles stations. Un scénario Chrome reproduit l’erreur de placement en 5.6 sur la révision 07a2d52 et passe après correction en français et en anglais.

### 24 décembre 2026 · Construire les chaînes du moulin et du pont (#220)

En 5.6 le joueur reçoit trois relevés du drone et doit appeler le labo et la station. En 8.2 il prépare lui-même la clé des mesures. En 8.5 il passe des 36 associations à six flacons puis à deux groupes. Le ruisseau des Roches apparaît dès 8.4. Les trois nouveaux départs et leurs solutions passent le lint et six exécutions Nextflow natives. Les tests rejouent les anciens départs archivés à l’identique et vérifient séparément les nouveaux. Aucun changement de référence, de sauvegarde ou d’empreinte historique. Les brouillons existants restent prioritaires. Une séance avec un débutant reste à organiser.

### 24 décembre 2026 · Du premier groupe aux stratégies du dépôt (#220)

Les briefings et indices FR/EN permettent de suivre les groupes en 1.5, la paire brute en 2.4, la paire à construire en 3.2 et la clé de 3.4. Les essais de 4.5–4.6 opposent consommation et partage. Plafond de 4.8, retour du tamis et résidus de 5.5 précisés. Les deux exemples de regroupement passent le lint natif. Chrome a validé les textes et le trajet direct au pont dans les deux langues.

### 24 décembre 2026 · Fin de l’enquête et reprise de campagne (#220)

L’épilogue reste accessible en 8.5. Si le joueur a commencé au centre, le bilan compte les missions restantes et revient à la première inachevée. La vérification de 4.3 nomme la limite à configurer. Parcours des 37 niveaux et accès direct à 8.1 vérifiés en français et anglais dans Chrome. La relecture garde le bouton de navigation.

### 24 décembre 2026 · Lecture à froid du premier parcours (#220)

[Synthèse des cinq lectures indépendantes](revues/campagne/premier-parcours.md) de 15a76ad. Les 37 missions et 36 transitions sont couvertes. Onze exercices rejoués dans le simulateur et un trajet direct vers la fin reproduit dans Chrome avec les 32 premières missions vierges. Typage, architecture, Svelte, 1 286 tests et 41 liens locaux vérifiés. Revue documentaire uniquement. Les étapes 12 et 13 attendent encore une vraie partie observée et ses retours.

### 24 décembre 2026 · Lecture des exemples à 1 100 px (#220)

Le bloc de code du briefing 1.5 débordait avant le premier indice. Les exemples suivent désormais la même règle de retour à la ligne que les indices. Dans Chrome, contrôle de la largeur avant et après chacun des trois indices, des 37 briefings et des débriefs dans les deux langues. Les parcours saisis et aidés passent hors ligne. Résultats et limites dans la revue de campagne.

### 24 décembre 2026 · Nouvelles données et observation de la progression (#220)

Les essais de 1.2, 1.3, 1.5, 1.6, 2.1, 3.4 et 3.7 distinguent sept raccourcis supplémentaires. Les consignes et les indices FR et EN précisent les sources, les jetons et les opérations attendues. Dix exécutions Nextflow sur les données alternatives, 1 286 tests locaux, typage, architecture et Svelte réussis. Les 37 références passent sur 20 graines. La fiche de séance est prête. Une partie avec un débutant reste nécessaire pour les étapes 12 et 13.

### 24 décembre 2026 · Choisir et vérifier une filière (#220)

Les fiches de 4.8 indiquent les usages des stations dès le départ. En 5.2, le joueur compte les émissions de collect. En 5.5, le débrief explicite le choix entre compost et crédits. Les deux défis reconnaissent le fichier traité renommé. 123 tests ciblés, six stratégies Nextflow et rejeux des 37 missions sur 20 graines vérifiés.

### 24 décembre 2026 · Équivalences des fiches et des ressources (#220)

Les fiches peuvent conserver des champs supplémentaires. Les contrôles suivent les ressources à travers les transformations, vérifient les deux formes de paires en 2.4 et le résultat en 8.1. Douze variantes réintégrées, 141 tests ciblés au vert, dont les contre-exemples sur la provenance. Suite de la PR #222.

### 24 décembre 2026 · Contrôles des données 3.3, 3.6 et 5.3 (#220)

La tournée de contrôle distingue une mesure à zéro de son absence, déplace les sites et les agents, et vérifie aussi le budget sans seuil explicite. Les deux valeurs du bloc de paramètres doivent rester celles du départ. Les deux tournées modifiées et les six lancements du tamis ont été exécutés sous Nextflow 26.10.7. 73 tests ciblés réussis. Les raccourcis de la revue échouent et les 740 exécutions de référence réussissent.

### 24 décembre 2026 · Sorties de processus dans le navigateur (#220)

Le client du jeu retire la redirection vers le mode local et guide vers la valeur de retour pour les écritures avec .out. Le moteur et son périmètre restent inchangés. Vérification sous Chrome des 37 briefings et des débriefs en français et anglais, du tuple de 3.2 et des erreurs 4.4 et 8.3 avec changement de langue. Sept variantes sous Nextflow 26.10.7 et le simulateur, 32 fichiers identiques, typage et contrôle Svelte sans erreur.

### 24 décembre 2026 · 1.5 et 3.2, prérequis sans indice (#220)

En 1.5, le briefing illustre la boucle clé/valeur et le joueur écrit le filtre puis le regroupement. Le premier essai ajoutait des lignes par tuile au départ. Les contrôles de #222 ont détecté les trois sorties modifiées. Départ d’origine restauré, test des empreintes réussi sans modifier les références. En 3.2, le briefing montre le chemin d’un relevé et les deux positions du tuple. Liens vers les paramètres de fermeture et la création de chemins, textes dans les deux langues. Départ 1.5 exécuté sous Nextflow 26.10.7, avertissement attendu pour le seuil encore inutilisé. Les 37 références et les 37 départs ont le verdict attendu sur vingt graines. Contrôle du rendu avec le lot suivant.

### 24 décembre 2026 · Revue pédagogique de la bêta (#220)

[Revue par mission](revues/campagne/pedagogie-beta1.md) sur `2eddc25`. Les 740 exécutions de référence réussissent et les 740 départs sont refusés. Les [36 variantes ciblées](../scripts/review/pedagogy-beta1.mjs) distinguent les données insuffisamment variées, les réponses équivalentes refusées et les formes non simulées. Sur Pages, 3.3 et 5.3 donnent 100 à des réponses qui échouent sur une autre entrée. En 4.4 et 8.3, une notation native conduit à un conseil de mode local inapplicable. Vérifier en priorité les aides, les contrôles de données puis les équivalences. Aucun changement de programme, de contenu jouable ou de notation. Les étapes 12 et 13 restent ouvertes.

### 24 décembre 2026 · 19, campagne 0.1.0-beta.1 (#188)

Les modules de Release Please 17.13.1 ont préparé la version configurée par `release-as` dans le manifeste et le paquet racine de la campagne, avec les notes du journal. La version s’affiche sur une ligne près de FR/EN et du commit. La première publication sur Pages affichait encore 0.0.0. Cette préparation reste indépendante de la ligne privée et ne crée ni tag ni GitHub Release. Conserver le SHA en plus de la version dans les retours. Contrôles locaux réussis en HD, typage, architecture, Svelte et 1 256 tests.

### 24 décembre 2026 · 19, nouveau thème du moulin (#202)

L’acte 5 a une nouvelle prise de 54,38 s produite avec OpenAI Sound, avec un célesta et des cordes pincées. Le raccord de boucle et le niveau intégré de −19,5 LUFS ont été contrôlés. Les cinq autres thèmes sont inchangés. Construction HD et test des six pistes hors ligne dans Chrome réussis. À réécouter au cours d’une mission.

### 24 décembre 2026 · 19, lecture de la mission et fenêtres d’acte (#214)

Sur #215, les ouvertures et les clôtures quittent la colonne de droite. Première lecture automatique puis relecture depuis l’acte. Le départ avec Rachel intègre l’ouverture de 1.1 en fin de prologue. Sortie et critères passent en tête de mission avec leurs compteurs. Parcelle et Flux repliables, le rejeu replié fournit toute la console. Chrome FR et EN, 37 missions avec et sans aide hors ligne, import, relecture des 12 scènes, quatre tailles de panneaux, rendus HD et tests clavier. Architecture, typage, Svelte, build HD et 1 256 tests réussis. Mise à jour, retour arrière et nouvelle mise à jour entre `4989af4` et `5f85831` vérifiés hors ligne avec conservation du brouillon, de la langue et de la certification. Le test distingue les anciens détails dépliés des dialogues. Lancer Vitest séparément des parcours Chrome avec rendu logiciel pour éviter les dépassements de délai. Vérifier la lisibilité et la durée d’écoute auprès des testeurs avant diffusion.

### 24 décembre 2026 · 19, six ambiances de lieu (#202)

Les six actes jouables changent de timbre et de rythme, de la valse du dépôt aux relevés nocturnes du centre. Les six MP3 originaux générés avec OpenAI Sound ajoutent 3,82 Mo au cache hors ligne. Le jeu ne décode que la piste de l’acte courant et ignore les décodages tardifs. Écoute des raccords, Chrome hors ligne, volume, silence, changement rapide, typage, architecture, build HD et 1 256 tests réussis. À faire écouter pendant une partie complète avant diffusion.

### 23 décembre 2026 · 19, certifier le raisonnement derrière les lignes (#211)

[Revue des 37 missions](revues/campagne/certification.md). Le critère bilingue `practice` complète les lignes de 35 exercices. Les défis 4.8 et 5.5 gardent leurs objectifs ouverts. Pour 3.2, imprimer le bon texte ne valide plus la mission sans un tuple reliant la fiche et le fichier de la bonne ligne du CSV. Le jeu explique l’étape manquante après le rejeu dans la console. L’ordre des clés et les noms de variables restent libres. Aucun changement de syntaxe, de moteur, de score ni de trace. Les anciennes certifications restent acquises.

Les 22 jeux de données alternatifs ajoutés passent avec les références sous Nextflow 26.10.7. Les exercices sur les stations vérifient le chemin des jetons jusqu’aux lignes affichées. Les entrées littérales de l’acte 1 et de 2.2 doivent rester identifiables pour le rejeu. Ces essais ne couvrent pas toutes les écritures équivalentes. Architecture, schéma, typage, Svelte, build et 1 256 tests réussis. Chrome FR et EN vérifie le refus de la réponse formatée, l’attribution des 100 points à une variante correcte, les 37 briefings, les panneaux et le retour à la ligne. Reste la partie observée en bêta.

### 23 décembre 2026 · 19, lecture des opérateurs (#210)

Dans l’éditeur, les caractères de `->`, `!=` et `<=` restent distincts. Aucun changement de police ou de contenu. Svelte, compilation et test Chrome du retour à la ligne à 1 100 × 600 réussis en français et anglais.

### 23 décembre 2026 · 19, contrôle natif de l’éditeur (#137, #208, #209)

Le propriétaire accepte les deux résultats natifs de la sonde `second`. Le refus de `P (2)` doit toujours porter sur 10 CPU demandés pour 8 disponibles. Sur six essais avec Nextflow 26.10.7, trois ont écrit `P a` et trois ont interrompu la session avant soumission de `P (1)`. Auparavant, le test exigeait le fichier dans tous les cas. Il le vérifie désormais octet par octet quand il est présent. Le simulateur doit toujours le produire. Les autres cas restent stricts. Les 17 tests d’admission et la sonde native passent. [Amendement de l’ADR 0029](https://github.com/chrstphdm/zeroemit/pull/209).

### 23 décembre 2026 · 19, retour visuel à la ligne (#204)

Désactivé au départ, le retour visuel se règle dans la barre du fichier ou avec Alt + Z (Option + Z sur Mac). Le navigateur retient le choix si le stockage est disponible. Les fichiers fournis en lecture seule gardent leur présentation. Chrome à 1 100 × 600 en français et en anglais vérifie la largeur, la sélection, l’annulation, le changement de fichier et la persistance. Le test simule aussi les positions AZERTY et QWERTY de Z sur Mac. Architecture, typage, Svelte et 1 184 tests Vitest réussis.

### 23 décembre 2026 · 19, documentation du briefing (#203)

Pour les 37 missions navigateur, le briefing affiche les liens nommés du pack. Le premier indice guide une recherche précise et les deux suivants restent disponibles hors ligne. Contrôle HTTP des 39 ancres sur 11 pages officielles et contrôle Chrome des 37 briefings, des liens, des 111 indices et des débriefs dans chaque langue. Svelte sans diagnostic. Les pages externes nécessitent un accès réseau.

### 23 décembre 2026 · prérequis CI de la campagne (#206)

La [PR #205](https://github.com/chrstphdm/zeroemit/pull/205) a révélé deux échecs avant la recette distante. Le paquet Apptainer de l’ADR 0034 exige `libsubid4` et `libfuse3-3`, absents de l’image Ubuntu 26.04 utilisée par `ubuntu-latest`. Le contrôle natif utilise désormais Ubuntu 24.04. Le contrat BiomeRenderer construit également les déclarations de `@zeroemit/stations` importées par le jeu. Aucun contrôle supprimé.

### 23 décembre 2026 · 19, première tournée de la bêta (#68)

Le retour du propriétaire modifie la fiche du dépôt, les deux arrêts de la pompe et la fermeture du sentier sur les berges C et D. Le seuil du camion porte sur l’huile (> 10), celui des déviations sur le total (> 20). Le carnet de 1.6 apporte la première mention de la mousse. Le tuple est expliqué en 2.4 puis repris en 3.2 et 4.2. En 2.5, le joueur branche la seconde équipe avec `mix`.

Les six anciennes variantes exécutables restent dans `conformance/archive/`. Les 158 enregistrements natifs et les 86 groupes d’empreintes existants sont inchangés. Ajout de six solutions vérifiées avec Nextflow 26.10.7 et de douze groupes d’empreintes. Architecture, typage, Svelte et suite Vitest vérifiés. Les avertissements de lint concernent les variables des exercices à compléter. Les sauvegardes utilisent les mêmes identifiants. Un brouillon antérieur peut contenir les anciennes données. Conserver une copie avant d’utiliser « Réinitialiser ». La version publique reste à `4989af4`.

### 23 décembre 2026 · 19, bêta en ligne (#188)

Fusion autorisée de la seule [PR #201](https://github.com/chrstphdm/zeroemit/pull/201) à `bb7c4b3` après validation des contrôles sur `2b8f243`. [GitHub Pages](https://github.com/chrstphdm/zeroemit/actions/runs/51408810074) construit la révision fixe `4989af4170fd`. Le site ne suit pas les prochains commits de développement. Le propriétaire transmet le lien. Aucun tag.

[Contrôle du site](https://github.com/chrstphdm/zeroemit/pull/201#issuecomment-8004393915) dans Chrome. Au premier chargement, une coupure réseau avant installation échoue. Attendre la mise en cache des 45 ressources (8 273 508 octets). Brouillon repris, notices accessibles, prologue et son vérifiés, 37 missions terminées hors ligne en français et anglais par saisie des références, export et réimport des validations. GitHub signale des actions prévues pour Node 20 exécutées sous Node 24. Les autres navigateurs et la partie observée restent à vérifier.

### 23 décembre 2026 · 19, prologue et musique (#68, #202, #188)

Les sept scènes plein écran suivent le défilement, au clavier comme à la molette (`7ba5209`, `f2e79aa`). Le dernier geste mène au [départ avec Rachel](https://github.com/chrstphdm/zeroemit/issues/68#issuecomment-8003424154) et au voilier de l’enfance (`9fd0e62`). Les liens directs et la reprise conservent leur raccourci. [Six thèmes originaux](https://github.com/chrstphdm/zeroemit/issues/202#issuecomment-8003424677) pour les actes 1 à 5 et 8 (`49fbcbe`). Web Audio joue les partitions hors ligne dès la première interaction autorisée par le navigateur. Le haut-parleur permet de couper le son et de régler le volume. Ces réglages restent locaux.

[Recette de la campagne](https://github.com/chrstphdm/zeroemit/pull/201#issuecomment-8003457533) à `4989af4`. Le contrôle du son fait partie du contenu principal au départ. Le test de « Recharger » à l’accueil utilise deux archives distinctes après des délais intermittents avec un second enregistrement du même service worker. Migration de `51e0f02` et aller-retour avec `64ffe54`, brouillon préservé. ZIP HD de 4 549 783 octets reproduit deux fois, SHA-256 `fffc8a1e14a2fc7b7b93b5a436f5f6d723e477137393aaa0f4a539b093456f2e`. Architecture, typage, Svelte, 1 177 tests Vitest, 18 tests Node et 148 exécutions hors ligne dans Chrome. Avertissement de taille Vite maintenu. La CI native de la PR porte sur le code de sa branche, sans réenregistrement natif intégral de la campagne.

### 23 décembre 2026 · 19, préparation de la bêta publique de campagne (#188)

Le propriétaire retient l’adresse existante de GitHub Pages et transmettra le lien. [PR #201](https://github.com/chrstphdm/zeroemit/pull/201) sur `main` pour publier uniquement la campagne `b94c989`, sans tag ni changement à `release/0.1`. L’accueil et le numéro de version affichent la mention de bêta en français et anglais. Le classement reste réservé au développement.

Deux constructions locales HD produisent le même ZIP de 4 542 740 octets, SHA-256 `75b8caeb9944d289a90763f5baff665344c522dd688b6d85e9fae76b44b0287a`. Architecture, typage, Svelte, 1 176 tests Vitest, 18 tests Node et 148 exécutions Chrome hors ligne, épilogue et export compris. Le test `965da14` vérifie la mise à jour, le retour arrière et la seconde mise à jour. Essai distinct d’un brouillon de la version publique `51e0f02` repris hors ligne. Avertissement de taille Vite maintenu. Aucun nouvel enregistrement natif intégral de la campagne, aucune observation humaine. [Recette avant fusion](https://github.com/chrstphdm/zeroemit/pull/201#issuecomment-8002436476).

### 23 décembre 2026 · 18, relecture, crédits et archive (#188)

Les révisions `2934a0c` et `64ffe54` précisent l’origine des scènes et des deux planches HD dans les crédits, incluent ceux-ci dans les notices et refusent la répétition du classement à la livraison. Installation figée, compilation, architecture, typage, Svelte, 1 176 tests Vitest et 18 tests Node. Vérification des 294 paires FR/EN dont 111 indices, des 32 liens de documentation des missions et de leurs ancres. Les sept PNG se régénèrent à l’identique. Contrôle des empreintes des planches et de 912 plans HD.

Deux constructions locales HD à `64ffe54` donnent le même ZIP de 4 542 681 octets. SHA-256 `3548ccf15aa728f2b23e1d8abe6518102d2ae3685320622b00ab80e2014a2085`. Les 44 composants des notices figurent dans le SBOM. L’accueil Chrome en HTTP local sans compression déclare 4 493 664 octets de ressources. Cache hors ligne de 8 256 736 octets, 45 entrées. L’avertissement Vite au-delà de 500 ko reste visible. Aucun seuil relevé, aucune dérogation accordée. Contrôle documentaire des attributions. Pas de nouvelle exécution native, de test humain ou de diffusion.

[Compte rendu](https://github.com/chrstphdm/zeroemit/issues/188#issuecomment-8002013713)

### 23 décembre 2026 · 17, périmètre de la campagne (#68)

Le test de parcours à `66923fe` vérifie les 37 missions des six actes et les quatre mentions en chantier. Sur l’aperçu `65537ff`, les 148 exécutions Chrome hors ligne, l’épilogue et le transfert des progressions passent en français et anglais. Le README, la fiche produit et le programme reprennent les décisions du propriétaire. La v1 garde les bilans personnels. Le classement reste réservé au développement. Les exercices externes, profils de calcul et cloud sont hors campagne. Liens locaux vérifiés. Aucun test humain ou natif supplémentaire. Aucun déploiement.

[Compte rendu](https://github.com/chrstphdm/zeroemit/issues/68#issuecomment-8001831271)

### 23 décembre 2026 · 16, répétition locale du formulaire et du classement (#125)

À `65537ff`, le [bilan de 4.8](11-classement.md) propose les quatre podiums en mode de développement `rehearsal` sur la boucle locale. Il affiche trois équipes fictives et prévient que le code et le pseudonyme deviendraient publics sur GitHub. Le classement en ligne est reporté. Aucune activation, collecte ou publication. Le défi 5.5 conserve son bilan personnel.

Les 16 tests du classement passent sous Linux ARM64 et macOS, dont le rejeu privé des fiches et la reconstruction du JSON public d’exemple. Les 1 176 tests Vitest, les deux tests de notices, l’architecture, le typage, Svelte et le lint natif des quatre exemples passent. Pas de nouvelle exécution native. Chrome vérifie les quatre podiums dans les deux langues, le clavier et la taille de l’éditeur. Aucun signalement axe sur le bilan ouvert hors ligne. Le module et ses données sont absents de la construction ordinaire. Avertissement de taille JavaScript supérieur à 500 ko. Pas de test humain.

[Compte rendu](https://github.com/chrstphdm/zeroemit/issues/125#issuecomment-8001741447)

### 23 décembre 2026 · 15, fiabilité du classement local (#125)

La [recette de 4.8](11-classement.md) à `7a2d7df` vérifie les limites, le rejet des réponses figées et la répétabilité de la clôture. Les 14 tests Node passent sous Debian 13.8 ARM64 et macOS. Les deux tests Vitest de comparaison avec le jeu passent sous macOS. Le rejeu refuse de démarrer quand systemd interdit les espaces de noms dans l’unité de test. L’option V8 est contrôlée, sans mesure de mémoire totale. Ni exécution sur GitHub ni test Nextflow natif. Aucun changement de syntaxe ni de niveau. Le classement en ligne reste inactif.

[Compte rendu](https://github.com/chrstphdm/zeroemit/issues/125#issuecomment-8001466003)

### 23 décembre 2026 · 14, stratégies de dépollution et enquête du pont (#68)

Les [comparaisons de stratégies](revues/campagne/strategies.md) montrent le compromis entre coût, dépollution et compost. L’[ADR 0036](adr/0036-enquete-du-pont.md) remplace les profils de calcul par cinq missions dans `main.nf`. Les anciens exercices et leurs tests restent dans le dépôt. Les brouillons et records historiques restent dans la sauvegarde, à part des nouvelles certifications.

La version HD `a98b1a2` et les tests jusqu’à `951b492` ont passé les contrôles d’architecture, de types et Svelte, 1 176 tests Vitest dont 4 425 comparaisons du rendu et 15 tests Node. Une expiration sous charge a été suivie d’une exécution complète réussie. Nextflow 26.10.7 a rejoué les dix missions concernées. Les autres traces natives sont réutilisées. Les onze scripts Chrome incluent 148 exécutions hors ligne et la relecture de la fin. Les deux canaux tiennent dans 1 100 × 600. Aucune violation axe sur dix états de l’enquête. Avertissement de taille JavaScript supérieur à 500 ko. Pas de publication publique. La partie observée et ses corrections restent à faire pendant la bêta privée.

[Compte rendu](https://github.com/chrstphdm/zeroemit/issues/68#issuecomment-8001092113)

### 23 décembre 2026 · Ordre des essais de la campagne (#68)

Le propriétaire a rattaché les étapes 12 et 13 à la bêta privée. Ces étapes restent à effectuer avant la version candidate. La comparaison de 4.8, 5.5 et 8.5 commence sur `472bd51`.

### 23 décembre 2026 · Synchronisation continue de la campagne (#68)

Le [protocole de coordination](../CLAUDE.md#protocole-de-coordination-github) prévoit désormais de récupérer les références à la reprise et de pousser chaque lot vérifié dès son commit sur sa branche de travail. Comparer les SHA après le push. La copie locale de `main` a rejoint `origin/main` à `51e0f02` par avance rapide. La campagne reste sur `feat/dev-v1-local`.

### 23 décembre 2026 · Partage de la branche de développement (#68)

Le propriétaire a autorisé le push de la campagne sur `origin/feat/dev-v1-local`, issue de `51e0f02`. Le jeu vérifié à l’étape 11 reste celui de `fa94986`. Seule la documentation a changé depuis. La fiche de séance est vierge et les notes de test restent hors du dépôt. Le partage de cette branche ne déclenche ni fusion, ni livraison, ni déploiement. L’étape 12 reste ouverte.

### 23 décembre 2026 · Étape 12 · Partie observée en attente (#68)

La [fiche de séance](partie-observee-v1.md) accompagne le protocole. L’aperçu local reste à `fa94986`. Une copie anonyme vierge est préparée hors du dépôt. La validation nécessite une personne débutante sans formation en biologie. Aucune séance humaine n’est consignée sur cette révision. La ligne 13 attend les observations.

### 23 décembre 2026 · Étape 11 · Interface de bureau (#68)

La [revue Socrate et Impeccable](revues/campagne/interface.md) documente la correction du Flux de 5.6, le clavier et la consigne de 4.3. La révision locale `fa94986` passe les contrôles d’architecture et de types, 1 168 tests Vitest et 15 tests Node. Dans Chrome, huit dispositions à quatre tailles, 37 missions en français et anglais à zéro et à 100 points, sauvegardes, fichiers, carte, molette et épilogue vérifiés. Aucune violation axe détectée sur douze états. La hiérarchie des titres reste à observer. Vite signale des bundles volumineux. Pas de nouvel enregistrement Nextflow pour ces modifications d’interface, ni d’audit exhaustif au lecteur d’écran.

[Compte rendu](https://github.com/chrstphdm/zeroemit/issues/68#issuecomment-8000166531)

### 2026-12-23 — V1 · Étape 10 · Carte et Flux (#68)

Le confluent de 8.2 se trouvait dans un champ. La révision locale `61dc113` aligne le repère sur les deux bras de la rivière et conserve la même carte entre les six actes. Le parcours de capture attend le décodage du fond. Revue `275712c`.

Les 37 missions et les écrans d’acte passent en français et en anglais, incluant la progression, le départ et l’arrêt du drone, l’option de réduction du mouvement et les six itinéraires. Chrome confirme la navigation à 1 100 × 600 et le repli SVG. Svelte et 113 tests ciblés passent. Les 4 143 positions de la console et du rendu concordent sur trois graines par mission. Captures locales conservées. Les longs graphes demandent un défilement ou un agrandissement. Aucun essai humain à ce stade. Aucun code envoyé. Suite en 11 sur les panneaux et l’accessibilité.

[Compte rendu](https://github.com/chrstphdm/zeroemit/issues/68#issuecomment-7999717736)

### 2026-12-23 — V1 · Étape 09 · Finir dans le jeu (#68)

Le propriétaire retient pour la v1 un parcours entièrement jouable dans le navigateur. Les 14 exercices externes existants sont gelés hors v1. Le report de Codespaces à la bêta privée est remplacé par le report des ateliers. Aucun Codespace créé.

Le leader Claude a relu l’enquête. Trois relectures détaillent les 51 missions, acte par acte, en français et anglais. Trente-trois fichiers de niveaux corrigés, programmes, contrôles et données inchangés. Les lots de relevés, les mesures du sol et les prélèvements d’eau sont distingués. Le moulin passe au centre régional en 8.1. Après 8.5, Rachel suit la piste en amont et le drone revient après la pluie. Les réparations sont racontées, sans score supplémentaire. Épilogue relisible.

- Jeu HD local `856b3e8`, documentation `e67c255`. Les relectures en cours avant le report ont aussi documenté le cache 6.3, la révision Git de 6.6, les tables fournies en 6.7 et le désaccord des séparateurs en 7.1.
- Architecture, types et Svelte réussis. 1 167 tests Vitest et 15 tests Node passent. Le contrat graphique a dépassé 5 secondes lors du premier passage sous charge, puis réussi seul et avec la suite limitée à trois workers. Les 4 143 positions concordent.
- Dix parcours Chrome réussis. 37 missions dans les deux langues, hors ligne avec scores de 0 et 100, export et import, relecture de l’épilogue après rechargement sans réseau à 1 100 × 600 et 1 440 × 900. ZIP local. Avertissement de taille du bundle Vite. Les tests de compréhension avec débutants restent ouverts.

Pas de push, de fusion, de CI distante ou de publication du jeu. Prochaine vérification en 10 sur la continuité graphique, le drone et les traces du Flux.

[Compte rendu](https://github.com/chrstphdm/zeroemit/issues/68#issuecomment-7999574013)

### 2026-12-23 — V1 · Étape 08 · Reprise sur Linux AMD64 (#68)

Sur Ubuntu 24.04 AMD64 émulé par QEMU, CLI et niveaux de `350d159`, la méthode documentée en `81f5082` conserve 300 fichiers de la partie macOS, dont le succès de 6.1, le brouillon et le premier indice de 7.1. Le diagnostic passe. Construction à froid du SIF par la CLI et réemploi vérifié par SHA-256, taille, inode et date. Trois tâches en 7.1 et six en 7.2, sans échec, et les réussites sont enregistrées. VM supprimée.

Nextflow tourne avec `NXF_OPTS="-XX:TieredStopAtLevel=1 -XX:ActiveProcessorCount=3"`. En 7.2, après six tâches réussies, la première exécution de nf-test est restée occupée plus de 100 s avant le début de la suite. Relance complète réussie avec `NFT_JAVA_ARGS="-XX:TieredStopAtLevel=1 -XX:ActiveProcessorCount=3 -Xmx1g"`. Cause non établie, aucune performance matérielle déduite. Codespaces et son essai débutant reportés en 19 à la demande du propriétaire (`1a8835d`). Aucun accès distant ou push.

[Compte rendu](https://github.com/chrstphdm/zeroemit/issues/68#issuecomment-7999149841)

### 2026-12-23 — V1 · Étape 07 · Recette technique des 51 missions (#68, #97, #137)

Révision locale `350d159` du jeu, de la CLI et du pack. La branche de suivi reprend les mêmes sources à `39b8458`. Le test supplémentaire de score est dans `fd35e17`. Les contrôles de 06 portent sur le même programme.

- Dix parcours Chrome réussis. En français et anglais, 37 missions jouées en ligne et hors ligne. Sur le ZIP HD, deux parcours hors ligne distincts vérifient 100 points avec la référence saisie dans l’éditeur et 0 avec « Solution », l’export puis l’import dans un navigateur vierge. La migration depuis `f184753` conserve la réussite de 1.1, le brouillon de 1.2 et la langue après une nouvelle ouverture hors ligne.
- Nextflow 26.10.7 a régénéré les 153 enregistrements et les 340 exemples dans une copie propre. Aucun écart sur les deux fichiers de référence. Les 170 tests ciblés de conformité, d’exemples et d’empreintes passent. Les sondes de relance et d’étalonnage passent également.
- Départs et solutions avec nf-test 0.9.5. Douze exercices réussis sur macOS. Les deux lignes ignorées sur cet hôte, 7.1 et 7.2, ont été rejouées avec succès sur une VM temporaire Ubuntu 24.04 ARM64 avec Apptainer 1.6.1. Trois et six tâches conteneurisées. Deux cycles `watch --once` réussis sans changement du SIF. La VM a été supprimée.

La recette automatisée laisse ouverts Linux AMD64 et Codespaces en 08, puis les essais humains. Aucun code publié, aucune fusion ou livraison.

[Compte rendu](https://github.com/chrstphdm/zeroemit/issues/68#issuecomment-7998683089)

### 2026-12-23 — V1 · Étape 06 · Campagne et rendu HD (#97, #68, #137)

La branche locale `feat/v1-06-campaign-hd-local` à `350d159` réunit la campagne de `74674ff` et les adaptateurs graphiques de `0c02164`. Le manifeste donne le commit du jeu, les arbres sources de la CLI et des niveaux, les quatre références graphiques, les 37 missions navigateur et les 14 exercices locaux. La CLI reste distincte du ZIP du navigateur. SHA-256 du ZIP HD `7a0c037f6caba1eac5d4acfab07dee332e0e90c11be9543e7857daf88ba1a8e8`.

Les deux moteurs passent 4 143 comparaisons de position sur les 37 solutions, avec leur profil et leur infrastructure. Les atlas passent 456 comparaisons de densité sur 912 plans. Après correction du graphe initialement hors cadre à 1 100 × 600, Chrome vérifie sur le ZIP extrait la carte, le numéro de version, la révision, le graphe détaillé et le retour en SVG sans réduction de l’éditeur en 4.1, 5.1 et 8.1.

Architecture, types, Svelte, compilations ordinaire et HD, 1 167 tests Vitest, 15 tests Node et notices validés. Avertissement de taille du bundle inchangé. Neuf remarques de typographie et de rayons sur les styles existants restent à examiner en 11. Aucun push, aucune fusion ni livraison externe. La bêta reste séparée. Suite en 07 pour les parcours complets et la CLI.

[Compte rendu](https://github.com/chrstphdm/zeroemit/issues/97#issuecomment-7998191455)

### 2026-12-23 — V1 · Étape 05 · Bêta HD (#97, #197)

La base `release/0.1` est toujours à `80123e4`, la tête distante à `7c9669c`. Le conflit porte sur `release/components.json`. La reprise locale `f310111` et les contrôles de `ad09368`, `09f14bd` et `599d4cd` conservent les références de BiomeRenderer `4bedd9b3`, FlowRenderer `78fc260b`, des illustrations `dde83f0b` et du terrain `9d065f27`.

Deux ZIP issus de `599d4cd` dans des répertoires distincts différaient. Les classes CSS des composants Svelte externes dépendaient du chemin de construction. Le correctif local `0c02164` sur `test/v1-05-beta-local` fixe la racine du compilateur au dépôt et permet aux contrôles Chrome de cibler une archive avec `GAME_URL`. Deux constructions sur macOS ARM64 dans deux répertoires distincts, avec les mêmes moteurs compilés, donnent le même ZIP, SHA-256 `7e42cafb026ca4fe5ebf703d645fcb5c10160da687b47a74557258db118bc142`.

- Contrats distincts des versions 6.2 et 6.7 de BiomeRenderer, 761 tests réussis, architecture, types, Svelte et compilation validés. L’avertissement de taille du bundle subsiste. Les 44 composants des notices se retrouvent dans le SBOM.
- 648 plans HD et 324 comparaisons exactes de densité. Chrome vérifie les 26 missions dans chaque langue dès le premier rechargement hors ligne, avec progression, Flux, repli SVG, défilement, zoom, éditeur et solution à zéro point.

Aucun push, aucune fusion ni livraison. Le conflit reste sur GitHub. La bêta reste séparée de la campagne de 51 missions. Prochaine étape sur une copie locale de cette campagne.

[Compte rendu](https://github.com/chrstphdm/zeroemit/pull/197#issuecomment-7997942890)

### 2026-12-23 — V1 · Étapes 01 à 04 · Simulateur réuni (#137)

Sur la base `51e0f02`, validation séquentielle des branches locales [#198](https://github.com/chrstphdm/zeroemit/pull/198#issuecomment-7997598379) à `ab45587`, [#199](https://github.com/chrstphdm/zeroemit/pull/199#issuecomment-7997631843) à `df74216` et [#200](https://github.com/chrstphdm/zeroemit/pull/200#issuecomment-7997676668) à `40a629a`. Réunion locale dans `test/v1-04-simulator-local` à `c98d10c`. Tests repris dans la campagne à `7f60930`.

Après la revue croisée sans point bloquant, ajout des contrôles de capacité CPU hors limites et correction de la description de l’ordre simulé. La sonde manuelle `node conformance/check-resource-admission.ts` après compilation couvre désormais cinq cas, dont la capacité exacte, une deuxième tâche refusée et une demande de 4,5 Go par profil avec étiquette. Les fichiers produits et les causes des refus correspondent à Nextflow 26.10.7 sur les deux versions. Les capacités du poste sont fixées par le niveau. La sonde ne qualifie ni leur remplacement via le fichier de configuration du joueur ni les directives qui examineraient un nom de fichier renommé par stageAs.

- 938 tests réussis sur la réunion, 1 166 sur la campagne. Architecture, types, Svelte et compilation passent. Avertissement de taille du bundle inchangé.
- Rejeu natif ciblé des chaînes et entiers, dont l’erreur volontaire isolée, sans modification de référence. Les tests de conformité utilisent 20 graines. Les cinq sondes de l’acte 4 passent. Les 621 empreintes historiques restent intactes.
- Par rapport à `e75074d`, sorties enregistrées, empreintes et rapports de couverture identiques après recalcul. 31 exemples refusés contre 73 sur la base de départ.

Pas de push, fusion ou CI distante. La recette complète de campagne reste à faire. La suite concerne la bêta graphique #197 sur sa propre base.

[Compte rendu](https://github.com/chrstphdm/zeroemit/issues/137#issuecomment-7997783340)

### 2026-12-23 — V1 · Étape 03 · Bornes des entiers (#137, #200)

Reprise de `966d1bc` et `58e62d2` sur `51e0f02` dans `fix/v1-03-integers-local`. Le commit local `40a629a` ajoute trois tests de refus pour `Integer.valueOf`, repris dans la campagne à `4ab7c05`. Avec Nextflow 26.10.7, lint et enregistrement des 38 lignes valides et de l’échec isolé réussis, sans changement des références. Comparaison sur 20 graines. Huit sondes locales complémentaires confirment les deux débordements, le texte invalide et le maximum signé pour `parseInt` et `valueOf`.

903 tests de la branche et 290 tests ciblés dans la campagne réussis. Architecture, compilation, Svelte et types validés sur la branche. Avertissement de taille du bundle inchangé. Pas de push, fusion ou CI distante. Suite prévue en 04 pour la couverture et le rejeu combiné.

[Compte rendu](https://github.com/chrstphdm/zeroemit/pull/200#issuecomment-7997676668)

### 2026-12-23 — V1 · Étape 02 · Chaînes de caractères (#137, #199)

Sur la base `51e0f02`, reprise locale de `4c7bd07` et du correctif `99511fe` sur `fix/v1-02-strings-local`. L’arbre obtenu à `df74216` est identique à celui du correctif. Nextflow 26.10.7 valide et rejoue les deux cas. Les 106 lignes historiques et les 56 lignes supplémentaires sont identiques aux références de la campagne. Les quatre dernières réponses sont `abc`, `B`, `null` et `2:b`, y compris l’entrée vide et la numérotation depuis zéro.

893 tests réussis, dont la conformité sur 20 graines. Architecture, compilation, types et Svelte passent. L’avertissement de taille du bundle subsiste. Aucun changement de référence après enregistrement. Aucun push ni fusion. La couverture combinée sera recalculée en 04 après les entiers de #200.

Retour de revue sur 01 reçu via la liaison Claude. Le leader et member_A ne signalent aucun blocage. La limite mémoire du YAML est déjà traitée par `ab45587`. Reprendre en 04 les réserves sur les valeurs à la limite du poste, la configuration, les refus après réveil et la description de l’ordre simulé.

[Compte rendu](https://github.com/chrstphdm/zeroemit/pull/199#issuecomment-7997631843)

### 2026-12-23 — V1 · Étape 01 · Poste simulé (#137, #198)

Reprise locale de `cec14d3` sur `origin/main` à `51e0f02`. Le conflit concernait uniquement le journal, dont les deux historiques sont conservés. Les correctifs `4f068cb`, `f8d0f77` et le diagnostic YAML `84a28c7` sont repris à l’identique. La branche locale `fix/v1-01-admission-local` aboutit à `ab45587`. La campagne `86afb79` intégrait déjà ces protections.

- 913 tests réussis sur la branche isolée et 1 156 dans la campagne. Architecture, types, Svelte et compilation passent dans les deux cas. Avertissement de taille du bundle inchangé.
- Les 621 empreintes historiques restent identiques. La campagne ajoute 253 empreintes. Aucune référence réécrite.
- Le YAML refuse 8 192 TB à la clé mémoire, et un appel direct à `run()` renvoie une erreur contrôlée. La sonde native sur les deux branches retrouve les messages de Nextflow 26.10.7 pour 12 CPU sur 8 et 6 Go sur 4. Aucune tâche exécutée dans ces deux cas.
- Une trace locale supplémentaire sur deux tâches de 3 Go avec quatre CPU confirme l’absence de chevauchement à 4 Go et un chevauchement à 6 Go. La durée du jeu reste simulée.

Aucun push, aucune fusion, aucune relance de CI distante. La PR distante conserve son conflit. La validation porte sur la copie locale. Suite prévue sur #199.

[Compte rendu](https://github.com/chrstphdm/zeroemit/pull/198#issuecomment-7997598379)

### 2026-12-23 — Plan de suivi séquentiel de la v1 (#68, #97, #137, #188)

Le [plan de suivi](suivi-v1.md) détaille les cinq priorités de la feuille de route en 21 étapes et garde trois options visibles. Les PR #198 et #197 sont en conflit sur deux bases différentes. Les essais isolés antérieurs restent des références. Aucune étape de la version commune n’est comptée comme validée. La première intervention prévue porte sur #198. Contrôles effectués sur la séquence, les liens locaux et le chargement du pack (37 missions navigateur et 14 locales, aucune anomalie de chargement). Les tests du jeu, de Chrome et de Nextflow n’ont pas été relancés. Planification documentaire uniquement, sans changement du jeu, des branches distantes ni des versions déployées.

### 2026-12-23 — Table d’étalonnage du projet en 6.7 (#68)

`272963e` ajoute « Cinq unités d’écart » en français et anglais. Le premier lancement depuis le dossier de l’exercice affiche les mesures correctes mais nf-test échoue depuis son propre dossier. Le joueur répare le chemin de `assets/calibration.tsv` en utilisant `projectDir`. Les six tâches du drone et du laboratoire partagent une seule table. Le cache de dépôts Git de 6.6 et l’image SIF de 7.1 gardent leurs rôles distincts.

Avec Nextflow 26.10.7 et nf-test 0.9.5, la CLI reproduit la panne puis valide la correction. Le [contrôle de portabilité](../conformance/check-calibration.ts) utilise un répertoire de lancement concurrent et inverse les lignes d’une copie du barème en modifiant les deux corrections. Les six mesures suivent le fichier du projet. Deux appels de `sync` sur la copie locale ajoutent un exercice puis aucun. Le pack contient 51 missions réparties sur neuf actes.

Architecture, types, Svelte, build, 1 156 tests Vitest et 15 tests Node réussis. L’avertissement Vite sur la taille des fichiers persiste. Seul le nouvel exercice a été rejoué en natif lors de cette passe. Les autres exercices, les parcours Chrome et la CI distante n’ont pas été relancés. Le navigateur et la bêta HD restent inchangés.


### 2026-12-23 — Cache des projets en 6.6 et Apptainer en 7.1 et 7.2 (#68)

- `d1b6fc4` explique en français et anglais le cache Git de Nextflow, le dossier de l’exercice et les sorties des tâches. Avec un cache `NXF_ASSETS` temporaire, la commande de Charles à la révision `51e0f027` apparaît dans `nextflow list`. La référence embarquée, jouée hors ligne, produit les mêmes lignes sans peupler ce cache. Le dossier de ressources `assets/` interne à un pipeline reste un sujet distinct.
- `f2e531e` remplace le moteur Docker des kits par [Apptainer](adr/0034-apptainer.md). Le premier `watch` construit un SIF dans `~/.cache/zeroemit/`. Le [guide](05-mode-local.md#kit-apptainer) distingue les prérequis Linux et les limites des conteneurs imbriqués. Les anciens dossiers d’exercices sont préservés.
- Les 13 exercices locaux passent sous Nextflow 26.10.7 et nf-test 0.9.5. Onze sur macOS, deux sous Ubuntu 24.04 ARM64 avec Apptainer 1.6.1 sans Docker. La VM temporaire a aussi validé les deux échecs de départ, trois puis six tâches conteneurisées après correction et deux cycles `watch --once`. Elle a ensuite été supprimée.
- Architecture, types, Svelte, build, 1 155 tests Vitest, 15 tests Node et syntaxe des scripts vérifiés. Vite conserve son avertissement de taille. Aucun déploiement. L’exécution sur GitHub Actions AMD64 et dans Codespaces reste à vérifier. Le navigateur conserve son aperçu précédent, les changements concernent la CLI. Le bonus SLURM réel reste ouvert, sans scénario Docker Compose retenu.


### 2026-12-23 — Relevés, ordres et reçus de la tournée (#68)

Les révisions locales `9772d0e`, `12eaedb` et `1285965` reprennent 38 missions en français et anglais. Le premier script reprend trois valeurs à la main. Le joueur rencontre ensuite les chemins, la lecture des relevés et les feuilles de mission avant de pouvoir programmer les stations. La [proposition 0033](adr/0033-fichiers-de-terrain.md) documente la séparation entre le workflow, les appareils simulés et les fichiers observables.

- `ea8f253`, `641f01b` et `fc32a1e` ajoutent la mission 5.6. Nextflow 26.10.7 confirme les six liens entre tâches et les plafonds de deux exports et d’un traitement simultané. Le départ échoue sur la colonne manquante, avec un avertissement de lint pour la variable inutilisée. La solution livre neuf fichiers et trois reçus, dont un maintien au quai. Les empreintes antérieures sont inchangées.
- `7ea018e` ajoute au sélecteur les exemples du niveau, sans exposer la solution. Les tableaux simples et leurs sources brutes s’ouvrent dans la place du code. Les entrées restent consultables après modification du brouillon, les résultats périmés disparaissent.
- Contrôles locaux réussis sur le code intégré. Architecture, types, Svelte, build, 1 155 tests Vitest, 15 tests Node, comparaison native 5.1 et 5.6, relance 8.3, 11 exercices locaux et dix parcours Chrome dont 37 missions hors ligne en français et anglais. Vite signale encore des fichiers de plus de 500 ko. Les huit avis Impeccable portent sur des tailles et rayons déjà présents dans App.
- Restent les exercices Docker 7.1 et 7.2, la [partie observée](recette-v1.md), le bonus 8.6 et le cloud reporté. Le matériel reste simulé. La campagne et son archive restent locales.

### 2026-12-23 — Revue de campagne, panneaux et dénouement local (#68, #136)

Les sessions du leader ont relu le récit, les 48 missions de `c9f9536` et l’interface de bureau. La [synthèse](revues/campagne/README.md) et les [49 décisions par niveau](revues/campagne/niveaux.md) incorporent les contre-vérifications et la nouvelle finale (`8a9c76e`). En 6.2, nf-test contrôle déjà les noms de tâches. En 8.1 le simulateur rejette déjà l’exécuteur local. La dernière colonne du bilan est dans le cadre. Le débordement à 1 100 × 600 était reproductible.

- `79ccf0d` ajoute les commandes de liste, de console et de mission dans l’en-tête. Les panneaux se rouvrent à chaque chargement. La disposition compacte conserve l’éditeur, le Flux et les commandes de progression. Huit combinaisons essayées sur quatre formats de bureau. Neuf parcours Chrome, dont la campagne hors ligne dans les deux langues. Le détecteur Impeccable a émis neuf avis sur les tailles de police et les rayons.
- `a7a0cf6` rattache les mesures à la pluie, donne une raison de rappeler le drone et retire plusieurs réponses des consignes. `593a8d1` ajoute `launch_view.extra_tile` en 2.1, compatible avec les lancements existants. Une liste figée de huit fichiers échoue. Nextflow 26.10.7 confirme les deux lancements sans changement de la référence primaire.
- `8125a7a` ajoute 10.3. Les cinq sites, la collecte et l’absence de rejet sont contrôlés, y compris les pannes du filtre. La fin de 8.5 oriente vers les exercices locaux (`0e8008a`). Pour compléter un dossier existant, utiliser `zeroemit sync`. Cette commande conserve les fichiers installés, y compris les anciens textes.

Architecture, types, Svelte, build, 1 113 tests Vitest et 15 contrôles Node réussis. Deux délais dépassés lors de la première exécution en parallèle, suite complète verte avec trois workers sans modifier les délais. Nextflow et nf-test ont vérifié 11 exercices locaux. 7.1 et 7.2 ignorés faute de Docker. Pas de nouvel enregistrement natif exhaustif du navigateur. Le build conserve son avertissement de taille. Aucun test humain ajouté.

Le propriétaire reporte le cloud, donc l’acte 9 et les trois profils de 10.2. Le bonus SLURM réel 8.6, les recettes débutant et la mise en service du classement restent ouverts. La branche locale n’est ni publiée ni étiquetée. Le numéro de version reste géré par le circuit de publication.

### 2026-12-23 — Six relevés sous le saule et le budget du pont (#137, #68)

La campagne de développement compte 36 missions navigateur et 12 exercices locaux. La mission 8.4 (`0ad20b8`, `c376342`) limite la file partagée du profil SLURM avec `executor.queueSize`. Le drone revient sous le saule avec une botte jaune. Au pont des ateliers, deux portoirs de trois flacons ouvrent 8.5 (`9612e29`, `61ded78`). Le bilan repliable compare les profils solo, duo et relay. Une réservation coûte le nombre de cœurs multiplié par la durée simulée, même pour les tentatives qui échouent. La clôture prépare le passage aux archives de l’autre côté de la frontière.

Le leader a relevé deux pièges. Une réservation de CPU peut reproduire le bon pic sans borne explicite. La validation contrôle donc aussi la limite résolue dans le profil et l’absence de réglage global. Le relevé du saule ne clôt plus l’acte. Le niveau suivant confronte les deux côtés du pont à la même heure.

Les 1 110 tests Vitest, les 15 contrôles du classement et des licences, les types, Svelte, le build et l’architecture passent. Nextflow 26.10.7 valide les deux programmes et configurations de départ et de référence ainsi que les trois profils. Nouvel enregistrement ciblé de 8.2 à 8.5 et de quatre configurations. Sonde de reprise native réussie. Seules les références et les empreintes des nouveaux cas sont ajoutées. Les programmes tournent localement et les profils SLURM sont inspectés sans soumission. Les durées et les coûts restent simulés.

Huit parcours Chrome passent en français et anglais selon le scénario, dont les 36 missions hors ligne avec export et réimport. Les comparaisons de 4.8, 5.5 et 8.5 restent accessibles au clavier, sans déplacement de l’éditeur. Les dessins sont reproductibles. Avertissement de taille du bundle inchangé. Pas de nouvelle recette humaine ni de rejeu exhaustif de tous les exercices locaux. Prochaine étape de la feuille de route, le bonus local 8.6 et le choix de l’exécuteur de 9.1. Le cloud et la limitation du débit de soumission attendent des décisions séparées. Pas de push, bêta HD inchangée.

### 2026-12-23 — Le drone sous le pont (#68)

Dans la version de développement, `b527a31` montre le drone de surface à quai en 4.2. Le PC affiche la liaison rétablie vers A02 lors de la certification. Dans le briefing de 4.3, le drone remonte le courant et recueille une bouteille. Le départ dure 3,2 secondes et se rejoue en rouvrant le briefing. Le réglage de mouvement réduit affiche directement la scène finale. Les trois nouveaux dessins sont reproductibles avec Node 24, les deux vues du bureau restent identiques. La scène appartient au récit. Les tuiles, la trace du tamis, les scores et les programmes sont inchangés.

Les 1 083 tests Vitest, les 15 tests du classement et des licences, les types, Svelte, le build du jeu et les frontières passent. Huit parcours Chrome passent, dont les 34 missions en français et en anglais hors ligne, l’export et la reprise. Contrôle du départ et du retour au briefing au clavier, du mode réduit et du cadrage de 1 100 × 600 à 1 920 × 600, avec 1 280 × 720 et 1 440 × 900. Le contrôle visuel signale six écarts existants de taille de police et de rayon ailleurs dans App.svelte. Avertissement de taille du bundle inchangé. Pas de nouveau rejeu Nextflow ni d’essai humain. À observer en séance, la distinction entre le ramassage en surface et le tamis qui traite la terre. Aucun push ni changement de la bêta HD.

### 2026-12-23 — Le PC de l’association (#68)

Dans le prologue bilingue de sept pages, le joueur développe des logiciels et découvre Nextflow pour aider Rachel. L’équipe ramasse les déchets à la main. Les essais photographiés du tamis expliquent les relevés d’avant et d’après, même pendant l’arrêt de la station. Le script de réception bloqué sur la fiche du dépôt revient en 2.1. Le premier démarrage du tamis et la destination manquante du drone se résolvent en 4.1 et 4.2. Le trajet du drone fait partie du récit. La simulation traite les lots de terre au tamis.

La révision locale `1e2f5b3` reprend les ouvertures des actes 1 à 5 et huit missions. Deux vues du PC dessinées en pixels se répondent entre la page 6, le premier briefing et 4.3. Les deux images sont reproductibles avec Node 24. Après relecture du leader, la réparation revient au joueur et la destination correspond à A02. Les données, programmes, contrôles et objectifs des huit missions sont inchangés par rapport à `3812aeb`.

Les 1 083 tests, le typage, Svelte, la compilation, les contrôles d’architecture et les deux tests de licences passent. Vérification des sept pages dans Chrome à 1 100 × 600, 1 280 × 720 et 1 440 × 900. Le parcours des 34 missions navigateur en français et anglais passe hors ligne avec export et réimport. La mise à jour du cache, la reprise, le clavier et les liens directs sont vérifiés. Avertissement de taille de bundle inchangé. Pas de nouveau rejeu Nextflow ni d’essai humain pour cette révision narrative. Aperçu de développement seul, bêta HD inchangée. Aucun push.

### 2026-12-23 — Reprises du tamis, deux nouvelles missions locales et tirage de clôture (#137, #68, #125)

Dans la branche de développement, 34 missions navigateur et 12 exercices locaux. Les photos du moulin font le lien entre 5.5 et 8.1 avec ou sans les exercices locaux (`3d81869`). Le clic sur une station du flux amène à la ligne du programme fourni en lecture seule (`8878106`). La hauteur de l’éditeur et le brouillon de configuration sont conservés.

Le profil de 8.2 ne peut plus laisser les directives de ressources actives au lancement par défaut. En 8.3, `6e96a0c`, `3ed555c`, `c36a291` et `6e101bb` distinguent l’échec du premier essai et la sortie unique du second. Nextflow 26.10.7 confirme les demandes de 4 puis 8 Go sur un échec local contrôlé. Le besoin de 6 Go et le temps de file sont simulés. Le contrôle natif local inclut les refus de ressources et la relance (`06fffdf`). Aucun accès à SLURM.

En 6.6, Charles transmet une révision Git précise (`b2be96d`). Lancement vérifié avec `file://`, `-r` et `-main-script` sur le clone existant. Une copie de référence permet de continuer hors ligne. La connexion Java directe à GitHub a expiré. Le lancement distant ne fait pas partie des contrôles automatiques. En 10.1 (`e7a12c6`, `6d22ea6`), le joueur compare deux ruisseaux. Un second jeu de mesures vérifie le sens amont-aval. Une réponse figée et le contournement du tamis échouent. Un certificat incomplet ne détecte toujours pas la panne, comme attendu. Le plan du bassin indique où poursuivre l’enquête.

`zeroemit sync` ajoute les nouveaux exercices sans remplacer ceux déjà installés (`7fe63b8`). Essai depuis le pack de `6bf7725` avec un brouillon et un indice. 179 fichiers conservés à l’octet près, deux ajouts, deuxième passage sans écriture, puis certification de 6.6 et 10.1 par `watch --once`. L’accès direct à la dernière mission signale les autres exercices en attente (`73781ae`).

Le classement local de 4.8 peut tirer trois variantes à la clôture (`75522ca`). Deux rejeux identiques et égalité avec les quatre moyennes du jeu sur trois stratégies. Le fichier privé reste chez l’organisateur. Isolation macOS vérifiée. Le formulaire, la collecte et la publication GitHub restent inactifs.

Les contrôles d’architecture, le typage, Svelte, la compilation et les 1 083 tests passent. La génération du parseur et du schéma ne produit aucun diff. Les neuf sondes natives passent en local. Les 15 tests du classement et des licences passent. Les 34 solutions navigateur rejouées en natif reproduisent les références. Le lint valide leurs 38 fichiers. Les départs conservent l’erreur à réparer en 1.6 et 16 avertissements. Le parcours Chrome en français et anglais vérifie les 34 certifications hors ligne, l’export et l’import. Dix exercices locaux passent sous Nextflow et nf-test 0.9.5. Docker est absent pour 7.1 et 7.2. Les essais humains, l’isolation Linux et l’exécution des workflows sur GitHub restent à faire. Avertissement de taille des bundles inchangé. Aucun push, aucune fusion, aucune publication du jeu. La suite du centre régional et le cloud attendent les décisions par extension.

### 2026-12-23 — Fin de la vallée et premiers exercices du centre régional (#68, #125, #127, #137, #188)

Le prêt du tamis à Charles passe par un processus livré dans un module local et un workflow de préparation (`dd806c1`). Le défi 5.5 impose un seul traitement par site, six sites, 40 unités par polluant au plus, au maximum 14 crédits et aucun résidu abandonné (`1722e79`). Les trois solutions vérifiées en natif coûtent 6, 12 et 14 crédits pour 0, 54 et 69 unités de compost. Le bilan repliable de 4.8 et 5.5 compare le taux de dépollution, les secondes simulées, les crédits et les résidus. Trois références sont rejouées par les tests avec une horloge séparée. Le score assisté reste nul. La trace d’origine est inchangée.

Les actes 3 à 7 suivent le carnet de Rachel (`5a717f4`, `08580d3`, `d514e08`, `dc704f2`). La CLI affiche le débrief après réussite. Les programmes de départ et les solutions des actes locaux restent identiques. Nextflow 26.10.7 et nf-test 0.9.5 valident huit niveaux. 7.1 et 7.2 attendent Docker. L’essai par un débutant et la transition Codespaces ne sont pas validés.

En 8.1 et 8.2, le joueur édite la configuration du profil et peut lire le programme fourni. Le défaut local et les valeurs demandées par chaque tâche sont vérifiés séparément de la file simulée. Six résultats par niveau vérifiés par Nextflow en local, profils résolus avec et sans sélection, aucune soumission externe. Le contrôle de charge distinct de 2 000 tâches reste en simulation. Sur l’intégration de développement `f0a402b`, le parcours des 33 niveaux navigateur en français et anglais est vérifié hors ligne avec export et réimport. Tests du sélecteur, de l’annulation, des brouillons et des bilans sur Chrome. Les 1 058 tests, le typage, Svelte, le build et l’architecture passent. Les avertissements de taille de bundle subsistent.

Le formulaire d’issue du classement est inactif. Le rejeu isolé, le classement des variantes et la carte du lundi sont essayés localement (`22c032d`, `c3c00b5`). L’isolation réseau est vérifiée sous macOS, pas sous Linux. Il reste à qualifier le tirage indépendant et la publication. Le ZIP embarque les crédits et les licences (`9863b9a`). Aucun push, tag ou déploiement public. La bêta HD reste sur `599d4cd`.

### 2026-12-23 — La tournée de Rachel, de la première fiche au premier flux (#68)

Sur `feat/dev-first-rounds-local`, les six missions de l’acte 1 et les cinq de l’acte 2 reprennent les lieux et les objets du prologue, en français et anglais (`d486faa`). Le 8 au dos de la fiche du dépôt conduit aux métaux. Le zéro provisoire de A03 dans la liste du camion est distingué d’une mesure. Les compléments de A03 et B02 arrivent après le premier bilan. La note du carnet ne localise pas la mousse. Au pont, les équipes de Rachel transmettent des fichiers puis des positions que le joueur suit dans la vue Flux. Les fiches, consignes et indices ont été revus sans changer les données de jeu, les contrôles ni les solutions. Voir `docs/02-univers.md`.

L’aperçu local `3cb2ad0` permet aussi aux exemples de code des indices de revenir à la ligne. Les tests navigateur vérifient les titres, consignes, briefings, trois indices et débriefs des 29 missions en français et anglais. Les premiers résultats de 1.1 et 2.1 restent visibles à 1 100 × 600. Chrome a validé la reprise du brouillon après mise à jour, les deux premiers actes avec les programmes de départ, puis les 29 certifications hors ligne avec export et réimport. Node 24, 1 005 tests, architecture, types, Svelte et build validés. Pas de nouvelle exécution native Nextflow ni nf-test. La bêta HD reste inchangée. À suivre, faire jouer la première tournée à un débutant et prolonger le fil des photos dans les décisions de l’acte 3.

### 2026-12-23 — Retour dans la vallée et retrouvailles avec Rachel (#68)

Sur la branche locale `feat/dev-homecoming-local`, les six pages en français et anglais partent des bateaux en liège du joueur et de Rachel. Le registre du gardien explique les rejets dissimulés de l’usine. L’association montre le tamis et l’écrémeur avant de confier la tournée au joueur. Les 10 unités restent une priorité de transport. Les notions de programmation arrivent dans les niveaux. Le schéma du tamis utilise toujours la simulation de 4.1. Les textes des actes 1, 2 et 4, le document d’univers et DESIGN.md suivent ce fil (`7fb7019`).

La version de développement locale `3c761fc` propose « Recharger » dès le prologue (`98542be`) et renouvelle les fichiers sans nom versionné lors de l’installation hors ligne. Chrome pouvait réutiliser un ancien index HTML encore valide dans le cache HTTP. Le test `browser/update.mjs` reproduit le défaut avant correction. Le passage réel de `0321dd4` à `3c761fc` conserve le brouillon. Une version antérieure à `98542be` affiche encore la proposition depuis un niveau.

Sous Node 24, les 1 005 tests, l’architecture, les types, Svelte et le build passent. Chrome a validé les six scènes en 1 100 × 600, la carte, les solutions, les écrans d’acte et les 29 niveaux hors ligne en français et anglais, avec export et réimport. Aucune modification du simulateur ou des solutions. La conformité native Nextflow et nf-test n’ont pas été relancés. Bêta HD inchangée. À vérifier auprès d’un débutant, le passage de la fiche du dépôt au premier exercice.

### 2026-12-23 — Relecture de la carte et des consignes (#68)

Les arrêts 1.1 et 5.2 désignent la cour et l’entrée des dépôts. Les sites gardent leurs propres noms sur la carte. Pour les niveaux 4.6 et 4.8, l’affichage lit directement la cible et le plafond vérifiés par le jeu. Les tests font varier le seuil de la carte pour détecter les confusions. Correctifs de `fc03d3e` repris en `c6c3df2`.

Avec Node 24, les 1 005 tests, l’architecture, les types, Svelte et le build passent. Chrome a validé les textes des 29 missions en français et anglais. Le contrôle de campagne à 1 100 × 600 dans les deux langues et 1 440 × 900 en anglais vérifie les noms visibles et accessibles des points, la reprise hors ligne et le maintien de la taille de l’éditeur avec le flux normal et agrandi. Aucune modification du simulateur ni des règles des niveaux.

### 2026-12-23 — Validation des tournées et des consignes (#68)

Les changements de `58bfe68` et `c830cb3` passent ensemble en français et en anglais. Le scénario navigateur vérifie la carte de chaque acte terminé, les huit consignes et les vingt et une missions sans seuil affiché. Les espaces insécables gardent la ponctuation française avec son texte. La comparaison des fichiers confirme que les 40 niveaux conservent leurs données, leurs règles et leur code.

Les 1 002 tests passent, ainsi que l’architecture, les types, Svelte et le build. Chrome a rejoué les 29 niveaux hors ligne et réimporté les certifications. Les paramètres figés de 5.3 restent rejetés. La lecture par un débutant et la CI distante restent à faire. Le build signale toujours des modules JavaScript dépassant 500 ko. Aucun changement de la bêta HD.

### 2026-12-23 — La consigne de tournée de Rachel (#68, développement)

Le prologue et les premières missions expliquent pourquoi le camion ne passe pas partout. Une tuile sous le seuil peut encore contenir des polluants. La parcelle indique la mesure et le sens de la consigne en 1.1, 1.3, 1.5, 3.1, 4.1, 4.6, 4.8 et 5.3. Ce dernier niveau lit les paramètres de lancement. Le trait arrondi des tuiles et sa légende ont été retirés. Les autres missions n’affichent aucun seuil générique.

Les 1 000 tests passent, dont deux nouveaux tests sur les consignes dans les deux langues. Types, Svelte, architecture et compilation passent aussi. Les règles et les scripts sont inchangés. Nextflow n’a pas été relancé. La vérification visuelle se fait à l’intégration avec la carte.

### 2026-12-23 — Carte de campagne à la demande (#68, ADR 0015)

Sur ordinateur, le bouton « Carte » de l’acte ouvre la vallée. Les 29 missions y ont un lieu. Chaque tournée commence au terme de la précédente. Le dépôt, la rivière, le pont et les ateliers restent fixes. La carte et la liste utilisent les mêmes droits d’accès et la même progression. Une coche atteste la certification de la mission, y compris avec aide. Échap rend la main au jeu.

Les 1 000 tests passent, dont la continuité des cinq trajets et la séparation des points. Chrome en français à 1 100 × 600 et en anglais à 1 440 × 900 confirme le clavier, les verrouillages, la reprise hors ligne, l’intégrité du brouillon et les dimensions de l’éditeur. Les types, Svelte, le build et l’architecture passent. La relecture des 29 solutions sous Nextflow 26.10.7 avec le nouveau manifeste a laissé `conformance/runs.json` identique. Reste la vérification avec un débutant.

### 2026-12-23 — Quatre pages pour entrer dans la vallée (#68)

Le prologue bilingue facultatif de `pack.yaml` raconte les économies des ateliers et leur coût en aval, situe Rachel, explique le tamis et l’écrémage puis introduit les canaux et les process. Le joueur peut explorer les trois étapes de la simulation de 4.1 et comparer les sorties des deux tuiles. Les briefings et le Flux reprennent les mêmes repères graphiques. Cette version vise le bureau. La bêta HD reste inchangée.

Les 998 tests passent, ainsi que l’architecture, les types, Svelte et le build. Chrome a validé le clavier, les liens directs, la reprise, les deux langues, la lecture hors ligne, l’import et l’export des 29 niveaux. En 5.2, la solution donne 69 unités de compost. En 5.3, figer les valeurs à 40 et 2 échoue aux trois contrôles. Le contrôle natif des actes 4 et 5 sous Nextflow 26.10.7 avait laissé les enregistrements intacts avant les retouches de texte. Restent l’observation par un débutant et la CI distante.

### 2026-12-23 — Les équipes de Rachel et les flux de la vallée (#68, ADR 0031)

Dans la version de développement, les 29 missions jusqu’à 5.3 ont un briefing et un débrief en français et en anglais, y compris 5.1. Les ouvertures et conclusions des actes 1 à 4 relient les observations des équipes de Rachel au travail du joueur sur les données. Certains propriétaires ont économisé le traitement des rejets en amont et le nettoyage des berges coûte désormais à la mission. La console sert de repère dans l’acte 1, puis la vue Flux montre où passent les fichiers, jusque dans les stations et au dépôt. L’origine de la mousse reste à découvrir. L’acte 5 reste ouvert.

La comparaison des YAML avec `b240fe5` confirme que seuls les textes narratifs ont changé. Les 988 tests, les types, l’architecture et la compilation passent. Chrome a vérifié les écrans d’actes et les débriefs des 29 niveaux dans chaque langue. Nextflow n’a pas été relancé, les scripts restent identiques. Reste à relire le parcours avec un débutant après intégration du nouvel accueil.

### 2026-12-23 — Affichage des résultats de l’acte 5 (#127)

Chaque niveau présente ses propres résultats à la fin de la relecture. Le 5.1 conserve la chaîne de traitement et les boues restantes. Le 5.2 lit le stock du seul `compost.json` produit et vérifie les fichiers reçus par cette tâche à partir de `inputPaths` ou du chemin unique. Une livraison partielle garde sa quantité réelle. Une provenance ambiguë ou un fichier invalide masque le stock. Le 5.3 met à jour les tuiles traitées sans afficher de stock.

Chrome en français et anglais à 1 100 × 720 a affiché 38 unités de boues en 5.1, puis 30 et 69 unités de compost en 5.2 avec le code initial et la solution, aucune ligne de stock en 5.3. Les 991 tests, les contrôles d’architecture, de types et Svelte passent. Le calcul des stations et le simulateur restent inchangés. Les tests de conformité enregistrés passent, sans nouvel enregistrement natif pour cet affichage.

### 2026-12-23 — Vérifier les paramètres sur plusieurs lancements (#127, ADR 0028)

Le contrôle facultatif `launch_view` rejoue le code du joueur dans le worker avec des options indépendantes. Les verdicts en français et en anglais laissent la sortie et la trace principales intactes. Le schéma, la conformité du simulateur et l’enregistreur natif prennent en charge ces contrôles. Aucun changement de syntaxe Nextflow, de classement ou de campagne.

Sur une copie temporaire de 5.3, Nextflow 26.10.7 valide la solution sans options puis avec chaque paramètre modifié séparément. Dans le navigateur, les valeurs figées à 40 et 2 échouent aux trois contrôles et la solution les réussit dans les deux langues. Les 948 tests, les types, Svelte et l’architecture passent. À l’intégration, ajouter les trois contrôles au niveau et régénérer son empreinte. Les sorties secondaires restent dans le YAML.

### 2026-12-23 — Campagne de développement jusqu’à 5.3 (#127, #137)

Intégration de 5.2 et du prototype 5.3 de `b128ad6` avec la station du jeu, le renommage des entrées et les paramètres de lancement. Les deux solutions ont été exécutées dans Nextflow 26.10.7. Les 644 empreintes précédentes sont identiques, 46 sont ajoutées. Les neuf comparaisons de staging et les cinq essais sur les paramètres de 5.3 passent aussi. Le workflow de conformité des tâches reprend les deux sondes et les niveaux des actes 4 et 5.

### 2026-12-23 — Paramètres de lancement dans la conformité des niveaux (#127, ADR 0028)

L’enregistreur natif transmet les profils et les paramètres des niveaux navigateur avec la même conversion que les cas de lancement et de tâches. La trace de concurrence conserve la configuration du niveau. Le test du jeu applique les mêmes options de lancement et d’infrastructure au départ et à la solution. Les empreintes et le test de conformité du simulateur les utilisaient déjà.

Sous Nextflow 26.10.7, une copie temporaire de la campagne a validé le prototype 5.3, un profil avec concurrence, 4.3 et trois cas de référence. Les 136 enregistrements existants sont identiques. Le test du jeu distingue correctement départ et solution de 5.3. Les 943 tests de la campagne initiale, les types, Svelte et l’architecture passent. Aucun enregistrement ni aucune empreinte modifiés dans le dépôt. Reste à enregistrer les nouveaux niveaux lors de l’intégration et à vérifier que seules leurs entrées s’ajoutent.

### 2026-12-23 — Acte 5.2, une seule livraison au dépôt (#127, #137)

Le niveau bilingue `gather-the-booms` reprend les trois tuiles de 4.5. Le joueur réunit les fichiers des boudins imbibés avec `collect`. La règle de renommage `stageAs` figure déjà dans le départ. Les contrôles acceptent les bordereaux dans tout ordre et exigent un seul fichier de compost pour les trois tuiles. Dans le jeu, les 138 unités donnent 69 unités de compost. Le score reste inchangé et le coût attend 5.5.

Le YAML est valide et les 115 tests du paquet de niveaux passent. Départ et solution passent le lint et tournent avec Nextflow 26.10.7 et la station de la branche parallèle. Le départ traite un seul boudin, variable selon l’ordre d’arrivée. La solution donne les fichiers attendus octet pour octet. Avec les deux paquets en préparation, la solution et la permutation A03, A01, A02 passent sur 20 graines, tandis que le départ et la piste `first()` sur la culture échouent aux contrôles. Reste à réunir le simulateur, les stations et ce niveau, enregistrer la conformité, vérifier les empreintes et rejouer la campagne complète.

### 2026-12-23 — Stock de compost du niveau 5.2 (#127, ADR 0026)

Les commandes du jeu et la CLI utilisent le même calcul dans `packages/stations`. La station réunit les fichiers de résidus, trie les identifiants de tuiles et arrondit une seule fois après addition. Les six ordres d’arrivée de 60, 48 et 30 donnent le même stock de 69 unités, octet pour octet dans les deux hôtes. Un doublon ou un fichier invalide interrompt la tâche avant toute écriture. Le coût attend 5.5. Le score reste inchangé.

Architecture et types vérifiés, 964 tests réussis dont 56 pour les stations. Contrôle séparé de la CLI compilée contre l’adaptateur virtuel. Restent à combiner la station, la prise en charge des listes de fichiers et le niveau, puis à vérifier le parcours avec le vrai Nextflow.

### 2026-12-23 — Plusieurs fichiers en entrée de tâche et renommage local (#127, #137)

Le simulateur accepte une liste de chemins sur une entrée simple `path` et les motifs littéraux de `stageAs` de l’ADR 0032. Il préserve l’ordre, vérifie les collisions et garde les chemins sources dans `inputPaths`. Le renommage reste local à la tâche. Les motifs complexes et les directives dynamiques combinées à ce nouveau périmètre restent refusés.

Sur `de5c622`, architecture et types passent, ainsi que 961 tests dont 18 nouveaux. Après compilation, `node conformance/check-path-staging.ts` a comparé neuf cas à Nextflow 26.10.7 avec `NXF_AGENT_MODE=false`, dont deux refus avant exécution. Le test couvre la préparation des fichiers et la commande. Il reste à qualifier l’hôte du jeu et le niveau 5.2 avec ces entrées.

### 2026-12-23 — Accueil et reprise en développement (#68)

L’adresse principale présente la mission de Rachel et le relevé de la tuile A01 en français et anglais. Le bouton ouvre le premier niveau ou le dernier niveau consulté encore accessible. ZE ramène à l’accueil sans réinitialiser la partie. Les liens directs vers les niveaux ouverts restent prioritaires. Le dernier niveau est une préférence locale indépendante des sauvegardes. La bêta HD reste inchangée.

Chrome a vérifié la reprise du brouillon, le retour par le clavier, les langues, le fonctionnement hors ligne, l’écran étroit sans stockage et les 27 niveaux avec débriefs facultatifs. Reste l’observation d’un débutant.

### 2026-12-21 — Hauteur du code au premier affichage (#97, #136)

Avec une console réglée à 350 px, le chargement du flux pouvait réduire le code jusqu’à la prochaine mesure du navigateur. La grille réserve désormais sa place dès le premier affichage. La préférence de console reste intacte quand on agrandit la fenêtre.

### 2026-12-21 — Débrief et écrans des actes dans la version de développement (#68, ADR 0031)

Le jeu lit les huit textes d’ouverture et de clôture de `pack.yaml` et les 26 débriefs des actes 1 à 4. Une ouverture se replie au lancement. Le score précède le débrief et la clôture, que l’on peut relire en revenant au dernier niveau certifié. La lecture reste facultative, sans bloquer le code. Le niveau 5.1 n’a pas encore ces textes. La bêta reste séparée.

Le parcours Chrome `packages/game/browser/story.mjs` compare le français et l’anglais aux textes du pack sur les 27 niveaux. Il vérifie la navigation au clavier et le défilement dans la colonne de droite. Au retour de 5.1 vers 4.8, la clôture se présente repliée, y compris après rechargement. Son état est local à chaque affichage pour éviter une réouverture involontaire. Restent la page d’introduction générale et l’essai débutant.

### 2026-12-21 — Fiches de tuiles dans la colonne de droite (#97)

Une fiche masquée de 196 px pouvait étendre la largeur d’une colonne de 360 à 457 px. Chaque fiche se décale désormais vers la gauche au bord de la rangée. La vérification navigateur compare la largeur de la colonne à celle de son contenu sur toute la campagne en français et en anglais.

### 2026-12-21 — Espace du code après exécution (#97, #136)

L’éditeur conserve sa place pendant la relecture. Le joueur peut agrandir le flux puis revenir au code. La console s’adapte à la hauteur disponible et respecte la préférence enregistrée dès que l’espace le permet. Sur les fenêtres basses, la colonne défile pour garder au moins 200 px de code en disposition normale. La carte détaillée de cette branche reste en HTML.

### 2026-12-21 — Validation des capacités du poste dès la lecture du niveau (#137, #198)

`parseLevel` signale sur la clé `/infrastructure/memory` le format attendu ou le maximum dans l’unité choisie. Le chargeur refuse ainsi `8192 TB` avant la simulation et accepte `8191 TB`. Les tests couvrent les bornes en KB, MB, GB et TB, les erreurs de saisie et les limites de CPU. Le schéma JSON contrôle la forme du texte. La validation sémantique du YAML applique la limite de précision en octets. Les appels directs à `run()` gardent leur propre contrôle.

### 2026-12-21 — Solution en un clic et score local (#97, ADR 0017)

Le bouton « Solution · 0 pt » à côté de la réinitialisation remplit `main.nf` et lance les contrôles du niveau. Une réussite donne accès à la suite. Les tentatives aidées et suivantes sur ce niveau rapportent zéro point, sans effacer un meilleur score antérieur. L’information est enregistrée avec le brouillon, conservée à la réinitialisation et lors d’une fusion de sauvegardes. Une ancienne version du jeu peut refuser un export enrichi.

Test Chrome à 1 100 px en français et anglais, au clavier et à la souris, avec réussite autonome, aide, changement de niveau, rechargement, retour au code initial et export. Tests de lecture et fusion dans `packages/levels`. Reste à observer l’utilisation du bouton pendant la recette débutant.

### 2026-12-21 — Essai local des quatre actes et de la première chaîne (#68, #127, #137)

Cette branche de vérification combine les textes et le schéma de `423302c`, le niveau 5.1 de `a5e8ba8` et les modifications du simulateur de `e75074d` et `f8d0f77`. Elle reprend aussi la version visible de `e60e3df` et les corrections du cache de `09f14bd`. Elle reste indépendante du ZIP de la bêta et des branches de PR.

Les 27 solutions de la campagne et quatre cas de conformité ont été rejoués avec Nextflow 26.10.7 sans écart. La sonde `node conformance/check-resource-admission.ts` vérifie les refus avant exécution sur un poste restreint. Les deux chaînages de 5.1 utilisent chacun deux liens symboliques. Chrome a validé les 27 niveaux hors ligne en français et en anglais, avec export et réimport des certifications. Le jeu ne présente pas encore les écrans d’acte ni les débriefs. Prochaines étapes, intégrer ces écrans et observer un débutant sur le passage de 4.8 à 5.1.

### 2026-12-21 — Récit des actes 3 et 4 : débriefs et écrans d'acte (#68, ADR 0031)

Les quinze niveaux des actes 3 et 4 ont un `debrief` `{ fr, en }`, et `levels/pack.yaml` les écrans d'ouverture et de clôture des actes 3 et 4. Rachel est nommée dans les `story` de 3.2, 3.7 et 4.1 ; Charles attend sa première intervention (5.4). Chaque chiffre vient des sorties attendues (`checks`) ou de la carte, donc vaut pour toute solution valide. En 4.8, où plusieurs stratégies passent, le débrief ne cite que ce que toutes partagent : chaque tuile traitée une fois, budget et seuil tenus, et de la mousse blanche qui reste sur A03 quelle que soit la station (séparateur : intacte ; filtre à charbon : en partie ; l'incinérateur, à 15 crédits, dépasse le budget de 7). Objectifs, cartes et code des niveaux inchangés ; pas d'interface. Le test du pack de base exige maintenant les actes 1 à 4. Relecture de member_A appliquée : 4.8 chiffre la mousse restante pour les deux stations possibles (10 ou 7), 4.2 ne prétend plus que la carte s'allume grâce à la fiche, la clôture de l'acte 3 confirme la mousse au lieu de la découvrir, 3.5 n'invente plus de piquets, et 3.7 ne répète plus sa story. Piège : la console de 4.5 et 4.8 n'affiche pas tout ce que citent les débriefs (résidus, mousse) ; les chiffres viennent des fichiers produits, imposés par les `task_outputs`.

### 2026-12-21 — Récit des actes 1 et 2 : débriefs et écrans d'acte (#68, ADR 0031)

Les onze niveaux des actes 1 et 2 ont un `debrief` `{ fr, en }` et `levels/pack.yaml` a les écrans d'ouverture et de clôture des actes 1 et 2. Rachel, la coordinatrice, ouvre et ferme chaque acte. Chaque débrief ne cite que des faits que le niveau montre (sorties attendues, carte, fichiers) : A01 à 42 puis 50 unités, 108 unités en tout, quatre tuiles au-dessus du seuil, la mousse blanche sous le seuil en A et en B (1.5, 2.5), les paires avant/après où tout baisse sauf les polluants éternels (2.4). Objectifs, cartes et code des niveaux inchangés ; le jeu n'affiche pas encore ces textes. Un test du pack de base exige les écrans des actes écrits et un débrief pour chacun de leurs niveaux.

Reste : actes 3 et 4 ; interface du débrief et des écrans d'acte ; page d'intro. Rachel est aussi nommée dans les `story` de 1.1, 1.5 et 2.2. Relecture de member_A appliquée : le débrief 2.4 renvoie aux fichiers de `map/pairs/` (la console n'affiche que les noms), le débrief 2.5 ne cite plus de tuile (la mousse n'est pas sur les mêmes tuiles qu'en 1.5), l'ouverture de l'acte 1 ne répète plus « Bienvenue sur la parcelle A ».

### 2026-12-21 — Débrief de niveau et écrans d'acte : schéma (#68, ADR 0031 accepté)

Première étape du chantier narration. Champ de niveau facultatif `debrief` `{ fr, en }` (affiché à la certification) et champ facultatif `acts` de `pack.yaml` (écrans `opening` et `closing` par acte, au plus un par acte, seulement pour un acte qui a des niveaux). Les deux sont compatibles avec tous les niveaux et packs existants ; le jeu ne les affiche pas encore. Schéma JSON régénéré, `07-format-niveau.md` à jour. Personnages, prénoms proposés par Codex à la demande du propriétaire (des noms de scientifiques) : Rachel (coordinatrice) et Charles (collègue), en hommage à Rachel Carson et Charles Darwin, personnages de fiction sans citation (glossaire de `02-univers.md`).

Piège : le brief prévoyait un `act.yaml` par dossier d'acte, mais cinq lecteurs de `levels/` prennent tout `*.yaml` pour un niveau (jeu, `loadPack`, tests de niveaux et de vérifications, empreintes). Les écrans vont donc dans `pack.yaml`, déjà exclu partout (options écartées de l'ADR 0031).

Reste : textes des actes 1 et 2, puis 3 et 4 (débriefs, écrans d'acte) ; interface du débrief et des écrans d'acte (`/impeccable shape`) ; page d'intro.

### 2026-12-15 — `filter(Type)` (#137)

`filter(Integer)`, `filter(List)`, `filter(Number)`… garde les éléments de ce type, avec les mêmes types que `instanceof` ; `String` reste refusé (un GString n'en est pas un). Cas `filter-type`.

### 2026-12-15 — Messages d'erreur du débutant : méthode absente (#137)

Une méthode qui n'existe pas arrête Nextflow avec `Missing process or function name(args)` (arguments affichés en liste, rien s'il n'y en a pas ; une closure y porte un nom de classe avec un code de hachage, que le simulateur ne reproduit pas). Le simulateur s'arrête de la même façon (erreur d'exécution, plus un refus) pour les méthodes sondées : `max`, `min`, `pow`, `sqrt`, `ceil`, `floor`, `round` sur un entier, `ceil` et `floor` sur un décimal, `length` et `sumBy` sur une liste, `sum`, `sumBy` et `length` sur une Map, `upper`, `lower`, `toUpper`, `substr`, `splitBy` sur un texte, chacune suivie de ce qu'il faut écrire. Une méthode hors de cette liste reste un refus : le simulateur ne sait pas si Nextflow la connaît. Extraits `error-messages` (21 qui échouent dans Nextflow, 6 qui réussissent et ne doivent pas être touchés).

### 2026-12-15 — Champ de niveau `infrastructure`, modèle `local` (#137, ADR 0028/0029)
- **Fait** : `infrastructure` n'est plus réservé : `model: local`, `cpus` (1 à 1024), `memory` (`'8 GB'`), niveaux navigateur seulement ; `slurm` et `cloud` restent réservés avec un message ; `schemas/level.schema.json` régénéré. Le simulateur ne le lit pas encore : sans champ, rien ne change (empreintes de l'ordonnanceur).
- **Reste** : lire `infrastructure` dans `run()`, l'horloge simulée, l'admission selon les ressources.

### 2026-12-15 — Ordonnanceur, 1/n : la couture (#137, ADR 0029)
- **Fait** : `runtime/scheduler.ts` : `Scheduler` et la politique `SeededCompletion` (l'ordre des fins tiré de la graine, tirage pour tirage comme l'ancien code de `Network`). `Network` lui délègue `deferTask` et le choix de la prochaine fin. Aucun changement de comportement : les 621 empreintes (54 niveau×code) de `scheduler-fingerprints.json` passent sans être touchées.
- **Reste** : le champ `infrastructure` (modèle `local`), l'horloge simulée, l'admission selon les ressources, le temps des tâches.

### 2026-12-15 — Empreintes avant l'ordonnanceur (#137, ADR 0029)
- **Fait** : `conformance/scheduler-fingerprints.json` enregistre, depuis `main` avant tout changement d'ordonnanceur, l'empreinte (sha-256) de la sortie, des fichiers produits, de `taskSchedules`, des diagnostics et de la trace de chaque niveau navigateur (solution : 20 graines, code de départ : 3 graines). Le test `scheduler-fingerprints.test.ts` les rejoue.
- **Règle** : ce fichier n'est jamais régénéré pour faire passer un changement ; une différence est une divergence soumise au propriétaire (ADR 0029, point 7). `UPDATE_SCHEDULER_FINGERPRINTS=1` ne sert qu'à sa création.

### 2026-12-15 — Release engineering : versions, Release Please, artefacts (#188, #97)
- **Fait** :
  - une seule version applicative (`package.json` racine, `0.0.0`), tenue par Release Please en mode manifeste, avec une cible `0.1.0-beta.1` depuis `40e72ea` (`bootstrap-sha`) ;
  - `CHANGELOG.md` ;
  - `release-please.yml`, sur `release/**` seulement ;
  - `release-artifacts.yml` : la CI réutilisée sur le tag, puis le ZIP reproductible, le manifeste `zeroemit.build-manifest/1`, le SBOM CycloneDX, les licences et `SHA256SUMS` ;
  - `pr-conventions.yml` (Conventional Commits) ;
  - toutes les actions épinglées par SHA, et `ci.yml` réutilisable (`workflow_call`, `ref`) ;
  - la version et le commit injectés dans le jeu (`__GAME_VERSION__`, `__GAME_COMMIT__`, `build-info.json`) ;
  - `docs/RELEASING.md` et l'ADR 0030 (accepté par le propriétaire le 2026-12-15).
- **Vérifié** : deux constructions successives donnent le même ZIP, octet pour octet ; aucun chemin local dans les artefacts ; les YAML des workflows se lisent.
- **Fait aussi** : ruleset `release/**: PR + CI required` (mêmes règles que `main`) ; GitHub App de release installée sur ce seul dépôt (`RELEASE_APP_CLIENT_ID`, `RELEASE_APP_PRIVATE_KEY`).
- **Reste, sur décision du propriétaire** :
  - fusionner cette PR, puis sa reprise sur `release/0.1` (créée depuis `40e72ea` le 2026-12-15) ;
  - choisir le canal de distribution privée ;
  - décider de l'avenir de `pages.yml`.
- **Suite** : afficher la version et le commit court dans l'interface (PR séparée, `/impeccable shape`).
- **Piège** : un `GITHUB_TOKEN` ne déclenche aucun workflow. La release PR qu'il ouvre n'a donc pas de CI tant qu'aucune GitHub App n'est configurée.

### 2026-12-15 — ADR 0029 : ordonnanceur simulé (accepté, #137)
- **Fait** : ADR 0029 au statut « proposé » : ordonnanceur à événements discrets avec temps simulé, ressources de `infrastructure`, garanties (trace v2 inchangée, sortie et trace de l'acte 4 identiques pour toutes les graines, empreintes jamais régénérées), frontière temps simulé / mesure réelle, ce qui n'est pas modélisé, procédure de divergence soumise au propriétaire. Aucun code.
- **Reste** : la PR 4 sur une branche dédiée (ADR accepté par le propriétaire le 2026-12-15).

### 2026-12-15 — `fromFilePairs` (`flat`, `size`), `toSortedList` sur listes (#137, mission opérateurs, 8)

`fromFilePairs` : `flat: true` (`[clé, f1, f2]`), `size: 1` (chaque fichier seul sous son préfixe, comme Nextflow) ou `2`. `toSortedList` sur des listes : la liste la plus courte d'abord, puis le premier élément qui diffère (sondé ; `min`/`max` sur des listes échouent dans Nextflow). `view(tag: ...)` : Nextflow n'affiche rien sans closure, resté refusé. Cas `from-file-pairs-options`.

### 2026-12-15 — Opérateurs sur channels de valeur (#137, mission opérateurs, 7)

Sondé avec un process à deux entrées : le résultat d'un channel de valeur est lui-même un channel de valeur (réutilisé par chaque tâche), sauf `flatMap` et `flatten` (file) ; `toList`, `collect`, `count`, `sum`, `min`, `max`, `last`, `toSortedList`, `first`, `reduce` rendent une valeur même depuis un channel de file. Le simulateur aligne le mode (`Channel.mode` devient modifiable) et accepte `filter`, `flatMap`, `flatten`, `toList`, `collect`, `count`, `sum`, `unique`, `last`, `toSortedList`, `ifEmpty`, `subscribe`, `branch` sur un channel de valeur. `reduce` et `take` y échouent dans Nextflow, `max`/`min` et `distinct` n'y finissent jamais (le lancement reste bloqué), `map` qui rend `null` non plus : refusés ou non enregistrables. Cas `value-channels`. Piège : #185 ajoute `combine` à la même liste d'opérateurs, fusion à la main attendue sur `channelOperator`.

### 2026-12-15 — `combine` avec valeur ou liste, options de `splitCsv` (#137, mission opérateurs, 6)

`combine` accepte un channel de valeur (à droite ou à gauche) et une liste (chaque élément s'apparie à chaque élément de la liste) ; valeur avec valeur rend un channel de valeur ; une chaîne seule reste refusée (Nextflow aussi échoue). `splitCsv` : `skip` (lignes ignorées avant l'en-tête), `header` en liste de noms, `limit`. `by`, `strip` restent refusés. Cas `combine-value-csv-options`.

### 2026-12-15 — `collate`, `transpose`, `merge`, `splitText` (#137, mission opérateurs, 5)

`collate(taille, pas, keepRemainder)` (un pas plus grand que la taille fait échouer Nextflow lui-même : refusé), `transpose` (colonnes liste ou `by`), `merge` (un channel, s'arrête au plus court ; raison de rejet `merge-unmatched`, ajoutée à `trace.ts`, à l'i18n et à l'ADR 0016), `splitText` (`by`, `limit`, closure ; la dernière ligne reçoit une fin de ligne, `\r\n` devient `\n`). `cross`, `keepHeader` restent refusés. Cas `collate-transpose-merge-split-text`.

### 2026-12-15 — `print`, `printf`, `instanceof` (#137, mission opérateurs, 4)

`print` et `printf` gardent le texte sans fin de ligne pour le prochain affichage (un `view` ou un `println` s'y accole, comme sur un terminal). `printf` : `%s %S %d %x %o %n %%`, drapeaux `-`, `0`, `+`, largeur, précision ; un seul argument liste est déplié ; argument manquant : « Format specifier '%s' » ; le reste est refusé car il dépend de la langue (`%f`, `%,d`) ou de Java (Map, `null`). `instanceof`, `!(…)` et `x in Type` sur les types que le simulateur connaît ; `String` est refusé (un GString n'en est pas un en Groovy). Piège : `x !instanceof T` n'est pas lu par l'analyseur du simulateur (écrire `!(x instanceof T)`). `filter(Type)` viendra après la fusion de #181. Cas `print-printf-types`.

### 2026-12-15 — Expressions régulières : `~/re/`, `==~`, `=~`, `filter` (#137, mission opérateurs, 3)

`~/re/` (Pattern, affiché comme sa source), `==~` (texte entier), `=~` (matcher : vrai si `find()`, `find`, `matches`, `groupCount`, `m[i]`, `m[i][j]`, `size`), `String.matches`, `filter(~/re/)` (texte entier, une valeur non texte est refusée) et `filter(valeur)` (égalité). Le traducteur Java vers JavaScript de `string-methods.ts` reste la seule porte d'entrée : ce qui se lit différemment est refusé. Cas `regex-basics`. `filter(Type)` viendra avec `instanceof`.

### 2026-12-15 — `branch` avec `return`, `tuple()` (#137, mission opérateurs, 2)

`return valeur` en fin de bloc d'étiquette de `branch` donne la valeur du bloc, comme une dernière expression (sonde Nextflow 26.10.7) ; un `return` ailleurs reste refusé. `tuple(a, b)` donne la liste `[a, b]`. Cas `branch-return-tuple`.

### 2026-12-15 — `multiMap` et `.set` sur plusieurs sorties (#137, mission opérateurs, 1)

`multiMap` : un channel de sortie par étiquette, chaque élément passe par toutes les étiquettes ; l'expression de l'étiquette donne la valeur, ou la dernière expression de son bloc ; les instructions avant la première étiquette s'exécutent d'abord ; un résultat `null` est émis (sonde Nextflow 26.10.7). Étiquette répétée : erreur comme Nextflow ; `return` : refusé. `.set { r }` accepté sur les sorties multiples (`multiMap`, `branch`). Cas `multi-map`.

### 2026-12-15 — Déclarations typées et paramètres par défaut (#137, mission Groovy, 2/N)
- **Fait** : `String s = ...`, `int n`, `List<String> xs`, paramètres typés, valeurs par défaut (évaluées dans la fonction, après les paramètres précédents) et type de retour. Cas `typed-declarations`.
- **Sondé** : la syntaxe stricte ne vérifie ni ne convertit les types à l'exécution : `double d = 1` affiche 1, `int n = 3.7` garde 3.7, `String s = 5` reste un entier, `g("a")` sur `int` s'exécute. Le simulateur lit donc le type et l'ignore ; une déclaration sans valeur donne `null`.
- **Reste refusé** : une valeur par défaut qui n'est pas en dernière position, les closures à paramètres typés.

### 2026-12-15 — Maps modifiables, `null` comparé, spread (#137, mission Groovy, 1/N)
- **Méthode** : un banc comparatif (ni versionné ni dans la CI) joue des variantes de solutions des actes 1 à 4 dans le simulateur et dans Nextflow 26.10.7 et liste les écarts. Il a montré que les écritures sur map (`counts[zone] = (counts[zone] ?: 0) + 1`), les méthodes de Map, le spread et la comparaison avec `null` manquaient.
- **Fait** : affectation sur propriété ou index (et composée), comparaisons avec `null`, spread `*.` et `liste.propriété`, méthodes de Map (`get`, `getOrDefault`, `isEmpty`, `entrySet`, `eachWithIndex`, `put`, `putAll`, `remove`, `clear`, `containsValue`, `subMap`, `countBy`, `sort`, `toSorted`, `min`, `max`, `inject` à trois paramètres), `toString()` d'une liste, d'une map ou d'un booléen, `getKey()` et `getValue()`. Cas `null-compare`, `assign-members`, `map-methods`, `spread`.
- **Sondé** : `null` est plus petit que toute valeur et égal à lui-même ; `m.get(k, d)` range `d` dans la map ; une liste complétée au-delà de sa fin prend des `null` ; `params.n = 1` est permis dans un workflow.
- **Reste** (prochaines PR) : types annotés (`String x = ...`, paramètres de fonction typés ou avec valeur par défaut), méthodes de chaîne (`take`, `drop`, `formatted`, `String.format`), `print`, `instanceof`, `sum(initial)`, `countBy` sur liste, `Channel.of` en majuscule.

### 2026-12-15 — `combine` avec `by`, `collect` avec closure et options (#137, mission opérateurs, 3/4)
- **Fait** : `combine(by:)` ; `collect { closure }`, `collect(flat:)` et `collect(sort:)`. Cas `combine-by` et `collect-options` (désordonnés) enregistrés avec Nextflow 26.10.7. Les options `sort` partagent leur code avec `groupTuple` (PR #171, dont cette branche part).
- **Sondé** : la closure de `collect` s'applique à chaque élément avant l'aplatissement d'un niveau ; `flat: false` garde les listes ; `sort` s'applique au résultat aplati ; un `null` rendu par la closure reste dans le sac ; `combine(flat:)` ne change rien de visible.
- **Refusé, avec message** : `combine` avec `flat`, `by` négatif ou hors de l'élément, un channel de valeur ou une liste en argument ; `collect` avec tri de listes (Nextflow les compare ligne à ligne) ou de types mélangés, et une closure qui ne prend pas un paramètre.

### 2026-12-15 — Options de `groupTuple` (#137, mission opérateurs, 2/4)
- **Fait** : `by`, `size`, `remainder`, `sort` ; cas `group-tuple-options` (désordonné) enregistré avec Nextflow 26.10.7. Nouvelle raison de rejet `group-incomplete` (groupe qui n'atteint pas `size` sans `remainder`), avec son texte FR/EN.
- **Sondé** : une position de clé garde sa place et les autres deviennent des listes (`by: [1, 2]` donne `[[1], a, 10]`) ; `sort` trie chaque liste indépendamment ; un comparateur à un paramètre sert de clé ; `size: 0` ou négatif est ignoré, `size: 2.5` est une erreur ; `by` hors du tuple regroupe tout dans un seul groupe et un `by` négatif fait un groupe par élément (refusés ici).
- **Refusé, avec message** : `sort: 'hash'` et `'deep'`, `by` négatif ou hors du tuple, valeurs de types mélangés à trier.

### 2026-12-15 — `task.*` et directives dynamiques (#137, famille 10, PR 2)
- **Fait** : `task` (`attempt`, `cpus`, `memory`, `time`, `process`, `index`, `queue`, `tag`, `maxRetries`) lisible dans le script d'un process et dans les closures de directives (`cpus`, `memory`, `time`, `tag`, `queue`), qui lisent aussi `params` et les entrées ; réglages de `process {}` appliqués par tâche avec la priorité du vrai Nextflow ; `TaskSchedule.taskSettings` garde ce que chaque tâche utilise (mémoire en octets, temps en ms). Cas `task/defaults`, `task/dynamic`, `task/config` (genre de cas : script `echo '…' > r.txt` joué par un exécuteur factice côté simulateur, imprimé par le workflow) et `cases/unit-multiply-left`.
- **Piège sondé** : `task.name` vaut `A (1)` dans un bloc `exec:` mais null dans un bloc `script:` ; le simulateur le refuse. `task.index` suit l'ordre d'arrivée des entrées, pas l'ordre de fin.
- **Revue de member_A (sondée)** : `null` d'une closure = non réglé (`cpus` 1) ; le nombre 0 pour `memory`/`time` aussi ; `cpus 0` donne 1 ; `cpus { -1 }` échoue (`Directive 'cpus' cannot be a negative value - offending value: -1`) ; `memory { 1.5 }` échoue (`Not a valid 'memory' value in process definition: 1.5`) ; `tag` prend toute valeur, écrite en texte ; une closure peut lire une entrée `path` (`f.name`, `f.size()`). Cas `task/edges`. `task.attempt` vaut 1 tant que les reprises n'existent pas.
- **Reste** : ordonnanceur (ADR puis PR), `errorStrategy`/reprises, SLURM, cloud.

### 2026-12-15 — `launch` branché sur la config (#137, ADR 0028)
- **Fait** : `run()` lit `nextflow.config` des fichiers du niveau et `launch` (`profile`, `params`) ; les `params` suivent la priorité du vrai Nextflow (cas `launch/typed`, `typed-profile`, `typed-convert`, `legacy`, nouveau genre de cas : `launch.json` à côté de `main.nf`). Le jeu transmet `launch` au worker. Correctif séparé #168 : l'enregistreur acceptait mal une tâche de 0 ms sur macOS.
- **Reste** : appliquer `process {}` aux tâches (`task.*`, directives dynamiques), puis l'ordonnanceur.

### 2026-12-15 — Options de `join` (#137, mission opérateurs, 1/4)
- **Fait** : `remainder`, `by`, `failOnMismatch`, `failOnDuplicate`. Cas `join-options` (désordonné), `join-fail-mismatch`, `join-fail-duplicate` enregistrés avec Nextflow 26.10.7. `conformance.test.ts` accepte maintenant un cas qui échoue dans Nextflow (code de sortie non nul) : le simulateur doit échouer avec une erreur de script, sans comparer ce qui a été affiché avant.
- **Sondé** : le côté absent d'un élément sans partenaire vaut un seul `null` quand tous les éléments de l'autre côté portent au moins une valeur (même avec plusieurs), aucun sinon (éléments scalaires, ou mélange) ; `by: [0, 0]` vaut `by: [0]` ; `by: [1, 0]` ne rapproche pas des clés dans l'ordre inverse.
- **Refusé, avec message** : `by` négatif, vide, non entier ou au-delà de la taille d'un élément (Nextflow ignore silencieusement la position).

### 2026-12-15 — Mutateurs de liste (#137, mission Groovy)

`add`, `addAll`, `remove`, `removeAt`, `removeAll`, `removeIf`, `clear`, `pop`, `push`, `set`. Pièges sondés dans Nextflow 26.10.7 : `remove(entier)` retire à l'indice et rend l'élément (pas de retrait par valeur pour un entier) ; `pop` et `push` travaillent en **tête** de liste ; `add(i, x)` et `clear()` rendent `null`. Cas `list-mutators`.

### 2026-12-15 — Quantités dans la config, analyseurs partagés (#137)
- **Fait** : `4.GB`, `1.5.h` lus dans `nextflow.config` (affichés `'4 GB'`, `'1h 30m'`, comme `nextflow config -flat`, cas `config/quantities`) avec `memorySuffix`/`durationSuffix` ; les directives `memory`/`time` du process lisent leurs textes avec `parseMemory`/`parseDuration` (plus d'analyseur propre).
- **Reste** : brancher `launch` sur `resolveConfig`, `task.*` et directives dynamiques.

### 2026-12-15 — Délai des tests de conformité (#137)
- **Constat** : `cases/workflow-named` dépassait les 5 s en CI. Cause mesurée : un script avec `take:` ou `emit:` fait échouer la passe SLL de l'analyseur, qui retombe sur la passe LL complète (environ 100 ms par analyse au lieu de quelques ms), et chaque cas relance le script 20 fois. Aucune régression de #170 (la config n'est pas lue sans `nextflow.config`).
- **Fait** : délai explicite de 30 s pour les cas et niveaux de conformité, justifié en commentaire.
- **Piste** : écrire la grammaire `workflowBody` pour que SLL réussisse (ou garder l'arbre entre deux `run` d'un même script), à faire si le lint du navigateur devient lent sur de gros scripts de workflows.

### 2026-12-15 — Listes de `Duration` et de `MemoryUnit` (#137, famille 6)
- **Fait** : `sort`, `toSorted`, `max`, `min`, `sum`, `unique` et `toUnique` sur une liste de durées ou une liste de quantités. Cas `list-units` enregistré avec Nextflow 26.10.7 (`[2.h, 1.h].max()` rend `2h`, `[1.h, 60.min].unique()` rend `[1h]`, `[1.GB, 512.MB].sum()` rend `1.5 GB`).
- **Refusé, avec message** : un mélange de types (`[1.h, 2].max()`, `[1.h, 'a'].sum()`, `[1.h, 1.GB].sort()`), que Nextflow refuse aussi.

### 2026-12-15 — Champs de niveau `launch` et `infrastructure` (#137, ADR 0028)
- **Fait** : `launch` (`profile` : liste de noms uniques ; `params` : nom → texte, nombre ou booléen ; au moins une clé) lu par le schéma, refusé dans un niveau local, et `launch.profile` exige un champ `config`. `executor` n'est plus un champ réservé : c'est `infrastructure` qui l'est (le monde simulé), et `executor` est maintenant un champ inconnu. `schemas/level.schema.json` régénéré.
- **Remarque** : la régénération a aussi remis dans le schéma les `required` des vérifications `task_concurrency`, `task_resources`, `shared_resource` et `treatment_budget`, que le fichier versionné avait perdus.
- **Reste** : le simulateur ne lit pas encore `launch` (il faudra le brancher sur `resolveConfig` quand #161 sera fusionnée) ; le modèle d'`infrastructure` arrive avec l'ordonnanceur.

### 2026-12-15 — Sélecteurs de configuration par process (#137, famille 10, PR 3b)
- **Fait** : `processSettings(config, { name, labels, directives })` (`config/process.ts`) rend les réglages d'un process. Priorité sondée avec 26.10.7 grâce à des process `exec:` qui impriment `task.*` : réglage générique de `process {}` < directive écrite dans le process < blocs `withLabel:` < blocs `withName:` ; à l'intérieur d'une famille, tous les blocs qui correspondent s'appliquent dans l'ordre du **fichier** (pas dans celui des labels du process). Motif = expression régulière qui doit couvrir le nom entier (`'AL'` ne correspond pas à `ALIGN_ONE`, `'ALIGN_*'` non plus, `'.*ONE'` oui), `!` initial nie. Quatre cas `conformance/config-process/<nom>/`, enregistrés par `pnpm conformance:record config-process/<nom>`.
- **Piège** : le vrai Nextflow refuse une tâche qui demande plus de CPU que la machine (`Task requirement exceeds available CPUs`) : les cas restent à 4 CPU au plus.
- **Reste** : quantités `4.GB`/`1.h` dans la configuration (après #157 et #155), closures (PR 2), champs de niveau `launch` et `infrastructure` (ADR 0028).

### 2026-12-15 — `Path` en lecture (#137, famille 6, quatrième PR)

- **Fait** : `exists`, `isFile`, `isDirectory`, `isEmpty`, `isHidden`, `isLink`, `isAbsolute`, `size`, `scheme`, `parent`, `resolve` et `/`, `resolveSibling`, `relativize`, `getText`, `readLines`, `eachLine` (une closure d'un paramètre), les accesseurs `getName`, `getBaseName`, `getSimpleName`, `getExtension`, `getParent`, `getScheme`, et la fonction `files(motif)`. Code dans `runtime/paths.ts`. Cas `paths` (100 lignes, dossier `data/`) enregistré avec Nextflow 26.10.7.
- **Corrigé au passage** : `simpleName` d'un fichier caché (`.hidden`) rend le nom entier, comme Nextflow ; lire un dossier avec `.text` répond `Is a directory`.
- **Sondé** : `readLines` suit Groovy (`"\n\nx\n\n"` donne `[, , x, ]`, CRLF compris) ; `isEmpty` d'un chemin absent est vrai ; un dossier n'existe dans le système virtuel que s'il contient un fichier ; `files('data/*')` ne rend ni les fichiers cachés ni les dossiers, et dans un ordre qui dépend du disque (le simulateur trie).
- **Refusé, avec message** : `toString()` d'un chemin et le `.parent` du dossier de lancement avec son nom (propres à la machine ; `println(chemin)` est accepté et affiche le chemin relatif, là où Nextflow affiche un chemin absolu), `lastModified`, `toUriString`, `size` d'un fichier absent (le message d'erreur de Nextflow porte le chemin de la machine), `resolve('..')`, `eachLine` à deux paramètres ou sur un fichier vide, les options de `files`, `**`, l'écriture et la copie de fichiers.
- **Empilée** sur `feat/sim-memoryunit` (#157) : les quatre PR de la famille 6 touchent les mêmes zones de `interpreter.ts`.

### 2026-12-15 — `MemoryUnit` (#137, famille 6, troisième PR)

- **Fait** : `2.GB`, `512.MB`, `1.5.GB` (de `B` à `PB`), `'1.5 GB' as MemoryUnit` (unité en majuscules, `K`, `M`, `G`, `T`, `P` seuls acceptés), `1024 as MemoryUnit`, `+`, `-`, `* n`, `/ n`, comparaisons, `==` avec un entier, `toBytes`, `toKilo`, `toMega`, `toGiga`, `toUnit('MB')` (et `getX`, propriété). Code dans `runtime/memory.ts`. Cas `memory` (144 lignes) enregistré avec Nextflow 26.10.7.
- **Sondé** : l'affichage prend la plus grande unité qui contient au moins une unité entière, avec au plus une décimale arrondie à la valeur paire (`1280.B` donne `1.2 KB`, `1048575.B` reste `1024 KB`), et zéro s'écrit `0` sans unité. `*` tronque, `/` arrondit comme `Duration`. Les octets décimaux (`1.5.B`) font échouer Nextflow.
- **Refusé, avec message** : `EB` et `ZB` (au-delà de 2^53 octets, le simulateur n'a que des nombres JS), quantité négative, `+ n`, `MemoryUnit * MemoryUnit`, chaînes en minuscules (`'1 gb'` : Nextflow en accepte certaines, pas d'autres, sans règle simple), `==` avec une chaîne, `toBytes()` au-delà de `Integer`.
- **Empilée** sur `feat/sim-duration` (#155), elle-même sur `feat/sim-set` (#154) : les trois PR partagent les points d'accroche de `RuntimeObject` et du suffixe d'unité de `interpreter.ts`.

### 2026-12-15 — `Duration` (#137, famille 6, deuxième PR)

- **Fait** : `1.h`, `90.min`, `1500.ms` (toutes les unités de la page `Duration`), `'1day 6hours' as Duration`, `1000 as Duration`, `+`, `-`, `* n`, `/ n`, comparaisons, `==` avec un entier, `toDays()` à `toMillis()` (et `getX`, propriété), `plus`, `minus`, `multiply`, `div`, `compareTo`, `equals`. Code dans `runtime/duration.ts`. Cas `duration` (134 lignes) enregistré avec Nextflow 26.10.7.
- **Sondé** : une durée est un nombre de millisecondes. Affichage : `Nms` sous 1 s ; de 1 s à 1 min, des dixièmes de seconde arrondis (`1.5s`, `60s` pour 59 950 ms) ; au-delà, des secondes entières arrondies, découpées en `1d 2h 3m 4s`. `*` tronque (`3.ms * 0.5` donne `1ms`), `/` arrondit à l'unité la plus proche (`7.ms / 2` donne `4ms`). Une durée à zéro est fausse. `1.s == 1000` est vrai. `toMinutes()` rend un `Long`.
- **Refusé, avec message** : durée négative (Nextflow arrête la run : `1.h - 2.h`), `+` d'un entier, `Duration * Duration`, `==` avec une chaîne, `<=>` avec un entier, `toMillis()` au-delà de `Integer`, décimal en durée (`1.5 as Duration`). `sort`, `max`, `min`, `sum`, `unique` sur des durées attendent la fusion de #151 (même fichier).
- **Dépend de #154** (`RuntimeObject.text`, `isFalsy`, `equalTo`) : la PR est empilée sur `feat/sim-set`.

### 2026-12-15 — `Set` (#137, famille 6, première PR)

- **Fait** : `toSet()` (un `HashSet`), `as Set` (un `LinkedHashSet`), `size`, `isEmpty`, `contains`, `in`, `+`, `-`, `intersect`, `<<`, `add`, `==`, `each`, `findAll`, `collect`, `any`, `every`, `find`, `inject`, `sum`, `max`, `min`, `join`, `sort`, `toSorted`, `groupBy`, `first`, `last`, `toList`. Code dans `runtime/sets.ts`. Cas `sets` (80 lignes) enregistré avec Nextflow 26.10.7.
- **Le piège** : un `HashSet` s'affiche dans l'ordre de sa table. `sets.ts` reproduit celle de `java.util.HashMap` (hachage des entiers, des chaînes et des booléens, index, doublement, ordre des chaînes). Sondé : `toSet()` crée la table avec pour capacité la taille de la liste (pas le défaut de 16), et `Set + x` avec la somme des tailles ; `-`, `intersect` et `findAll` rendent un `LinkedHashSet`. Vérifié sur 272 expressions tirées au hasard (listes de 0 à 100 éléments, entiers, chaînes et mélanges) sans aucune différence ; 30 d'entre elles sont dans le cas de conformité.
- **Refusé, avec message** : les éléments décimaux, listes et maps (leur `hashCode` n'est pas reproduit), les chaînes de collision à partir de 64 cases (arbres de Java), `take`, `drop`, `unique`, `[i]`, `containsAll`, `.class`. `count` et `collectEntries` sur un set attendent #153.
- **Pas fait** : `Path`, `Duration`, `MemoryUnit` (les PR suivantes de la famille 6).

### 2026-12-15 — Directives littérales (#137, famille 10, PR 1)
- **Fait** : `runtime/directives.ts` lit `tag`, `label`, `cpus`, `memory`, `time`, `queue`, `clusterOptions`, `maxRetries`, `errorStrategy`, `maxForks` (une seule directive n'est plus imposée) ; elles sont conservées sur `taskSchedules[].directives` (mémoire en octets, durée en millisecondes). Le plan en sept PR est sur #137.
- **Sondé avec Nextflow 26.10.7** : à la lecture, seuls `label` (`Not a valid process label: …`) et `errorStrategy` (`Unknown error strategy 'foo' ― Available strategies are: terminate,finish,ignore,retry`) échouent ; `cpus 'a'`, `memory 'abc'`, `time 'x'` échouent à la première tâche, `cpus 0`, `queue 1`, `maxRetries -1` et `maxRetries 'a'` passent ; une directive répétée garde la dernière valeur. Le simulateur refuse plutôt qu'imiter les valeurs invalides dont l'échec vient plus tard.
- **Limite** : un process ne tourne dans le simulateur qu'avec la capacité `executeStationTask`, donc pas de cas `conformance/cases` pour les directives : tests unitaires et sondes natives seulement.

### 2026-12-15 — Fabriques de channel (#137, famille 9)
- **Fait** : options de `channel.fromPath` — `type` (`file`, `dir`, `any`), `hidden`, `maxDepth`, `checkIfExists`, glob `**`, liste de motifs ; cas `from-path-options` et `channel-factories` (`value`, `empty`, `of`, `fromList`) enregistrés avec Nextflow 26.10.7. Les messages d'erreur du vrai Nextflow (option inconnue, `type` ou `hidden` invalide, `checkIfExists`) sont repris et testés en unitaire.
- **Règles sondées** : `hidden` ne regarde que le nom du fichier (un fichier d'un dossier caché est trouvé par `**`) ; un motif dont le dernier segment commence par un point (`.*`) trouve les fichiers cachés sans l'option ; `maxDepth` compte les dossiers sous celui qui précède le premier caractère de glob ; `**/` exige au moins un dossier ; un chemin sans glob est rendu tel quel, même avec `type`.
- **Piège** : `channel.value(null)` ne termine pas dans le vrai Nextflow (le script reste bloqué) ; refusé.
- **Reste** : `fromFilePairs` (`size`, `flat`), `followLinks`, `topic`.

### 2026-12-15 — Trous des méthodes de liste (#137)

- **Fait** : `drop`, `count` (valeur ou closure), `collectEntries` (avec ou sans closure), `eachWithIndex`, `plus` et `+`, `minus` et `-` sur une liste. Cas `list-gaps` (77 lignes) enregistré avec Nextflow 26.10.7.
- **Sondé** : `drop` d'un nombre négatif ne retire rien ; `count`, `minus` comparent par valeur (`[1, 2.0, 3].minus([2])` rend `[1, 3]`, `[1, 2].count(2.0)` rend `1`) ; `plus` d'une liste concatène, d'une autre valeur l'ajoute (`[1, 2] + null` rend `[1, 2, null]`) ; `collectEntries` lit un résultat `[clé, valeur]` (une liste courte est complétée par `null`, une liste longue est tronquée), une map (ses entrées s'ajoutent) ou `null` (rien) ; `eachWithIndex` rend la liste elle-même.
- **Refusé, avec message** : un argument de `drop` qui n'est pas un entier, `count()` sans argument, une closure de `collectEntries` qui rend autre chose qu'une liste, une map ou `null`, une clé de map qui n'est ni chaîne, ni entier, ni booléen (liste, décimal, `null`), `eachWithIndex` avec une closure qui n'a pas deux paramètres, `plus` ou `minus` avec deux arguments.

### 2026-12-15 — Inventaire de couverture remis à jour (#137)

- Les lignes de `docs/04-simulateur.md` pour les nombres, les méthodes de liste et les opérateurs de channel (PR #142, #145, #147) étaient restées à ⏳ : elles citent maintenant leurs cas de conformité. Les refus volontaires (`take(0)`, `randomSample` sans graine, `getIndices`, `toSet`) sont notés, et `drop`, `count`, `collectEntries`, `eachWithIndex`, `plus`, `minus` restent à faire (sondés : Nextflow les accepte).
- **Pas touché** : les lignes des PR de member_B (chaînes, intervalles, `as`, `assert`, `try`/`catch`, `include`, `params`) : à mettre à jour par leur auteur.

### 2026-12-15 — Décimales dans les méthodes de liste (#137)

- **Fait** : `sum`, `max`, `min`, `sort`, `toSorted`, `unique`, `toUnique` et `<=>` acceptent les `BigDecimal`, mêlés ou non aux entiers (comparaison par valeur, `sum` exacte à l'échelle la plus grande). Cas `list-decimals` (39 lignes) enregistré avec Nextflow 26.10.7.
- **Sondé** : `[2, 2.0].max()` rend `2` et `[2.0, 2].max()` rend `2.0` (le premier des extrêmes égaux gagne) ; `[1.0, 1, 1.00].unique()` rend `[1.0]` (1.0, 1 et 1.00 sont une seule valeur) ; `sort` est stable.
- **Toujours refusé** : un nombre mêlé à une chaîne ou à `null` (`[1.5, 'a'].max()`, `[1.5, null].sum()`), `sum(initial)`, `unique` avec une closure sur des décimales.

### 2026-12-15 — Trous des Map : `count`, `findResults`, `groupBy`, `collectEntries`, `inject` (#137)
- **Fait** : ces cinq méthodes sur une map, avec une closure à un paramètre (entrée) ou à deux (clé, valeur). `groupBy` rend une map de maps, `findResults` écarte les `null`, `collectEntries` accepte une map d'une entrée ou une paire `[k, v]` (une clé plus tardive écrase), `inject(initial) { acc, e -> }` reçoit l'entrée. Cas `cases/map-gaps` enregistré avec Nextflow 26.10.7.
- **Piège** : `collectEntries()` sans closure n'existe pas sur une map dans Nextflow ; refusé.

### 2026-12-15 — Lecture de `nextflow.config` (#137, famille 10, PR 3)
- **Fait** : `packages/sim/src/config/` (`parse.ts`, `resolve.ts`, exporté par `resolveConfig(texte, { profiles })`) lit le sous-ensemble strict de la configuration (assignations, blocs, `withName:`/`withLabel:`, `profiles {}`, valeurs littérales) et rend les lignes `clé = valeur` comme `nextflow config -flat`. Cinq cas `conformance/config/<nom>/` (`nextflow.config` et fichier `profile` facultatif), enregistrés par `pnpm conformance:record config/<nom>`, comparés sans tenir compte de l'ordre des lignes (Nextflow imprime les portées dans un ordre à lui).
- **Sondé avec 26.10.7** : un profil déclaré deux fois est **remplacé** par la dernière déclaration (les autres blocs, `process {}` par exemple, sont fusionnés) ; une affectation de map remplace la map entière ; `withName: 'A|B'` devient la clé `withName:A|B` ; un profil inconnu échoue par `Unknown configuration profile: 'x'` ; les portées inconnues (`foo = 1`) sont acceptées avec un avertissement, comme ici.
- **Reste** (PR suivantes) : résolution par process (priorité des sélecteurs, sondée avec des process `exec:` qui impriment `task.*`), quantités `4.GB`/`1.h` (MemoryUnit, Duration de member_A), closures (PR 2), champs de niveau `launch` et `infrastructure` après acceptation de l'ADR 0028 (#160).
- **Limite** : les messages d'erreur de syntaxe suivent la forme de Nextflow (`nextflow.config:L:C: …`) sans reprendre son texte mot pour mot.

### 2026-12-15 — `params` et workflows nommés (famille 7 de #137)

- **État des lieux** : un process ne s'exécute que par le `TaskExecutor` de l'hôte (acte 4.1, une directive `maxForks`, une commande de station). Directives et qualificateurs de process n'ont pas de sens sans exécuter un script, et le harnais de conformité n'a pas d'exécuteur : ils sont renvoyés à la famille 10 (exécuteur simulé), sans changement.
- **Fait** : bloc `params { }` typé et `params.x = v` hérité ; workflows nommés (`take:`, `main:`, `emit:`), `w.out`, une seule sortie utilisée comme un channel ; message d'`include` qui renvoie à un fichier unique. Cinq cas de conformité enregistrés avec Nextflow 26.10.7.
- **Refusé, avec message** : types de paramètre autres que `Integer`, `String`, `Boolean`, affectation de `params` dans un workflow, appel d'un workflow avec autre chose qu'un channel, une sortie multiple utilisée comme un channel, `include`.
- **Pas fait** : surcharge de `params` (`--n 7`) : le harnais ne lance Nextflow que sans arguments.

### 2026-12-15 — Opérateurs de channel manquants (#137, famille 8)

- **Fait** : `channel.empty`, `flatMap`, `unique`, `distinct`, `count` (sans argument, avec une valeur, avec une closure), `set` et `tap` (`{ nom }`), `concat`, `ifEmpty` (valeur ou closure), `first { condition }`, `last`, `take`, `until`, `buffer(size:, remainder:)`, `toSortedList` (sans closure, clé, comparateur), `sum`, `min`, `max`, `reduce`, `subscribe` et `randomSample(n, seed)` (générateur de Java reproduit : `java.util.Random` et `Collections.shuffle`). Code dans `runtime/operators-more.ts`. Cas de conformité `operators-more`, enregistré avec Nextflow 26.10.7.
- **Piège** : `take(0)` ne se termine jamais dans Nextflow 26.10.7 (la sonde reste bloquée) : refusé avec ce message.
- **Refusés** : `randomSample` sans graine, `buffer` positionnel ou avec `skip`, `flatMap` rendant une map, tris de valeurs mixtes, `ifEmpty(null)`, `reduce` d'un channel vide sans valeur initiale, `collectFile`, opérateurs sur un channel de valeur.
- **Trace** : les éléments retenus sans être transmis (doublons de `unique`, reste de `buffer`, au-delà de `take`) sont notés `filter` ; une raison plus précise demanderait une clé de traduction dans le jeu.
- **Reste** : `merge`, `collate`, `transpose`, `cross`, `splitText`, `multiMap`, `toInteger`, `collectFile` ; décimaux dans `sum`, `min`, `max` (après #145).

### 2026-12-15 — Intervalles, `as`, `assert`, `try`/`catch` (famille 5 de #137)

- **Fait** : intervalles entiers (`..`, `..<`, descendants, indices négatifs, `l[1..2]`, `s[-2..-1]`), `as Integer|String|Boolean|List|Map`, `assert`, `try`/`catch` (types connus, `e.message`). Quatre cas de conformité (`ranges`, `ranges-channels`, `as-cast`, `try-catch`) enregistrés avec Nextflow 26.10.7.
- **Corrigé au passage** : `list[-9]` hors de la liste est une erreur (pas `null`) ; `1 % 0` dit `/ by zero`.
- **Refusé, avec message** : intervalles de chaînes ou de décimaux, plus de 100 000 nombres, `..<` qui sort de la liste, `as` vers un autre type, `catch` d'un type inconnu, `throw`.
- **Limite** : un échec d'`assert` donne la première ligne du vrai message (la source de l'instruction, relevée dans le script) ; le dessin des valeurs qui suit n'est pas reproduit. Un échec avec message ou sur plusieurs lignes est refusé. `catch (e: AssertionError)` et `e.getMessage()` marchent. La classification des erreurs de chaîne ne dépend plus de #144. Le harnais de conformité ne couvre pas les erreurs de script : les messages sont en tests unitaires.

### 2026-12-15 — Nombres du simulateur (#137, famille 4)

- **Fait** : les décimaux (`BigDecimal` de Groovy : `1.5`, `2.50`), `/` (toujours un `BigDecimal`, même sur deux entiers : `10 / 4` donne `2.5`, `1 / 3` donne `0.3333333333`), `%` sur décimaux, `**` (exposant entier positif), comparaisons et `==` numériques, `*=`, `/=`, `%=`, `**=`, `& | ^ ~ << >>` sur entiers, `intdiv`, `abs`, `round()`, `round(n)` et `toInteger()` sur décimal. Code dans `runtime/numbers.ts`. Cas de conformité `numbers` et `numbers-methods`, enregistrés avec Nextflow 26.10.7.
- **Précision** : l'affichage reprend `BigDecimal.toString` (`1E-7`, `2E+1`) ; `contains`, `indexOf`, `in` utilisent `equals` de Java (`[2].contains(2.0)` est faux), alors que `==` compare les valeurs.
- **Refusés** : `**` avec exposant négatif ou décimal (Groovy rend un `Double`), `Long` (`2 ** 31`, dépassement d'un `Integer`, que Groovy fait boucler), littéraux avec exposant ou suffixe, `round` d'un entier, `floor`/`ceil` (absents de Nextflow), décimaux comme clés de map.
- **Reste** : `sum`, `max`, `min`, `toSorted` et `<=>` sur des décimaux, à faire une fois #142 fusionnée (mêmes fonctions). Décimaux dans `JsonSlurper`.

### 2026-12-15 — Méthodes de chaîne (#141, famille 3 de #137)

- **Fait** : les méthodes de la page String de la référence, dans `packages/sim/src/runtime/string-methods.ts`, avec les messages d'erreur du vrai Nextflow (`substring`, `s[i]` hors limites, `* -1`, `toInteger`). Cas de conformité `cases/string-methods` enregistré avec Nextflow 26.10.7. `toInteger` et `isInteger` ignorent maintenant les espaces autour, comme Groovy ; `replace('', x)` insère comme Java.
- **Expressions régulières** : `replaceAll` et `replaceFirst` acceptent les constructions lues pareil par Java et JavaScript ; le reste est refusé avec un message.
- **Refusé** : décimaux et Long, `md5`, `sha256`, `execute`, `stripIndent`, intervalles `s[1..2]` (les intervalles sont une autre famille), et `padLeft`, `take`… que la page ne documente pas.
- **Limite du harnais** : un cas de conformité ne peut pas se terminer par une erreur de script ; les messages d'erreur sont vérifiés par des tests unitaires, sondés à la main contre Nextflow.
- **Reste** : les méthodes de map `collectEntries`, `count`, `groupBy`, `findResults`, à faire après la fusion de #140.

### 2026-12-15 — Console en terminal, indices repliables (#136)

- **Fait** : la console s'accroche sous l'éditeur, sur fond sombre. Sa hauteur se règle avec une poignée (souris, flèches, Début et Fin, double-clic pour la hauteur par défaut), est gardée dans le navigateur, et l'éditeur garde toujours 140px. Les indices payés se replient et se rouvrent gratuitement : le dernier payé s'ouvre, tous sont repliés à l'arrivée. « Attendu » reste dans la colonne de droite. Amendement de l'ADR 0015 ; `DESIGN.md`, `12-ecran-de-jeu.md` et le brief d'écran alignés.
- **Vérifié** dans Chrome (1440 × 900) : actes 1 et 2, avec et sans Flux, erreur de simulateur, poignée au clavier et à la souris, rechargement.
- **Reste** : à rebaser selon l'ordre de fusion avec `test/rc-flow-browser` (ChatGPT, #131), qui touche aussi `App.svelte`.

### 2026-12-15 — Méthodes de liste du simulateur (#137, famille 2)

- **Fait** : `any`, `every`, `inject` (avec ou sans valeur initiale), `toSorted` (sans closure, clé, comparateur), `toUnique` (idem), `max`, `min` (idem), `sum` (entiers, chaînes, listes ; avec closure), `join()`, `collectMany`, `take`, `takeWhile`, `reverse`, `head`, `tail`, `init`, `subList`, `withIndex`, `collate`, `intersect`, et `<=>` sur entiers et chaînes. Code dans `runtime/list-methods.ts`. Cas de conformité `list-methods` et `list-methods-more`, enregistrés avec Nextflow 26.10.7.
- **Ajouté ensuite** : `sort` et `unique` (sans closure, clé, comparateur ; `sort(false)` et `unique(false)` travaillent sur une copie), qui modifient la liste en place et renvoient la même liste, et `flatten` ; cas `list-sort-unique`.
- **Refusés avec message** : `getIndices` (intervalle), `toSet` (l'ordre d'un HashSet dépend du hachage Java), tris de valeurs non comparables, closures à mauvais nombre de paramètres, `subList` hors bornes, `collate` de taille 0.
- **Piège** : `sort()` et `unique()` changent la liste d'origine et renvoient cette même liste. La page `List` de la stdlib ne les documente pas, mais un débutant les écrit.
- **Reste** : mettre à jour les lignes « List » de l'inventaire (#141) à la fusion.

### 2026-12-15 — Inventaire de couverture du simulateur (#137)

- **Fait** : section « Inventaire de couverture » et plan de familles de PR dans `04-simulateur.md`, relevés dans `packages/sim/src/runtime` et `conformance/cases`. Quatre états : vérifié, refusé pas encore fait, refusé hors navigateur, implémenté non vérifié.
- **Écart de doc corrigé par l'inventaire** : `04-simulateur.md` annonçait des méthodes absentes du code (`any`, `every`, `inject`, `sort`, `unique`, `max`, `min`, `subMap`, `tokenize`, `flatMap`, `count`, `take`, `last`, `set`, `channel.empty`…). Elles sont marquées `⚠ doc`.
- **À vérifier** : `find`, `first`, `flatten`, `channel.value` existent sans cas de conformité.
- **Reste** : les familles de PR (itération sur Map : member_B).

### 2026-12-15 — Itération sur une Map (#137)

- **Fait** : `each`, `collect`, `findAll`, `find`, `any`, `every` sur une map, avec une closure à un paramètre (une entrée `e.key`, `e.value`) ou à deux (`k, v`). `findAll` rend une map, `find` une entrée (affichée `k=v`). Cas de conformité `cases/map-iteration` enregistré avec Nextflow 26.10.7 (ordre d'insertion, entrée seule, dans une liste et dans une map, map vide).
- **Refusé, avec message** : `sum { … }` sur une map (le vrai Nextflow échoue ; le message propose `values().sum()`), closure à trois paramètres ou plus.
- **Piège** : un paramètre de closure inutilisé donne un avertissement de lint ; le préfixer par `_`.

### 2026-12-15 — ADR 0027 : couverture du simulateur

- **Décision du propriétaire** : le simulateur doit accepter tout ce qu'un débutant peut écrire en suivant la documentation, sans attendre qu'un niveau en ait besoin. Il ne doit jamais inventer de comportement : chaque ajout passe par la conformité. Les refus doivent guider, sans laisser croire que le code est peut-être juste.
- **Fait** : ADR 0027 ; `CLAUDE.md`, `04-simulateur.md` et `10-risques-questions.md` alignés.
- **Reste** : l'inventaire page par page de la référence (#137).

### 2026-12-15 — `<<` et messages de refus (#134)

- **Fait** : `<<` ajoute à une liste en place (y compris `null`) et ajoute les entrées d'une map, chaînable. Cas de conformité `cases/left-shift` enregistré avec Nextflow 26.10.7. Sur un nombre (décalage de bits), il reste refusé.
- **Messages** : un refus ne dit plus que le vrai Nextflow accepte « peut-être » le code. Il propose d'écrire autrement ou le mode local. Quand une valeur `null` est en cause, il rappelle qu'une clé mal orthographiée rend `null` sans erreur.
- **Reste** : `each` sur une map avec une closure à un seul paramètre (entrée de map), à traiter avec l'inventaire (#137).

### 2026-12-15 — `+=` et `-=` dans le simulateur (#134)

- **Constat du propriétaire en jouant 1.4** : le simulateur refusait `sum += amount`, alors que `04-simulateur.md` déclarait `+=` et `-=` pris en charge et que le vrai Nextflow l'accepte.
- **Fait** : `+=` et `-=` sur une variable, closures comprises (même sémantique que `+` et `-`). Cas de conformité `cases/compound-assign` enregistré avec Nextflow 26.10.7. Les autres opérateurs composés et l'affectation composée sur une propriété ou un index restent refusés.
- **Reste** : reformuler le message de `each` sur une map avec une closure à un seul paramètre, qui laisse croire au joueur que son code est peut-être juste (#134).

### 2026-12-15 — Retouches narratives de l'acte 4 (#68)

- **Fait** : textes de l'acte 4 alignés sur l'arc. 4.1 annonce la vallée et le premier vrai nettoyage, et dit pourquoi le tamis passe en premier ; 4.2 part d'un problème visible (« unknown » dans la console) ; « modèle » et « simulé » sont sortis des consignes de 4.3, 4.4 et 4.6 ; la consigne de 4.8 est raccourcie, sans « coûts provisoires ».
- **Indice de fin d'acte** : 4.8 met 10 unités de polluants éternels sur A03. Quelle que soit la stratégie, il en reste (7 après le filtre à charbon, 1 après l'incinérateur), et la parcelle le montre après le rejeu. Coûts inchangés ; pollution restante et résidus mis à jour dans `checks.test.ts` et `conformance/check-treatment-budget.ts`, vérifiés avec le vrai Nextflow (solution : 69 restantes, 79 de résidus).
- **Aussi** : pile de l'acte 4 (#102 à #126) fusionnée dans main le 2026-12-15 (`3dfd3ea`), sur accord du propriétaire ; #128 rouverte et reciblée sur main (compte rendu sur #101).

### 2026-12-15 — Régression des variantes de l'acte 4.8 (#126)

- CI 49429261960 : 3 tests en échec, 109 verts. Le renommage `_f` dans la solution a invalidé les substitutions textuelles des stratégies alternatives. Correction des deux harnais (`d834183`, `45754ea`) et garde de présence unique de la ligne canonique. Aucun changement de coût, de rendement ou de certification.
- Nouvelle CI à confirmer ; aucun test natif exécuté localement dans cette session. Ne pas fusionner ni publier avant validation.

### 2026-12-15 — Reprise recette de l'acte 4 (#126/#129)

- Correctif ciblé sur la solution du niveau 4.8 : les trois paramètres de fiche inutilisés des filtres deviennent `_meta`, et les trois paramètres fichier inutilisés de `view` deviennent `_f`. Code de départ, traitements et critères de certification inchangés (commit `4f5436d`).
- Validation locale Nextflow non exécutée dans cette session (pas d'environnement natif attaché) ; relance des CI GitHub et nouvelle recette `nextflow lint` à confirmer par Claude. Les autres constats de #129 (narration, console, présentation des erreurs et de la parcelle) restent ouverts et non corrigés ici. Aucune fusion ni publication.

### 2026-12-15 — Acte 4.8, premier défi ouvert (#125)

- Huit leçons implémentées sur branches empilées : sélection de traitements et budget réel du modèle, trois stratégies de référence, coûts/quantités/résidus calculés à partir des tâches et sorties. CI native et recette interactive à confirmer. Coûts boudin provisoires dans ADR 0026. Pas de classement, de fusion ou déploiement.

### 2026-12-15 — Acte 4.7, diagnostic des tâches (#121)

- Instantanés des commandes effectivement soumises, logs et codes de sortie fournis par le host, inspecteur work virtuel bilingue, niveau de réparation du nom staged. Cas d'erreur native et solution vérifiés en CI ; recette interactive à confirmer. Aucun renderer modifié.

### 2026-12-15 — Acte 4.6, culture partageable (#119)

- Canaux value, first, conservation du mode map/view, valeurs réutilisées par le process, seuil partagé, contrôle de provenance. Leçon FR/EN et modèle culture proposé dans ADR 0026. Validation native starter/solution et tests de non-régression à confirmer. Aucun nouveau graphisme ni déploiement.

### 2026-12-15 — Acte 4.5, agents consommables (#117)

- Premier atelier BRAID et application ABSORB, flatten, deux entrées de file, preuves de provenance des jetons, résidu soaked_booms. Modèle provisoire et contrat proposé ADR 0026. Leçon FR/EN, validation de pénurie native et tests à confirmer. Aucun nouveau graphisme ni déploiement.

### 2026-12-15 — Recette navigateur de l'acte 4 (#126, #101)

- **Fait** : 4.1 à 4.8 de #126 (`6373d0a`) joués dans Chrome en français et en anglais, départ puis solution, et `nextflow lint` 26.10.7 sur chaque code. Rapport : `docs/revues/recette-acte-4/README.md`.
- **Résultat** : les huit niveaux se certifient dans les deux langues, sans fuite de français, clavier compris ; la parcelle suit les valeurs traitées.
- **Bloquant** : la solution de 4.8 a six avertissements de lint (`f` inutilisé dans `view { meta, f -> … }`).
- **Reste** (ChatGPT, #126) : forme de l'erreur de 4.7, consigne de 4.8, texte du panneau work, retouches narratives de l'acte 4 et indice de 4.8 ; règle de la parcelle après un lancement partiel (#64).
- **Aussi** : #122 (indice de l'acte 6 dans les relevés traités de 6.4) et #124 (revue de lisibilité FlowRenderer, `docs/revues/flowrenderer-rc/`) fusionnées le 2026-12-15.

### 2026-12-15 — Arc narratif décidé (#68)

- **Décisions du propriétaire** : polluants éternels comme fil rouge, collègue de l'autre région comme second personnage récurrent (personnages sans nom pour l'instant), dernier niveau de chaque acte révélateur, retouches en une PR par acte.
- **Fait** : arc reporté dans `02-univers.md` (section « L'histoire », indice par acte ; couleur des métaux du glossaire passée en rouille) et `06-curriculum.md` (un indice par acte).
- **Reste** : retouches des actes 1, 2, 3, 6, 7 ; 4.1 et 4.2 côté ChatGPT (#103, #105).

### 2026-12-15 — Revue narrative et proposition d'arc (#68)

- **Fait** : revue des `story`/`goal` des 27 niveaux de main et de 4.1/4.2 (#103, #105, lus sans modification), face à `02-univers.md` et `06-curriculum.md`. Rapport : `docs/revues/narration/README.md`.
- **Constats** : chaque niveau part bien d'un besoin concret et le ton est juste ; mais le fil rouge est absent, le passage à l'échelle n'est pas annoncé, la première dépollution (4.1) n'est pas mise en scène, 4.2 n'a pas de problème visible sur la carte, le collègue de l'autre région n'existe pas ; 3.4 contredit le glossaire (séparateur et roche).
- **Proposition** : les polluants éternels comme fil rouge, un indice par acte lu dans les sorties du joueur, deux personnages récurrents, huit petites retouches.
- **Reste** : quatre décisions du propriétaire, puis une PR de retouches par acte ; arc validé à reporter dans `02-univers.md` et `06-curriculum.md`.

### 2026-12-14 — Acte 4.4, sorties nommées et résidus (#108)

- Deux sorties `emit`, fichiers atomiques, ports/parents réels, capacité separator du paquet stations. Niveau FR/EN, contrôles exacts sur fichiers/labels/fiches et bilan du modèle (300 = 113 + 187), stock textuel des boues issu des sorties. Validation native et recette CI ; aucun développement graphique ni déploiement.

### 2026-12-14 — Acte 4.3, concurrence bornée (#106)

- Ordonnanceur logique d'admissions et terminaisons, directive `maxForks` littérale, contrôles de lifecycle et sorties réelles, troisième exercice FR/EN. Trace V2 inchangée, pas de temps physique simulé. Contrôle natif indépendant des intervalles de tâche. CI et recette à confirmer ; aucun moteur graphique modifié.

### 2026-12-14 — Acte 4.2, la fiche voyage avec le relevé (#104)

- Sous-ensemble tuple val/path symétrique, métadonnées chaînes conservées en sortie et dans les preuves de fichiers. Leçon FR/EN, contrôles exacts sur paires fichier/fiche, tests de métadonnées interverties, entrées mal formées et filiation. Validation native épinglée et build candidat par CI ; pas de nouveaux graphismes ni de déploiement.

### 2026-12-14 — Premier niveau de traitement (#101)

- Socle #102 : test natif épinglé vert 49410188458, deux sorties identiques sur 20 graines. Le niveau 4.1, le contrôle `task_outputs`, la capacité sieve du worker et la projection des relevés réels sont préparés sur branche empilée. Aucun moteur graphique modifié. Certification distincte de l'état de la carte.
- CI complète et parcours navigateur à vérifier ; pas de fusion. Voir `docs/act4-first-process.md`.

### 2026-12-14 — Acte 4.1, socle process (#101)

- Première capacité de tâche virtuelle injectée, process à une entrée et sortie path, résultats et filiation réels. Aucun métier dans le simulateur, aucune exécution shell ; ancien refus conservé sans capacité. Cas de comparaison native sur deux relevés, 20 graines, tests négatifs. Voir `docs/act4-first-process.md`.
- CI et revue du contrat à confirmer ; le niveau bilingue et son intégration au worker et à la vérification des fichiers restent à réaliser. Pas de travaux graphiques.

### 2026-12-14 — Revue Chrome du pack RC (#98)

- **Fait** : revue en lecture seule de #98 (`a4e232f`) sur BiomeRenderer 6.7 (`973d4cb`), vrai GPU, 19 niveaux navigateur et deux fixtures. Rapport et captures : `docs/revues/rc-hd/`.
- **Constats** : rouille réussie, raccords et coins fermés ; confettis à reprendre (trame régulière, éclats hors du bloc) ; bidon redessiné en rupture de style ; les sept autres objets s'intègrent.
- **Piège** : l'adaptateur de main pointe encore vers les terrains du moteur (`sol`, `lac`) et n'active pas les nappes ; l'intégration (#97) devra le changer.

### 2026-12-14 — Ton des objets révisé (ADR 0025)

- **Décision du propriétaire** : aucun objet du pack Disgusting n'est exclu. Matières fécales, fût radioactif, explosifs, déchet biologique, sanitaire (#90), et couche souillée, toilettes, sac biologique (#77, #87) rétablis. Inchangé : un objet n'apparaît que si le niveau le déclare.
- **Point ouvert** : pictogrammes réglementaires sur les nouveaux objets (le bidon corrosif reste sans pictogramme).
- **Reste** : le pack RC (#98) doit élargir sa liste fermée d'objets.


### 2026-12-14 — Points ouverts de l'ADR 0025 tranchés

- **Décisions du propriétaire** :
  - métaux en rouille `#c8612b` ;
  - microplastiques en confettis ;
  - ton des objets selon la recommandation de Claude : on garde l'égout, la graisse, la batterie, les déchets électroniques, les aliments putréfiés, le pneu, la canalisation et le bidon ; on retire la couche, les toilettes et le sac biologique ; on n'ajoute ni matières fécales, ni radioactivité, ni explosifs.
- **Fait** : amendement de l'ADR 0025 ; rouille appliquée aux jetons (`app.css`, `Patterns.svelte`, pixels `#4a1d0c`), à l'adaptateur et à son test, à `DESIGN.md` et aux ADR 0021 et 0024.
- **Reste** : le pack Disgusting (ChatGPT) doit dessiner les microplastiques en confettis et retirer les trois objets.
- **Piège** : sur la maquette ×1, les taches de métaux restent les éclats gris de l'atlas de référence, alors que les jetons passent en rouille. L'accord visuel viendra avec le pack Disgusting.

### 2026-12-14 — Terrains et décors illustrés en haute définition (#91)

- **Fait** : `build-substrates-hd.mjs` génère les cinq terrains et leurs décors en illustration, à ×4 (environ 700 Ko) et ×2 (environ 230 Ko). Le pack fournit les mêmes emplacements que le pack ×1, avec une grille haute définition et des bords biseautés à la place des transitions. `verify-substrates-hd.mjs` passe contre BiomeRenderer 6.6 : emplacements, densité, géométrie logique, plans réels, décor sous les taches. Nouvelle CI `terrain-hd.yml`, avec une double génération identique. Vérifié dans Chrome avec le pack Disgusting : aucune erreur.
- **Limites** : les terrains restent moins détaillés que les illustrations Disgusting ; deux variantes de dessus par terrain seulement ; le décor passe sur les nappes tant que le moteur ne change pas son ordre de dessin (biomerenderer#26).
- **Reste** : revue artistique du propriétaire ; moteur ≥ 6.4 publié avant toute intégration.

### 2026-12-14 — ADR 0025 : la parcelle illustrée en haute définition (#91)

- **Décision du propriétaire** (après la revue #88) : on garde les illustrations du pack Disgusting ; les terrains et les décors évoluent pour leur correspondre. L'ADR 0025 remplace le pixel art de l'ADR 0021 et garde ses autres règles (décor, une forme par polluant, certifier n'est pas dépolluer). Il ajoute un garde-fou Terra Nil : des blocs sur fond neutre, sans paysage continu, et une carte qui ne reverdit pas.
- **Docs alignées** : `CLAUDE.md`, `PRODUCT.md`, `DESIGN.md`, `01`, `02`, `10`, `13`.
- **Points ouverts** : couleur des métaux (rouille ou gris argent), forme des microplastiques, ton des objets.
- **Reste** : terrains et décors illustrés en ×2/×4 (deuxième PR de #91) ; un moteur ≥ 6.4 publié avant toute intégration ; l'ordre de dessin du décor sous les nappes (biomerenderer#26).

### 2026-12-14 — Revue du pack Disgusting dans Chrome (#88)

- **Fait** : revue visuelle de la pile #77 → #87 sur BiomeRenderer 6.6.0-alpha.0, avec le vrai GPU (Apple M5), en lecture seule. Rapport et captures dans `docs/revues/disgusting-chrome/`.
- **Constats** :
  - haute définition conforme (même emprise) ;
  - style presque photographique en rupture avec la parcelle en pixel art (ADR 0021) ;
  - métaux en rouille orange au lieu du gris argent, microplastiques en fibres au lieu de confettis ;
  - nappes trouées au coin intérieur d'un bloc de 2×2 ;
  - décor compact dessiné par-dessus les nappes par V6.6 ;
  - faces répétitives.
- **Reste** :
  - arbitrages du propriétaire : style, couleurs, ton ;
  - corrections ChatGPT et BiomeRenderer : nappes, ordre de dessin, faces.
- **Piège** : en mode `material`, le décor de #85 passerait sur les nappes tant que le moteur ne change pas son ordre de dessin.

### 2026-12-14 — Décors originaux des cinq terrains (#83)

- **Fait** : `build-substrates.mjs` dessine six variantes de décor par terrain (herbe sèche, galets, mottes, buissons secs, pierres, lichen, roseaux, nénuphars, bornes, rares arbres), sans forme ni couleur de polluant, et sert les 970 noms `decor/ze-*` du moteur. `verify-substrates.mjs` vérifie qu'ils sont tous externes et que le décor est dessiné avant toutes les taches au plein détail. Adaptateur : option `decor` (mode `compact`, désactivée par défaut, prise en compte par `diffPlot`). Maquette : décor activé, case « Décor des terrains », `?decor=off`. Vérifié dans Chrome (Apple M5, WebGL) sur 2.1 et deux équipes, avant et après traitement : aucune erreur.
- **Piège** : au niveau de détail 1 et plus (tuile sous ~34 px), le moteur trie un décor agrandi avec les marqueurs ; la maquette n'y descend pas. À signaler à BiomeRenderer si le jeu doit afficher de grandes cartes.
- **Reste** : revue artistique du propriétaire ; décor du jeu lui-même au moment de l'intégration de la parcelle.

### 2026-12-14 — Règle « pas de décor en v1 » levée (#78)

- **Fait** : à la demande de l'utilisateur, après la validation 6.3.1 (#76), amendement de l'ADR 0021 : le décor discret est permis dès la première version, un par terrain, dessiné dans le pack de Zero Emit, jamais sur une tache, un identifiant ou un marqueur, identique avant et après traitement (pas de carte qui reverdit), sans forme de polluant, désactivable. Brief `docs/13`, `docs/terrain-pack.md` et ADR 0024 alignés. Documentation seule.
- **Reste** : dessiner les décors `ze-*` dans `build-substrates.mjs` et activer `decoration` dans l'adaptateur (PR suivante) ; vérifier dans Chrome qu'aucun décor ne couvre une tache. À vérifier : la façon dont BiomeRenderer place un décor sur une tuile polluée (sinon, l'adaptateur passe `decoration:"none"` sur ces tuiles).

### 2026-12-14 — Tableau des palettes de la maquette corrigé

- **Fait** : le tableau « palettes » de la maquette de parcelle lit les couleurs du Flux dans les jetons du jeu (`--p-*` de `app.css`) au lieu d'une copie figée d'avant #67, et affiche l'accord en texte (« identique » / « différent »). Les cinq polluants sont identiques au catalogue BiomeRenderer. Le piège noté pour #72 est levé.

### 2026-12-14 — Validation graphique de BiomeRenderer 6.3.1 dans Chrome

- **Fait** (#64, biomerenderer#20) : validation sur WebGL réel (Apple M5). Parité V5.9 → 6.3.1 conforme ; maquette identique au pixel près sur 6.3.1 ; mouvement réduit dynamique, taille selon la valeur et `renderFrame` conformes ; pas de fuite du moteur (PixiJS garde un shader par application : réutiliser une instance). Rapport et captures : `docs/maquettes/parcelle-iso/validation-6.3.1/`.
- **Constat** : la richesse de V5.9 (décors, halos) se perd sur la parcelle, faute de décors dans le pack Zero Emit et parce que la teinte de surface est coupée. Pistes à arbitrer : décors originaux par terrain, réglage de teinte, règle « pas de décor en v1 ».
- **Reste** : revue artistique du propriétaire ; comparaison visuelle de FlowRenderer 0.6.4 avec le prototype SVG (faite, flowrenderer#24).

### 2026-12-14 — Réglages recommandés appliqués à l'adaptateur de parcelle

- **Fait** : `PLOT_OPTIONS` passe à `labels: false` et `surfaceTint: "off"` ; `markerDensity: "sparse"` retiré du catalogue. Test unitaire dédié ; ADR 0024 amendé ; la maquette perd ses surcharges et rend à l'identique (captures vérifiées).
- **Vérifié** : contrat de types et `inspectScene` contre BiomeRenderer épinglé (`d94c0b7`) sur tous les niveaux ; pack de terrains vérifié (480 plans de rendu).
- **Reste** : validation artistique et GPU (#64) ; version publiée et verrouillée du moteur avant toute dépendance de production.
- **Piège** : le tableau « Flux, fiche » de la maquette (`TOKEN` dans `main.ts`) garde les anciennes couleurs des jetons, antérieures à #67 ; à corriger à part.

### 2026-12-14 — ADR 0024 accepté

- **Décision de l'utilisateur** : l'ADR 0024 (adaptateur de parcelle vers BiomeRenderer) passe à « accepté ». Section « Amendements » : le pack de terrains (#63) remplace le catalogue provisoire, la palette est arbitrée (#67), et les réglages recommandés par la maquette (`surfaceTint: "off"`, sans `markerDensity: "sparse"`, `labels: false`) restent à appliquer.
- **Reste** : version publiée et verrouillée du moteur avant toute dépendance de production ; validation artistique et GPU (#64).

### 2026-12-14 — ADR 0022 et 0023 acceptés

- **Décision de l'utilisateur** : l'ADR 0022 (frontières architecturales, indépendance de l'univers) et l'ADR 0023 (trace v2, console synchronisée) passent de « proposé » à « accepté ». Index des ADR, `CLAUDE.md` et `AGENTS.md` suivent. Le contenu des décisions ne change pas.
- **Reste** (#53, #55) : validation clavier et accessibilité de la console, adaptation de FlowRenderer à la trace v2 (chantier de ChatGPT).

### 2026-12-14 — Jetons de polluants alignés sur BiomeRenderer (#67)

- **Décision de l'utilisateur** : les jetons du Flux, la fiche, la légende et le plan actuel prennent les couleurs du catalogue de BiomeRenderer (hydrocarbures #30334a, métaux #a9b5c8, microplastiques #f38cc9, solvants #b66cf4, polluants éternels #c4f9ef). Un polluant a la même couleur sur le plan isométrique et dans le Flux.
- **Motifs** (`Patterns.svelte`) : la couleur du catalogue devient le fond, les pixels une teinte sombre de la même famille ; dispositions inchangées. Chaque motif garde une partie à 3:1 contre le papier, et 3:1 entre ses deux teintes. `DESIGN.md`, sa sidecar, le glossaire (`02-univers.md`) et la maquette `ecran-flux.html` suivent.
- **Vérifié dans Chrome** (niveau 2.1) : plan, fiche, légende, jetons du Flux ; typecheck, 419 tests, svelte-check verts.
- **À faire, noté par l'utilisateur** : retravailler le scénario pour qu'il ne soit pas décousu et serve vraiment l'apprentissage (issue dédiée).

### 2026-12-14 — Plan isométrique : brief confirmé (#64)

- **`/impeccable shape`** du plan isométrique : brief `docs/13-parcelle-isometrique.md`, confirmé par l'utilisateur avec ses corrections. Moteur BiomeRenderer via l'adaptateur (#61, ADR 0024), terrains du pack de #63, taches de l'atlas de BiomeRenderer ; vue compacte dans la colonne de droite et « Agrandir la parcelle » ; double HTML accessible ; plan HTML actuel si PixiJS échoue ; pas de décor en v1 (règle levée le 2026-12-14, #78).
- **Certifier n'est pas dépolluer** : récompense symbolique d'un côté, nouvelles valeurs explicites du jeu (`updateCells`) de l'autre. Seuil et certification : présentation côté Zero Emit.
- **Métaux en gris argent `#a9b5c8`** sur le plan : amendement de l'ADR 0021 et `DESIGN.md`.
- **Volumes réels** : 29 niveaux, 1 à 8 tuiles (3 ou 6 le plus souvent), 3 zones et 4 colonnes au plus. Les grandes cartes restent une hypothèse.
- **Maquette** (#66, empilée sur #63) : `docs/maquettes/parcelle-iso/`, sur le moteur épinglé, le pack de terrains et l'adaptateur, sans les copier. Elle retient `surfaceTint: "off"` (la teinte efface les terrains), une tache par tuile polluée (sans `markerDensity: "sparse"`, qui laissait B03 sans tache), des identifiants en coordonnées de plateau, un marqueur de seuil dans la face, la fiche à la place de la légende et un bouton accessible par tuile.
- **Besoins publiés** : BiomeRenderer #17 (mouvement réduit : `pulse` ignoré, changement de préférence non appliqué, mesuré dans Chrome), #18 (taille des taches selon la valeur), #19 (image d'un symbole pour la légende) ; recommandations pour l'adaptateur sur #61.
- **Ouvert** : écart des palettes de polluants entre le plan (catalogue de BiomeRenderer) et le Flux (`DESIGN.md`) ; validation artistique et GPU.

### 2026-12-14 — Pack graphique des cinq terrains (proposition)

- #62 : générateur déterministe de 400 frames, planche et manifeste, tests du moteur épinglé sur les raccords et les LOD ; revue visuelle/GPU à effectuer avant intégration. Voir terrain-pack.md. Aucun changement de l'interface.


### 2026-12-14 — Adaptateur BiomeRenderer (proposition)

- #60 / ADR 0024 : projection pure des cartes, catalogue provisoire et diff de mises à jour ; contrat indépendant contre BiomeRenderer V6.2 épinglé, tests sur le pack. CI à vérifier. Pas de changement de l'interface ni de dépendance de production ; validation GPU et dessins des cinq terrains requis avant intégration.

### 2026-12-14 — Consolidation architecture et rejeu (#54)

- #56 fusionnée dans la branche de #54 par Claude Code (cfd567d), pas dans main. Sa validation locale a passé 424 tests, le contrôle d'architecture, le typecheck et le build ; Nextflow 26.10.7 a laissé conformance/runs.json identique. Sur 660 traces, la projection v2 vers v1 est identique après retrait des ajouts du contrat (compte rendu de #56). FlowRenderer V0.5.1 refuse encore les traces avec println : adapter le contrat avant intégration (#51).
- Réconciliation avec main : conservation de toutes les entrées, des ADR 0021 à 0023 et des deux sections de coordination. Les ADR 0022 et 0023 restent proposés. CI de la branche consolidée à vérifier ; revue interactive/accessibilité de la console et extraction du contrôleur de rejeu restent à faire. Aucune fusion vers main sans accord explicite.

### 2026-12-14 — Trace console v2 (proposition)

- #55 : plages stdout enregistrées pour println et view, curseur partagé avec la console, accès distinct au résultat hors rejeu si trace incomplète et fermeture visible. Tests proposés ; conformité native, CI et revue interactive à vérifier. FlowRenderer V0.5.1 reste à adapter avant intégration.

### 2026-12-14 — Frontières architecturales (proposition)

- #53 : ADR 0022 proposé, protocole intersessions dans AGENTS.md et contrôle initial des dépendances de production des packages en CI. Pas de migration ni de séparation de dépôt effectuée. Première CI verte (49255518817). Deuxième incrément : analyse des imports statiques/littéraux TypeScript et Svelte, refus des imports de production non déclarés et des chemins inter-packages hors API ; extraction du résolveur métier de la console, test de substitution de thème avec deux scripts minimaux. Nouvelle CI à vérifier. Les imports dynamiques calculés et le découplage du graphe/jetons restent hors de ce contrôle.

### 2026-12-14 — Protocole de coordination intersessions (#58)

- **Protocole enregistré** dans `CLAUDE.md` (section « Protocole de coordination GitHub », avant « Commandes ») et dans les `AGENTS.md` de FlowRenderer (#4) et BiomeRenderer (#13) : GitHub source de vérité, `gh` pour issues, PR, commentaires et CI ; issue et périmètre annoncés avant tout chantier ; branche dédiée ; compte rendu structuré (modifications, SHA, tests, résultats, limites, prochaine action) dans l'issue et la PR ; aucune fusion sans accord explicite ; pas de relais des comptes rendus par l'utilisateur.
- **Ajout seul**, placé hors des zones modifiées par les PR ouvertes (#54 ajoute `AGENTS.md`, qui renvoie à `CLAUDE.md`, et une section « Coordination et frontières » avant « Règles non négociables »).

### 2026-12-11 — Direction artistique : la parcelle en pixel art isométrique (ADR 0021)

- **#49 fusionnée** (jetons du Flux en 16 bits).
- **Décision de l'utilisateur** : à partir de ses exemples, la parcelle passe en pixel art isométrique (tuiles en bloc, terrains dessinés, décor discret, polluants en taches reconnaissables à leur forme). ADR 0021 ; la règle « Ne pas imiter Terra Nil » de `CLAUDE.md` devient « Ne rien copier de Terra Nil » (images, rendu peint, interface, machines, biomes et animaux à réintroduire) ; `PRODUCT.md`, `01-inspirations.md`, `02-univers.md` et `10-risques-questions.md` suivent. Gitvana : règle inchangée.
- **Prochaine étape** : `/impeccable shape` du plan isométrique, maquette avant code (place dans la colonne de droite, vue agrandie, taille des taches selon la charge, lisibilité du seuil, mouvement réduit). Origine et licence de chaque image à noter (ADR 0004).
- `/impeccable document` lancé sur l'état actuel ; à refaire quand le plan isométrique sera construit.

### 2026-12-11 — Jalon 2 : le style 16 bits gardé, jetons du Flux alignés

- **#48 fusionnée** : le joueur garde le style 16 bits. ADR 0020 l'acte (données en 16 bits, ni personnage ni décor, Silkscreen pour les nombres du plan seulement) ; la ligne de `docs/02-univers.md` sur Gitvana est mise à jour.
- **Motifs en pixels pour toute la page** : `Patterns.svelte` porte la table `PIXELS` et les motifs fixes `pxs-` ; `pollutantFill` les renvoie ; les anciens motifs lisses (`pat-`) disparaissent. Le plan ne garde que ses jumeaux vivants `pxl-`.
- **Jetons du Flux** (`Flow.svelte`, `lib/pixel.ts` avec ses tests) : coins et pentes en escalier (rectangle, pilule, coin plié, étiquette), relief clair en haut et sombre en bas, contour d'encre 2, barre de pollution au pixel (piste en creux, charges peintes avec leur motif, bords à l'unité), trou carré des fiches. États épaissis (maintenant 3, focus 3.5) pour rester au-dessus du contour.
- **Fiche d'une tuile** (`TileDetail.svelte`) : cases carrées aux motifs en pixels.
- **Vérifié dans Chrome** (niveaux 2.1, 2.3, 2.4, 3.2, 3.4, 3.5) : relevés de tuile, documents, fiches, tuples, pilules ; 419 tests, typecheck et svelte-check verts.
- **Idée notée (utilisateur)** : un éditeur avec autocomplétion des mots-clés Nextflow et Ctrl+clic vers l'aide correspondante. À cadrer plus tard (source des mots-clés : les noms prédéfinis extraits par `dsl:extract` ; cible de l'aide : la page officielle ou le champ `docs` du niveau).
- **Reste** : `/impeccable document` pour rafraîchir `.impeccable/design.json` ; étape 8 (essai débutant).

### 2026-12-11 — Jalon 2 : le plan de la parcelle, essai 16 bits

- **Consignes** fusionnées (#47). `/impeccable doctor` : deux chemins morts dans DESIGN.md (corrigés ici), DESIGN.md jugé volumineux (compactage proposé, pas fait : c'est un document lu par des humains), fiche `.impeccable/design.json` périmée (`/impeccable document` à lancer).
- **Brief** (`/impeccable shape`, confirmé) : plan par zones, grille de 16 cases dans chaque tuile, repère de seuil. Puis `/impeccable bolder` sur la demande « plus jeu vidéo » : l'utilisateur a retenu plateau en relief et nettoyage à la réussite, polluants vivants et compteur façon score, « style 16 bits pour voir ».
- **`DepartureBand.svelte` réécrit** : plateau d'encre, une rangée par zone, colonnes par numéro de tuile, places vides en creux ; tuile en relief avec identifiant, total, grille de cases au pixel et repère de seuil ; motifs en pixels animés par paliers (SMIL `discrete`), arrêtés hors de la vue, absents en mouvement réduit, immobiles pour les polluants éternels ; score de pollution en tête ; à la réussite, les cases s'effacent une à une et les totaux descendent. Police Silkscreen (OFL) pour les chiffres et les lettres de zone ; Pixelify Sans écartée (5 lu S, B lu G).
- **Vérifié dans Chrome** : 1, 5 (zone C avec un trou), 6 et 8 tuiles ; tuile allumée par une ligne de console avec le Flux ouvert ; nettoyage en cours et terminé ; le mouvement existe et disparaît en mouvement réduit ; axe sans violation sur le panneau.
- **À trancher** :
  - garder ou non le style 16 bits ; `docs/02-univers.md` disait qu'on se distingue du pixel art rétro de Gitvana : l'essai reste limité au plan (ni personnage, ni décor), et un ADR tranchera s'il est gardé ;
  - à l'acte 1, le niveau ne dépollue rien (on lit des relevés) : le nettoyage à la réussite est une récompense, pas un fait du simulateur ;
  - les jetons du Flux et la fiche de détail gardent les motifs lisses.

### 2026-12-11 — Jalon 2 : les consignes des actes 1 à 3

- **Bloc « Attendu »** fusionné (#46).
- **Consignes réécrites** (18 niveaux, FR et EN) : le problème que montre le code de départ, puis ce qu'il faut obtenir. Chaque constat a été vérifié en lançant le code de départ dans le simulateur (par exemple : 1.3 s'arrête sur A03, 2.2 sort un seul jeton, 3.4 affiche `terrain null`). La consigne nomme l'opérateur qu'exige une vérification `uses_operator`, sauf au 3.7 où le trouver est le but ; elle ne recopie plus les lignes attendues, que le bloc « Attendu » montre.
- **Règle écrite** dans `docs/07-format-niveau.md` (champ `goal`).
- **Mesuré** : 2 lignes d'en-tête à 1440px en français et en anglais ; 3 à 4 lignes à 1100px, la largeur minimale, sans rien couper.
- **Reste** : le graphisme des parcelles ; l'étape 8 (essai par un non-biologiste).

### 2026-12-11 — Jalon 2 : retours sur le jeu publié, éditeur et bloc « Attendu »

- **Retours de l'utilisateur** sur le jeu publié : on ne voit pas la sélection dans l'éditeur, un retour à la ligne ne garde pas le retrait, on ne comprend pas bien ce qu'on attend comme résultat.
- **Éditeur** (#45) : la sélection était dessinée sous le fond opaque de la ligne active, qui est maintenant translucide ; `indentUnit` passe à 4 espaces (le mode Groovy indentait de 2).
- **Bloc « Attendu »** (`/impeccable shape`, brief confirmé : deux panneaux voisins, libellés « Attendu » et « obtenu : ») :
  - nouveau `Expected.svelte`, juste au-dessus de la console : source et ordre des lignes, compte « n/m justes », une ligne fausse suivie de la ligne obtenue, avec le premier caractère qui diffère souligné (`firstDiff` dans `lib/checks.ts`, testé) ; une ligne trop courte finit par une case soulignée ; les lignes en trop sont comptées ;
  - `Checks.svelte` ne garde que les règles et disparaît quand un niveau n'en a pas ;
  - vérifié dans Chrome (1.1 avant et après lancement, ligne trop courte et ligne en trop, 1.6 avant lancement, 3.3 en ordre libre avec le Flux ouvert, anglais, réussie) ; axe : rien de nouveau.
- **À faire** : le second chantier, relire la consigne des 18 niveaux des actes 1 à 3 pour qu'elle dise le problème visible et ce qu'il faut obtenir (au 1.1, rien ne dit que le code affiche `${tile}`) ; le graphisme des parcelles.
- **Piège** : une capture d'élément (puppeteer) peut saisir l'animation `settle` de la console en cours ; la pleine page la montre bien.

### 2026-12-11 — Jalon 2 : fusion de l'étape 7 et déploiement sur GitHub Pages

- **Fusion** : #41, #42 et #43 sur `main`, chaque PR suivante basculée sur `main` avant la fusion de sa base.
- **Déploiement** : GitHub Pages activé (source « GitHub Actions », par l'API). Le workflow `pages.yml` existant publie `packages/game/dist` à chaque poussée sur `main`. Le jeu est à https://chrstphdm.github.io/zeroemit/.
- **Vérifié dans Chrome** (sans tête, sur le site publié) : la page répond, un niveau se lance, le service worker est actif avec la portée `/zeroemit/`, aucune erreur ni requête en échec. Les chemins relatifs (`base: "./"`, `sw.js`, manifeste, adresses en `#/`) suffisent sous un sous-chemin.
- **Défaut corrigé** (vu sur le site publié, présent depuis l'acte 2) : dans une vérification de lignes en échec, la ligne attendue s'affichait une lettre par ligne quand la ligne affichée était longue. La ligne affichée couvrait les colonnes 2 et 3 de la grille, et la colonne 3 a pour minimum `max-content` : elle prenait toute la largeur. La ligne affichée reste maintenant en colonne 2. Vérifié sur les cas « affichée » et « absente ».
- **Piège** : les workflows Pages lancés par les fusions avant l'activation de Pages ont été annulés par la concurrence ; seul le dernier a tourné, après l'activation.
- **À faire (demande de l'utilisateur)** : retravailler le graphisme des parcelles (cartes de tuiles du panneau de droite), jugé « pas très sexy ». À mener avec `/impeccable critique` puis `shape`, dans l'esthétique tableau de bord de données de `02-univers.md` (rien de Terra Nil).
- **Avertissement CI** à suivre : les actions `checkout`, `setup-node`, `upload-artifact` et `pnpm/action-setup` en v4 visent Node 20, déprécié ; GitHub les force en Node 24.

### 2026-12-11 — Jalon 2, étape 7c : audit et polish de l'écran de niveau

- **Audit** (`/impeccable audit`) : 14/20, soit 3 P1, 2 P2 et 2 P3. Le rapport est dans `packages/game/.impeccable/audit/`.
  - *Outils* : axe-core 4 (WCAG 2.2 AA et bonnes pratiques) sur quatre états réels, le parcours clavier, la taille des cibles, le mouvement réduit, et les largeurs 1100, 1280 et 1920. Scripts hors du dépôt.
  - *Détecteur impeccable* : aucun motif à proscrire.
- **Corrigé** (polish) :
  - **P1** : sous 1100px, l'avis « se joue sur ordinateur » cachait tout le jeu, même au zoom (dès 131 % sur un écran de 1440px), contre le critère WCAG 1.4.4. Il propose maintenant « Continuer quand même » : la grille garde sa taille minimale et la page défile, pour toute la session ;
  - **P1** : le nom accessible du bouton Indice ne reprenait pas son texte visible (critère 2.5.3). Le texte visible devient le nom, et le coût passe en `aria-describedby` ;
  - **P1** : les stations du Flux se nomment maintenant par tout ce qu'elles montrent (opérateur, appel, lignes affichées), puis par leur ligne ;
  - **P2** : le raccourci du bouton Lancer n'avait qu'un contraste de 3,5:1. Avec un voile d'encre au lieu du blanc, il passe à environ 6,8:1 ;
  - **P2** : l'éditeur n'avait pas d'indicateur de focus. Quand il a le focus, la barre du fichier prend la teinte d'acte.
- **Après correction**, axe ne relève plus qu'un faux positif : `scrollable-region-focusable` sur `.cm-scroller`, alors que la zone éditable qu'il contient reçoit le focus avec Tab.
- **Pas fait (P3)** :
  - la fiche `.impeccable/design.json`, plus ancienne que DESIGN.md (`/impeccable document`) ;
  - les polices cyrilliques et grecques, gardées hors ligne pour rien (environ 100 Ko).


### 2026-12-11 — Jalon 2, étape 7b : le jeu hors ligne

- **Service worker** en TypeScript (`packages/game/src/sw/sw.ts`, son propre tsconfig avec la bibliothèque WebWorker, vérifié par `pnpm --filter @zeroemit/game check`). C'est une seconde entrée du build Vite, écrite en `sw.js` à côté d'`index.html`.
- **Greffon maison** (`packages/game/vite-offline.ts`), sans Workbox : il remplit la liste des fichiers à garder (ceux du build et ceux de `public/`, sans les polices `.woff` de repli) et un nom de cache tiré de leur contenu. 16 fichiers, à peu près 1,4 Mo.
- **Stratégie** : toute navigation reçoit l'`index.html` gardé, les fichiers viennent du cache, et le reste vient du réseau puis est gardé. L'activation supprime les anciens caches `zeroemit-*`.
- **Mise à jour** : une nouvelle version attend. La page l'annonce (« Une nouvelle version du jeu est prête · Recharger »). Le bouton enregistre la progression, active la version et recharge. On n'active jamais d'office : une page ouverte perdrait les fichiers de son build, comme le Web Worker du simulateur. Le message d'import d'un format plus récent renvoie à ce rechargement.
- **Manifeste** (`public/manifest.webmanifest`), avec l'icône SVG. Chrome ne signale aucune erreur d'installabilité.
- **Vérifié dans Chrome** (sans tête, par un script hors du dépôt, sur le build servi en statique) : première visite, puis rechargement et lancement hors ligne (le simulateur tourne), puis un nouveau build fait apparaître l'annonce, et « Recharger » passe au nouveau cache en supprimant l'ancien.
- **Pas fait** : le déploiement sur GitHub Pages (fait ensuite, voir l'entrée de fusion de l'étape 7).


### 2026-12-11 — Jalon 2, étape 7a : changer d'acte, exporter et importer la progression

- **Rail** : avec trois actes jouables, on ne pouvait revenir à l'acte 1 qu'en tapant l'adresse d'un niveau. Un acte jouable est maintenant un bouton : il ouvre le premier niveau de l'acte encore à certifier, ou son dernier niveau.
- **Export et import** (ADR 0017, complété) :
  - au pied de la liste des niveaux, « Ta progression » avec Exporter et Importer ;
  - l'export télécharge `zeroemit-progression.json` (la progression, plus `exported` et `game`) ;
  - l'import valide le fichier avant tout changement, puis propose Annuler, Remplacer ou Fusionner (par défaut) dans une `<dialog>` modale ;
  - un fichier abîmé ou d'un format plus récent est refusé, avec la raison, et rien ne change.
- **Le côté le plus récent** : la progression garde la date de sa dernière écriture (`saved`, facultatif, format toujours 1). La fusion prend les brouillons du côté écrit en dernier (`mergeImported`, dans `packages/levels`).
- **Autre onglet** : l'événement `storage` rechargeait la progression sans le dire, et l'éditeur gardait l'ancien brouillon. Il recharge maintenant l'écran du niveau et l'annonce. L'import fait de même.
- **Vérifié dans Chrome** (sans tête, piloté par un script hors du dépôt) : changer d'acte, exporter, importer et fusionner (niveau certifié, indices et brouillon restaurés), refus d'un format 2 et d'un JSON cassé, Échap, focus rendu au bouton Importer.
- **Piège** : retirer la `<dialog>` du DOM avant de la fermer perd le focus. Il faut la fermer d'abord et laisser l'événement `close` la retirer.


### 2026-12-11 — Jalon 2, étape 6b : les niveaux de l'acte 3 et le jeu

- **Niveaux** (`levels/act-03-sort-and-assemble/`), sur une même parcelle de six tuiles :
  - 3.1 `filter` sur la pollution totale, lue par `readTile` ;
  - 3.2 la feuille de mission, `splitCsv(header: true)`, et la fiche `[meta, relevé]` avec `file()` ;
  - 3.3 `branch` en deux tuyaux, `oil` et `other`, sans perdre la fiche ;
  - 3.4 `join` avec le cadastre, puis `meta + [terrain: …]`, et une tuile du cadastre hors mission, écartée ;
  - 3.5 `groupTuple` par zone ;
  - 3.6 `combine` des tuiles à hydrocarbures avec les agents du catalogue qui les ciblent ;
  - 3.7 `collect` contre `toList` : le code de départ met les paires à plat.
  
  Codes de départ et solutions passés au `nextflow lint` de la version épinglée : aucune erreur. Les deux avertissements portent sur des codes de départ (3.4 et 3.6 : `cadastre` et `agents` pas encore utilisés), et c'est justement ce que le joueur doit brancher. Les sept niveaux sont enregistrés avec le vrai Nextflow et se certifient dans le navigateur.
- **Jeu** :
  - l'acte 3 est embarqué ;
  - signes de `branch`, `groupTuple`, `combine`, `collect` et `toList` ;
  - `join`, `combine`, `groupTuple`, `collect` et `toList` gardent leurs jetons sous la station, avec la phrase qui convient (un partenaire, ou la fin du channel) ;
  - une liste de valeurs dans un jeton se lit « A01·A03 », et une fiche montre sa première valeur, teintée du terrain de la tuile ;
  - motif `branch-none` dans les fiches des jetons ;
  - les appels des stations sont coupés à 21 caractères : deux `map` voisins se chevauchaient.
- **Revue de finition** (impeccable), corrections :
  - les deux noms de sortie de `branch` se superposaient, et « other » se trouvait sur le tuyau d'« oil » : le nom d'un lien qui quitte son palier s'écrit maintenant à côté de sa descente ;
  - `combine` : le rejeu retirait un élément après sa première paire, alors qu'il s'associe à chaque élément suivant de l'autre côté. Il reste sous la station jusqu'à la fermeture des deux entrées, avec sa propre phrase. Un test échouait avant la correction ;
  - une fiche dans un tuple garde sa forme d'étiquette percée, et une liste d'un seul membre ses crochets (`token.test.ts`) ;
  - le trait pointillé des colonnes apparaît aussi pour les stations qui rassemblent ;
  - signes revus : `groupTuple` en gerbe liée par le haut (il ressemblait à un dièse), `collect`/`toList` en bac ouvert (la boîte à trois points ressemblait au menu « plus d'actions »).
- **Niveau d'exemple** (`levels/examples/04-join-terrain.yaml`) : il gardait la place 3.4. Il passe en 3.8, reste la référence de format des tests, et sort de la liste de l'acte et du compte des certifiés. Il reste joignable en développement, à son adresse.
- **À surveiller** : les plans de l'acte 3 ont six ou sept colonnes. Dans la colonne de gauche, ils dépassent la largeur et la scène défile, comme prévu par DESIGN.md. Si les testeurs ne voient pas le défilement, il faudra revoir la place du flux.

### 2026-12-11 — Jalon 2, étape 6a : le simulateur de l'acte 3

- **Décidé avec l'utilisateur** : les niveaux de l'acte 3 lisent un relevé par une fonction fournie dans le code de départ, `readTile(f)`, qui appelle `new groovy.json.JsonSlurper().parseText(f.text)`. Le vrai Nextflow 26.10.7 l'accepte en syntaxe stricte (lint propre). `splitJson` a été écarté : il découpe un objet en paires clé/valeur.
- **Fait** :
  - `branch`, avec sa closure à étiquettes réécrite comme le fait l'analyseur strict (`OpCriteriaVisitor`) ;
  - `groupTuple`, `combine`, `collect`, `toList`, sans options ;
  - `new groovy.json.JsonSlurper().parseText`, la fonction `file()`, `map + map`.
- **Trace** (complément de l'ADR 0016) : `output` sur les liens et les `emit`, pour que l'élément d'une branche ne parte que sur ses liens ; motif de rejet `branch-none`. Le `Replay` du jeu suit `output`.
- **Cas de conformité** : `read-json`, `branch-basic`, `group-tuple`, `group-tuple-shapes`, `combine`, `collect-to-list`, `collect-display`, `map-plus`.
- **Vérifié avec le vrai Nextflow 26.10.7** :
  - `collect` émet un `ArrayBag` : `view` l'affiche entre apostrophes (`['A01', 42, 'B01', 7]`), mais pas `"${…}"`, `println`, ni un sac dans une liste. `"Zone ${zone}: ${ids}"` après `groupTuple` affiche donc `Zone A: [A01, A02]` ;
  - `collect` sur un channel vide n'émet rien, `toList` émet `[]` ;
  - `groupTuple` émet ses groupes à la fin, dans l'ordre d'apparition de leur clé ;
  - `combine` déplie les listes : `[A01, 42, skimmer]` ;
  - une sortie de `branch` inconnue donne `No such variable: Exception evaluating property 'huge' for nextflow.script.ChannelOut…`, repris mot pour mot.
- **Pas fait, faute de niveau qui en ait besoin** : `flatten`, les options de `join` (prévues dans le plan du jalon 2), et les options de `groupTuple`, `combine` et `collect`, qui sont refusées.

### 2026-12-11 — Jalon 2, étape 5b : les niveaux de l'acte 2 et le jeu

- **Niveaux** (`levels/act-02-tiles-in-motion/`) :
  - 2.1 `fromPath` sur huit tuiles ;
  - 2.2 `fromList` contre `of` : le code de départ n'émet qu'un jeton, la liste entière ;
  - 2.3 `[tuile, zone]` tirés de `baseName` ;
  - 2.4 `fromFilePairs` sur `map/pairs/*_{before,after}.json`, avec le piège du tri (`after` avant `before`) et B02 sans partenaire ;
  - 2.5 deux équipes réunies par `mix`, vérification sans ordre.
  
  Codes de départ et solutions passés au `nextflow lint` de la version épinglée : aucune erreur. Le seul avertissement porte sur le code de départ du 2.5 (paramètre `f` inutilisé), et c'est justement ce que le joueur corrige. Les cinq niveaux sont enregistrés dans `conformance/runs.json` avec le vrai Nextflow.
- **Jeu** :
  - l'acte 2 est embarqué ;
  - le niveau suivant passe d'un acte au suivant et ne propose jamais un niveau d'exemple ;
  - « Autre graine » dans la barre du Flux, seulement quand la graine peut changer le lancement (`seedMatters`) ; la réussite garde la graine du lancement ;
  - `waits()` ne vaut que pour `join` ;
  - signes : flèche de départ pour `fromList` et `fromFilePairs`, traits qui se rejoignent pour `mix` ;
  - un groupe de fichiers dans un jeton se lit « after·before » ;
  - les tuiles allumées par une source utilisent le `globToRegex` du simulateur, accolades comprises.
- **Pièges** :
  - `import.meta.glob` de Vite ne prend pas les classes `[12]` : il faut une liste de motifs ;
  - importer `globToRegex` par l'index de `@zeroemit/sim` faisait entrer tout le simulateur dans le fil principal (722 → 1 136 kB). Il vit maintenant dans `src/glob.ts`, sans dépendance, exporté par `@zeroemit/sim/glob` ;
  - le schéma refuse une tuile sans polluant : une tuile « propre » porte une petite valeur.
- **Revue de finition** (impeccable), trois correctifs :
  - les jetons des deux entrées de `mix` se superposaient avant la station : un lien venu d'un autre palier entre maintenant en diagonale jusqu'à l'anneau, avec un test qui échouait avant ;
  - les deux pilules de la barre descendent ensemble ;
  - « Autre graine » est désactivée pendant un lancement.
- **Corrigé au passage** :
  - la grille des vérifications rognait « absente » quand la ligne attendue est longue ;
  - la barre du Flux écrasait sa méta sur quatre lignes dans une colonne étroite.

### 2026-12-11 — Jalon 2, étape 5a : le simulateur de l'acte 2

- **Décidé avec l'utilisateur** (curriculum mis à jour) :
  - le niveau 2.2 oppose `channel.fromList` à `channel.of`. `channel.value` passe au niveau 4.6 : sans process, rien ne le distingue de `channel.of` ;
  - le niveau 2.5 montre l'ordre d'arrivée avec `mix` et un choix de la graine dans le jeu (étape 5b).
- **Fait** :
  - `channel.fromList` ;
  - `channel.fromFilePairs`, avec ses options par défaut ;
  - `mix` ;
  - les accolades `{a,b}` dans les motifs glob.
- **Cas de conformité** : `from-list`, `mix`, `from-file-pairs`, `from-path-braces`.
- **Vérifié avec le vrai Nextflow 26.10.7** :
  - `channel.of(liste)` émet un seul élément, la liste entière ;
  - les fichiers d'une paire sont triés par nom : `A01_after` passe avant `A01_before`, un piège pour le niveau 2.4 ;
  - un fichier sans partenaire est écarté ;
  - la clé de `s1_R{1,2}` est `s1` : `readPrefix` retire le `_` final ;
  - l'ordre de `mix` change d'un lancement à l'autre, et celui de `fromPath` aussi.
- **Refusé plutôt que deviné** :
  - les options de `fromFilePairs` (`size`, `flat`…), et plus de deux fichiers pour une clé ;
  - les globs avec `[…]`, `**` ou des accolades imbriquées.

### 2026-12-11 — Jalon 2, étape 4b : la bande Flux

- **Fait** : la bande Flux (`packages/game/src/components/Flow.svelte`), au-dessus de l'éditeur, conçue avec impeccable à partir du brief (`12-ecran-de-jeu.md`) et de la maquette :
  - **le plan** : une station ronde par opérateur, avec son signe (flèche montante pour `of` et `fromPath`, triangle pour `filter`, rond qui devient carré pour `map`, œil pour `view`, registre pour `splitCsv`, anneaux pour `join`). Son nom et son appel sont écrits au-dessus ; un clic ou Entrée mène à la ligne du code. Disposition en colonnes par profondeur, une voie par chaîne, des liens à 45° ;
  - **avant le lancement**, le plan vient d'un lancement silencieux du Worker après chaque lint sans erreur (requête `plan`, arrêt au bout de 3 s) ;
  - **après le lancement**, le rejeu de la trace (`lib/flow.ts`, `Replay`) : jetons en file sur les liens, en attente sous `join`, écartés dans la colonne de leur station (trait pointillé), en pile au bout d'une ligne que personne ne lit. La forme d'un jeton suit sa valeur (`lib/token.ts`) : relevé de tuile (teinte du terrain, barre de pollution), fiche pour une ligne de CSV, segments accrochés pour un tuple, document, valeur ;
  - **les commandes** : lecture et pause, pas suivant, fin, rejouer, vitesse ×1 ou ×3, et une phrase qui dit ce que fait le pas. Un pas `view` allume sa ligne dans la console, et un jeton de tuile survolé allume sa puce ;
  - **la disposition** : après un lancement, le flux prend les deux tiers de la colonne de gauche et la colonne s'élargit ; taper du code rend la place à l'éditeur ;
  - avec « animations réduites », le flux démarre en pause et rien ne glisse.
- **Pour l'essayer avant l'acte 2** : en développement seulement (`pnpm --filter @zeroemit/game dev`), le niveau d'exemple `#/sort-join-terrain`. Il n'entre pas dans la version publiée.
- **Vérifié** par `lib/flow.test.ts` : la disposition, et le rejeu sur les 21 cas de conformité (à la fin, rien en transit, toutes les lignes `view` comptées, autant de jetons écartés que de rejets). Les attentes devant `join` et la fourche implicite ont leurs propres cas.
- **Pas encore dans la bande** :
  - les bidons (sorties de workflow, ADR 0018) et les modules de process : le simulateur ne les connaît pas encore ;
  - les signes de `groupTuple`, `combine`, `collect` et du channel de valeur, qui viendront avec leurs opérateurs (actes 2 et 3).

### 2026-12-11 — Jalon 2, étape 4a : la trace d'exécution

- **Fait** : `run` rend la trace de l'ADR 0016 (`packages/sim/src/trace.ts`) :
  - le plan : nœuds à leur position dans le script, liens nommés d'après leur variable ;
  - les événements : `emit` avec les parents de la valeur, `deliver`, `discard`, `view` avec ses rangs, `close`, `error` ;
  - un plafond de 100 000 événements.

  Détail dans `04-simulateur.md`.
- **Vérifié** par `trace.test.ts`, sur les 21 cas de conformité et 5 graines :
  - même graine, même trace ;
  - les lignes de `view` correspondent à la sortie ;
  - aucune valeur ne disparaît sans événement.
- **Écart avec l'ADR 0016** : le motif de rejet `split-empty`, pour un CSV sans ligne. Sans lui, le bilan serait faux. Noté dans `04-simulateur.md`.
- **Découpage de l'étape 4** : `DESIGN.md` est fait (#33). La « carte animée » est désormais la bande Flux (ADR 0015) ; elle vient en 4b. L'écran de campagne (la grande carte) demandera son propre `shape`.

### 2026-12-11 — Jalon 2, étape 3 : le jeu navigateur, acte 1

- **Fait** :
  - `packages/game` : Vite 8, Svelte 5, CodeMirror 6 (mode Groovy). Le simulateur tourne dans un Web Worker, avec un arrêt au bout de 10 s.
  - L'écran de niveau suit le contrat de direction (`packages/game/.impeccable/surfaces/src-app-svelte.md`) :
    - le rail des actes et la liste des niveaux de l'acte ; un niveau s'ouvre quand le précédent est certifié ;
    - l'en-tête : numéro, objectif, bascule FR/EN, Indice avec son coût annoncé (−5, −10, −20 %), Lancer (Ctrl+Entrée, ⌘+Entrée sur Mac) ;
    - l'éditeur, avec le lint en direct ;
    - le briefing, replié après le premier lancement ;
    - la bande Départ : une puce par tuile, la teinte du terrain, une barre de pollution avec un motif par polluant, le détail en 16 cases au survol ou au focus ;
    - la console : survoler ou focaliser une ligne allume les tuiles qu'elle nomme. Chaque position d'erreur est un lien vers l'éditeur ;
    - les vérifications, ligne attendue par ligne affichée ;
    - le tampon « certifiée », avec le score local et le niveau suivant.
  - Progression (ADR 0017) : type, validation et fusion dans `packages/levels/src/progress.ts`, repris par la CLI (`state.ts`). Le jeu l'enregistre dans `localStorage` (`zeroemit:progress:v1`) et suit les autres onglets.
  - Les vérifications sont évaluées dans le Worker (`packages/game/src/lib/checks.ts`). Un test joue les six niveaux : la solution passe, le code de départ échoue.
  - CI : `svelte-check` et la construction du jeu. Nouveau workflow `pages.yml` qui publie `packages/game/dist` sur GitHub Pages depuis `main`.
- **Pièges** :
  - `svelte-check` ne prend pas TypeScript 7 : `packages/game` a son propre `typescript@^6` ;
  - `tsconfig.test.json` exclut `packages/game`, qui a son propre tsconfig (`import.meta.glob`, `?worker`) ;
  - un état Svelte (proxy) ne passe pas `postMessage` : il faut `$state.snapshot` ;
  - un `$effect` qui lit la progression se relance à chaque sauvegarde : il faut `untrack` ;
  - `@codemirror/view` 6.44.3, publié le jour même, était bloqué par le délai minimal de pnpm. On reste en 6.44.2, sans exemption.
- **À faire** :
  - activer GitHub Pages (source « GitHub Actions ») dans les réglages du dépôt ;
  - alléger le paquet principal (685 Ko, dont YAML et typebox) en analysant les niveaux à la construction ;
  - une phrase pédagogique après les messages d'erreur du simulateur (prévue par `CLAUDE.md`, pas encore faite) ;
  - la carte à partir de la trace (étape 4), avec les signes du flux pas encore dessinés.
- **Revue de finition impeccable** : verdict « à livrer après corrections », et les huit corrections sont faites :
  - le texte affiché en chasse fixe dans les vérifications ;
  - une phrase d'explication après une erreur d'exécution, et une marque dans la marge de l'éditeur ;
  - plus de surtitre ;
  - le choix de langue au pied de la liste des niveaux ;
  - le retour à la ligne dans l'éditeur ;
  - des blocs blancs sur le fond gris ;
  - sous 1100 px, un message qui renvoie vers un ordinateur.
- **Décidé** : la « suite de l'histoire » après le tampon est le briefing du niveau suivant (`12-ecran-de-jeu.md`). Pas de champ d'épilogue tant qu'aucun niveau n'en a besoin.
- **`DESIGN.md`** : écrit à partir de l'écran construit.

### 2026-12-09 — Jalon 2, étape 2 : l'acte 1 dans le simulateur

- **Fait** :
  - 2a (#31) : le simulateur apprend ce que demandent les six niveaux, et rien de plus :
    - les fonctions de premier niveau ;
    - `in` ;
    - `List.sum`, `List.groupBy` ;
    - `Map.each { k, v -> }`.

    Cas de conformité `groovy-act1`.
  - 2b : nouvelle vérification `stdout` (toute la sortie standard) pour les niveaux sans channel. Elle est prise en charge par le schéma, la CLI et la conformité.
  - Niveaux 1.1 à 1.6 dans `levels/act-01-read-the-map/`. Ils sont jouables par les tests seulement, l'interface n'existant pas encore.
- **Vérifié avec le vrai Nextflow 26.10.7** :
  - `in` sur une map teste la **vérité de la valeur** (`'k' in [k: 0]` vaut `false`) ;
  - `[].sum()` vaut `null` ;
  - une fonction rend sa dernière expression ;
  - `groupBy` garde l'ordre de première apparition ;
  - en syntaxe stricte, le lint s'arrête à la première erreur de syntaxe (`switch`) ; `for` donne « `for` loops are no longer supported », `x++` « Unexpected input », et `it` un avertissement.

  Pour les six niveaux, le simulateur donne les mêmes sorties, avertissements et erreurs que le vrai Nextflow, codes de départ compris.
- **Piège** : la priorité de `?:`, plus faible que celle de `>`. `a ?: 0 > seuil` se lit `a ?: (0 > seuil)`. Il en est question dans un indice du niveau 1.5.
- **Piège YAML** : une valeur non citée qui contient « : » casse le fichier. Les indices concernés sont entre guillemets.

### 2026-12-09 — Agents de dépollution (ADR 0019 accepté)

- **Contexte** : l'utilisateur doutait de la métaphore (on ne fabrique rien, on ne combine rien). L'esquisse `docs/esquisses/valorisation.md` teste une réponse sans changer de monde : des agents inspirés de techniques réelles, qu'on prépare puis qu'on applique, qui capturent ou éliminent.
- **Vérifié avec Nextflow 26.10.7** (pipelines de `docs/esquisses/valorisation/`, qui passent `nextflow lint`) :
  - avec `collect()`, une seule tâche de préparation sert toutes les tâches suivantes ;
  - un process qui reçoit un channel de file d'un seul élément ne tourne qu'une fois, et `first()` corrige ;
  - 3 boudins pour 4 tuiles donnent 3 tâches seulement, sans erreur ;
  - sans `collect`, les tâches appariées reçoivent l'agent d'une autre tuile, au hasard ;
  - les tâches d'un workflow nommé sont préfixées (`CULTIVATE:CULTURE`).
- **Décidé avec l'utilisateur** :
  - machines et agents coexistent ;
  - catalogue de modules pour le jalon des actes 4 et 5 ;
  - meta maps en fil continu dès l'acte 3 ;
  - un niveau sur les pipelines distants (6.6) ;
  - rien sur nf-core pour l'instant.
- **Comparaison avec le catalogue des formations officielles** : bien couverts (Hello Nextflow, configuration et exécution, découpage et regroupement, workflows de workflows, nf-test, débogage). Manques comblés : meta maps, pipelines distants. Hors périmètre : nf-core, Seqera Platform, plugins, formations scientifiques.
- **Mis à jour** : curriculum des actes 3 à 6, glossaire (agents, catalogue de l'atelier).
- **À faire** : un ADR sur le contrat de station à deux entrées, au moment de l'implémentation ; le dépôt public du pipeline de la vallée voisine.

### 2026-12-09 — Jalon 2, étape 1c : trace, progression, bidons

- **Fait** : trois ADR, acceptés.
  - **0016, trace d'exécution** : plan du réseau, filiation des valeurs, événements ordonnés (`emit`, `deliver`, `discard`, `view`, `close`, tâches) ; pas d'horloge avant les process. À l'acte 1, l'écran montre seulement la bande Départ et la console.
  - **0017, progression locale** : `localStorage`, export et import JSON, même format que le `state.json` de la CLI. La pénalité des indices ne porte que sur le score local.
  - **0018, bidons** : un bidon est une sortie de workflow (`publish:`, `output { }` avec `index`). Nouvelle vérification réservée `drum` (`output`, `tiles`, `only`, `without`, `max`).
  - La maquette `docs/maquettes/ecran-flux.html` est passée aux sorties de workflow.
- **Vérifié avec le vrai Nextflow** (26.10.7) : `publish:` et `output { }` fonctionnent sans option expérimentale. Chaque sortie qui déclare un `index` écrit `results/<chemin>.json`, avec un élément par valeur publiée : un tuple devient une liste, une map un objet, un chemin une chaîne absolue. L'ordre est celui d'arrivée.
- **À faire, conséquences** :
  - le simulateur devra produire la trace (0016) et apprendre `publish:` et `output { }` (0018), avec leurs cas de conformité ;
  - la vérification `drum` arrivera dans le schéma avec le premier niveau qui l'emploie ;
  - le type de progression ira dans `packages/levels`, et la CLI le reprendra.
- **Piège** : sur le Mac, Java n'est pas dans le PATH ; il faut lancer Nextflow avec `JAVA_HOME=/opt/homebrew/opt/openjdk@21`.

### 2026-12-09 — Jalon 2, étape 1b : le brief de l'écran de jeu

- **Fait** :
  - `/impeccable shape` de l'écran de niveau, après plusieurs rondes d'esquisses : carte isométrique, cases de pollution, tuyaux au-dessus de la carte, puis plateaux et flux ;
  - le brief, dans `docs/12-ecran-de-jeu.md`. L'écran a trois bandes : Départ, Flux (façon plan de métro, avec un signe géométrique par concept), Bidons. Un bidon est une sortie nommée avec une règle d'acceptation, ce qui rend la vérification visible. La grande carte devient l'écran de campagne. Les jetons sont des copies des relevés, et à partir de l'acte 4 la tuile traitée se met à jour au départ ;
  - ADR 0015 (accepté), qui modifie la direction artistique de `02-univers.md` ;
  - `02-univers.md` : documents de mission (feuille de mission, cadastre), ce qui donne un sens à `splitCsv` ;
  - la maquette animée, dans `docs/maquettes/ecran-flux.html` (écrite à la main, sans le simulateur).
- **Ouvert** :
  - ADR sur la trace d'exécution (1c) : le flux ne pourra montrer que ce qu'elle contient ;
  - les règles des bidons dans le format de niveau (nouvelle vérification, ADR 0009 complété ou nouvel ADR) ;
  - pénalité des indices sur le score local ;
  - l'écran de campagne ;
  - la vue agrégée des actes 8 et 9 ;
  - les signes non dessinés et les motifs des polluants, qui iront dans `DESIGN.md`.
- **Piège** : l'exemple de relevé de `02-univers.md` contient le terrain. Le niveau 3.4 devra utiliser des relevés sans terrain pour que le cadastre ait une raison d'exister.

### 2026-12-09 — Jalon 1, étape 7d : le certificat périmé, acte 7 complet

- **Fait** :
  - niveau 7.5 `outdated-certificate` (zone J, `fix`). Le filtre à charbon (`POLISH`) a été ajouté après le séparateur, et le snapshot fourni date d'avant. Son diff montre deux sortes de changements :
    - voulus : `treated` vient maintenant du filtre (`.polished.json`), et la sortie `spent_filters` est nouvelle ;
    - pas voulus : `FINISH` a été rebranché sur `SEPARATE.out.treated` au lieu de `SEPARATE.out.sludge`, ce qui change `residues`.
  - Le joueur répare le branchement, puis lance `nf-test test --update-snapshot`. Le test (dans `tests`, lu par le joueur) ajoute après le snapshot une assertion écrite à la main : les résidus finaux ne contiennent que des boues. Une mise à jour à l'aveugle réécrit donc le snapshot, mais le test échoue quand même. Le `.snap` est dans `starter` (l'ancien) et `solution` (le nouveau), si bien que `reset` remet l'ancien ;
  - `watch` retire les codes de couleur ANSI de la sortie de nf-test et de Nextflow (`stripAnsi`, avec un test). nf-test n'a pas d'option pour s'en passer.
- **Vérifié avec le vrai nf-test** (0.9.5) :
  - le diff d'un snapshot s'affiche côte à côte : `|` pour une ligne changée, `>` pour une ligne ajoutée ;
  - `--update-snapshot` réécrit le snapshot même si une assertion suivante échoue, et l'assertion fait quand même échouer le test ;
  - `station filter` exige `--residue`, puisque le filtre laisse des filtres usés ;
  - une fois le branchement corrigé, les empreintes de `residues` redeviennent celles de l'ancien certificat.
- **Joué de bout en bout avec la CLI** (code de départ, mise à jour à l'aveugle, correction, mise à jour) : les messages attendus s'affichent, sans codes ANSI.

### 2026-12-09 — Jalon 1, étape 7c : stations en panne et certificats

- **Fait** :
  - commande `station` : avec `ZEROEMIT_FAULTY_STATION=<id>`, la station ne retire rien et ne dit rien. Elle recopie le relevé, son résidu reste à 0 et elle sort avec le code 0. Le cœur `treat` est inchangé ;
  - glossaire des stations (`STATIONS`) dans `packages/levels`. Un test le compare à la table des stations ;
  - vérification `catches_fault`, réservée aux niveaux locaux à `station: bin` (règle sémantique). Le schéma est régénéré ;
  - `watch` : après nf-test, une étape « panne » par `catches_fault`, avec des messages qui expliquent un test qui ne certifie rien ;
  - `check-local-levels.ts` : la solution doit détecter chaque panne. Le code de départ doit échouer, ou laisser passer une panne ;
  - niveaux 7.3 `station-certificate` (zone H : test de process, assertions sur `path(…).json`) et 7.4 `zone-certificate` (zone I : workflow nommé `CLEAN_ZONE` avec `emit:`, test de workflow, `snapshot(workflow.out).match()`, pannes du séparateur et du digesteur).
- **Vérifié avec le vrai nf-test** :
  - un test qui ne vérifie que le succès passe malgré la panne, alors qu'un test qui vérifie les valeurs la détecte ;
  - nf-test trie les sorties dans le snapshot ;
  - le premier passage crée le snapshot, même avec `CI=true`, et la panne le contredit ensuite ;
  - `projectDir` et `path(…).json` marchent dans les blocs `when` et `then`.
- **Piège** :
  - un prototype dont le `bin/station` est copié d'un ancien prototype ne connaît pas la panne. Toujours repartir de `packages/stations/dist` ;
  - le `sed` de macOS ne comprend pas `\|`.
- **Remarque** : un fichier `.snap` écrit pendant un cycle de `watch` en relance un seul autre, sans boucle, car nf-test ne réécrit pas un snapshot inchangé.

### 2026-12-09 — Jalon 1, étape 7b : l'image des stations, niveaux 7.1 et 7.2

- **Fait** :
  - `packages/stations` : `STATIONS_IMAGE_VERSION` (1) et `STATIONS_IMAGE` (`localhost/zeroemit-stations:1`) ;
  - `packages/cli/src/image.ts` :
    - le Dockerfile part de `node:24-slim`, épinglé par l'empreinte de l'index multi-architecture relevée le 2026-12-09, et ajoute `procps` ;
    - `writeImageContext` prépare le contexte de construction, et `ensureImage` construit l'image si elle manque ;
  - format : le champ `environment.station` vaut `bin` ou `container`. Il est réservé aux niveaux locaux, et le schéma est régénéré. Avec `container`, l'exercice n'a pas de `bin/station` ;
  - `zeroemit watch` construit l'image avant le premier cycle d'un exercice `container`. Sans Docker, ou si la construction échoue, il s'arrête avec un message. `doctor` affiche une ligne `image` quand Docker est présent ;
  - un test vérifie que tout niveau cite l'image à sa version courante ;
  - `check-local-levels.ts` construit l'image. Sans Docker, il saute ces niveaux en local et échoue en CI (`CI=true`) ;
  - niveaux 7.1 `sealed-kit` (zone F : directive `container` et `docker.enabled`) et 7.2 `missing-in-the-kit` (zone G, `fix` : seul `SEPARATE` reçoit l'image, `FINISH` échoue avec le code 127, et le conteneur passe à tout le bloc `process`). Les valeurs du 7.2 ont été calculées avec la vraie commande `station` ;
  - doc 05 corrigée : le devcontainer n'installe pas de `station` globale, contrairement à ce qu'elle disait.
- **Écart avec l'ADR 0013** :
  - le 7.1 active Docker par `docker.enabled = true`, sans profil `docker`. `zeroemit watch` et les `checks` lancent le pipeline sans `-profile`, si bien qu'un niveau dont la solution ne marche qu'avec un profil échouerait à ses vérifications. Le profil a déjà été vu au 6.4 ;
  - l'image est construite par `watch`, mais pas par `init` ni `reset` : ils ne lancent rien, et `watch` est le premier moment où l'image sert.
- **Vérifié en local** : lint sans erreur ni avertissement pour les codes de départ et les solutions du 7.1 et du 7.2.
- **Non vérifié en local** (pas de Docker sur la machine de développement) : le passage réel dans Docker. C'est le job `real-nextflow` de la CI qui le vérifie.
- **`docker.runOptions = '-u $(id -u):$(id -g)'`** : les fichiers écrits par les tâches appartiennent au joueur, pas à root (sous Linux et dans Codespaces).

### 2026-12-09 — Jalon 1, étape 7a : ADR de l'acte 7

- **Proposé** :
  - ADR 0013 : l'image `localhost/zeroemit-stations:<n>` est construite en local par la CLI (pas de registre), et le champ `environment.station` vaut `bin` ou `container` ;
  - ADR 0014 : `ZEROEMIT_FAULTY_STATION` met une station en panne silencieuse, et la vérification `catches_fault` exige que les tests du joueur la détectent.
- **Curriculum** : les niveaux 7.1 et 7.2 sont réécrits (le conteneur, puis le code 127 lu dans `.command.err`). L'idée « deux régions, deux couleurs » est abandonnée.
- **Vérifié** : une variable d'environnement passe de `nf-test test` aux tâches locales.
- **Piège** : Docker n'est pas installé sur la machine de développement. Les niveaux à conteneurs ne seront vérifiés qu'en CI, tant que Docker (ou Colima) n'y est pas installé.

### 2026-12-09 — Jalon 1, étape 6c : niveaux 6.4 et 6.5, acte 6 complet

- **Fait** :
  - 6.4 `a-profile-for-solvents` (zone D, solvants). `main.nf` lit sa station dans `task.ext.station`, et `nextflow.config` la fixe par `withLabel: station`. Le joueur ajoute un profil `solvents` qui passe `TREAT` au filtre par `withName`. La vérification `view` contrôle que le lancement sans profil garde le séparateur, et le test nf-test lance avec `options "-profile solvents"` ;
  - 6.5 `strict-inheritance` (`kind: fix`, zone E). Un pipeline hérité ne passe pas `nextflow lint`, pour trois causes et sept messages : `import`, une instruction au niveau du script, une boucle `for`. La solution utilise un bloc `params { threshold: Integer = 5 }`, le nom complet `groovy.json.JsonSlurper` et `sum()` ;
  - règle 2 de la validation (doc 07, et `check-local-levels.ts`) : le code de départ d'un niveau `fix` peut avoir des erreurs de lint, puisque c'est la panne à réparer ;
  - le README d'un exercice cite tous les fichiers du code de départ (ici `main.nf` et `nextflow.config`), avec la ponctuation de la langue. Un test couvre ce comportement ;
  - `levels:check-local` passe pour les cinq niveaux de l'acte 6.
- **Vérifié avec le vrai Nextflow** :
  - dans un profil, `withName` l'emporte sur un `withLabel` placé hors profil ;
  - nf-test charge le `nextflow.config` du projet ;
  - `options "-profile …"` marche dans un `nextflow_pipeline` ;
  - un profil inconnu fait échouer le lancement (« Unknown configuration profile ») ;
  - `params.threshold = 5` et le bloc `params` passent tous les deux le lint sans avertissement.
- **À corriger plus tard** : dans `watch`, la sortie de nf-test garde ses codes de couleur ANSI (`[1m`…). Corrigé en 7d.
- **Astuce de format** : une ancre YAML (`main.nf: &main |` … `main.nf: *main`) évite de recopier un fichier identique entre `starter` et `solution`.

### 2026-12-09 — Jalon 1, étape 6b : niveaux 6.2 et 6.3

- **Fait** :
  - 6.2 `name-the-tasks` : la console ne dit que « SEPARATE (1) » ; le joueur cherche la tuile dans `work/` ou avec `nextflow log last -f name,workdir`, puis ajoute `tag`. Le test nf-test vérifie les noms de tâches (`SEPARATE (C01)`…) ;
  - 6.3 `swap-the-end` : le joueur remplace l'incinérateur de fin de chaîne par le digesteur. Le test nf-test vérifie les trois relevés finaux (boues 7, 2, 1) ;
  - `levels:check-local` : vert pour les trois niveaux de l'acte 6. Chaque solution passe lint, `checks` et nf-test, et chaque code de départ échoue au test.
- **Vérifié à la main** dans un exercice créé par `zeroemit init` : après passage au digesteur, `nextflow run main.nf -resume` reprend les trois `SEPARATE` du cache et ne relance que `FINISH`.
- **Limite** : un niveau ne peut pas vérifier que le joueur a bien utilisé `-resume`, car `watch` lance un pipeline sans cache. L'objectif vérifié reste donc le changement de station ; `-resume` figure dans le récit et dans le premier indice.
- **Piège** : dans un YAML de niveau, un texte qui contient « : » (ponctuation française) doit être entre guillemets.

### 2026-12-09 — Jalon 1, étape 6a : la CI avec le vrai Nextflow

- **Fait** :
  - `.devcontainer/install-nextflow.sh` installe Nextflow et nf-test aux versions épinglées ; le devcontainer et la CI s'en servent tous les deux (une seule source pour `NF_TEST_VERSION`) ;
  - nouveau job `real-nextflow` : Java 21 Temurin, puis `pnpm build`, `check-local-levels.ts`, et un nouvel enregistrement de `runs.json` qui ne doit rien changer (`git diff --exit-code`).
- **Piège évité** : `runs.json` gardait l'ordre d'affichage. Pour un cas non ordonné, un nouvel enregistrement aurait donné un faux écart. L'enregistreur trie maintenant les lignes des cas `// conformance: unordered` et des niveaux dont la vérification `view` est `unordered` (7 lignes réordonnées, contenu identique).
- **Préparé pour 6b** (prototypes vérifiés avec Nextflow et nf-test) :
  - 6.2 : la directive `tag`, vérifiée par les noms de tâches de la trace nf-test ;
  - 6.3 : le digesteur à la place de l'incinérateur en fin de chaîne. Valeurs calculées à la main (boues 7, 2, 1) ; `-resume` ne relance que `FINISH`.
  - `final` est un mot-clé Groovy, refusé comme nom de sortie (`emit: final`).

### 2026-12-09 — Jalon 1, étape 5 : `zeroemit watch`

- **Fait** :
  - `cycle.ts` : le cycle (lint, puis run, puis `checks`, puis nf-test, arrêt à la première étape en échec), avec des outils injectés et des messages en français et en anglais ;
  - `runners.ts` : les vrais outils, en asynchrone, avec `NXF_AGENT_MODE=false` ;
  - `watch.ts` : surveillance récursive du dossier avec un délai anti-rebond de 300 ms, en ignorant ce que les outils écrivent ; l'exercice réussi est marqué terminé, et la commande indique le suivant ;
  - `--once` pour un seul cycle ;
  - messages des `checks` bilingues.
- **Essayé avec le vrai Nextflow et nf-test** sur le niveau 6.1 :
  - `watch` en arrière-plan : le premier cycle dit « objectif non atteint » ;
  - en enregistrant la solution, un seul nouveau cycle part : il réussit, `done: true` est écrit et la commande s'arrête ;
  - une erreur de syntaxe donne `main.nf:18:5: Unexpected input` ;
  - une station mal nommée donne le message complet de Nextflow, avec le « Command error » de `station`.
- **Choix** : `nextflow -q`, pour que les `checks` ne voient que la sortie du pipeline. Le journal de Nextflow (« lire la vraie console ») n'apparaît donc pas dans `watch` : le niveau 6.2 fera lancer `nextflow run` à la main.
- **Reste** : étape 6 (acte 6 complet, CI des niveaux locaux).

### 2026-12-09 — Jalon 1, étape 4 : premier exercice local, `init`, `hint`, `reset`

- **Format** : `tests` est spécifié (fichiers nf-test, chemin → contenu). Il est obligatoire pour un niveau local et interdit pour un niveau navigateur, avec les mêmes règles de chemin que `files` et sans recouvrement. `levelFiles` l'écrit. `environment` reste réservé (acte 7).
- **Niveau 6.1** `levels/act-06-in-the-field/01-first-real-run.yaml` :
  - trois tuiles de la zone C ;
  - un process `SEPARATE` donné, que le joueur branche et dont il affiche les sorties ;
  - un test nf-test de pipeline (succès, 3 tâches réussies) et une vérification `view`.
- **CLI** :
  - `init` crée un dossier par exercice, avec le code de départ, `bin/station` et un README ;
  - `hint` montre les indices un par un ;
  - `reset` remet le code de départ ;
  - `list` affiche la progression ;
  - l'état est dans `.zeroemit/state.json` ;
  - `checks.ts` évalue les `checks` sur une vraie exécution (pour `watch`).
- **`conformance/check-local-levels.ts`** (`pnpm levels:check-local`) applique la règle 6 avec les vrais outils :
  - la solution passe le lint sans avertissement, les `checks` et nf-test ;
  - le code de départ passe le lint sans erreur et fait échouer nf-test.

  Vérifié sur le Mac avec Nextflow 26.10.7 et nf-test 0.9.5. Le script échoue bien quand on fausse une ligne attendue.
- **Appris** :
  - nf-test lance le pipeline depuis `.nf-test/tests/<hash>/` : un motif relatif au dossier de lancement n'y trouve rien. Le test « réussissait » alors sans aucune tâche. D'où `projectDir` dans les niveaux locaux, et l'assertion sur le nombre de tâches.
  - nf-test exige `tests/nextflow.config` (celui que crée `nf-test init`).
  - `nextflow lint -o json` donne un résumé exploitable.
- **Pièges** : nf-test n'est pas sur le Mac ; il a été téléchargé (release officielle 0.9.5) dans un dossier temporaire, hors dépôt.
- **Reste** : `watch` (étape 5). Ensuite, le job de CI des niveaux locaux (étape 6), qui reprendra ce script.

### 2026-12-09 — Jalon 1, étape 3 : `list` et `--pack`

- **ADR 0012 (proposé)** : un pack est un dossier avec un `pack.yaml` (`format`, `id`, `title`, `description`) et des niveaux YAML rangés librement dessous. Identifiants et couples (acte, ordre) uniques par pack. `levels/` devient le pack `zeroemit`.
- **`@zeroemit/levels`** :
  - `parseYaml` est extrait de `parseLevel`, pour valider le manifeste avec les mêmes messages situés ;
  - `parsePack` et `packIssues` (sans Node) ;
  - `loadPack` (Node), qui rend le manifeste, les niveaux triés et les problèmes par fichier.
  Le test `levels/` vérifie aussi le pack entier, et `record-runs.ts` passe par `loadPack` (sortie inchangée).
- **CLI** : `zeroemit [--pack <dossier>]... list` liste les niveaux `local` de chaque pack, par acte, en français ou en anglais ; un pack invalide donne `fichier:ligne:colonne: message` et le code 1. Le jeu n'a pas encore d'exercice local : `list` le dit.
- **Reste ouvert** (étape 4) : comment le paquet npm embarque `levels/` (aujourd'hui la CLI lit le dossier du dépôt), et où vit la progression.

### 2026-12-09 — Jalon 1, étape 2 : les stations

- **Fait** : `packages/stations` (`@zeroemit/stations`, aucune dépendance).
  - `table.ts` : les valeurs de l'ADR 0011.
  - `treat.ts` : la formule entière, la lecture stricte des relevés et `readingJson`, qui écrit les mêmes octets que `tileJson`.
  - `command.ts` : la commande `station`, entrées et sorties injectées, codes de sortie 0, 2 et 3.
  - `main.ts` : l'enveloppe Node.
  - 33 tests, dont des valeurs calculées à la main depuis le tableau de l'ADR, des propriétés (aucune concentration n'augmente ni ne devient négative) et le cœur sans import Node.
- **Glossaire** : résidus (`sludge`, `spent_filters`, `stored_metals`, `emissions`) et tableau des valeurs dans `02-univers.md`.
- **Format de niveau** : concentrations entières (`Type.Integer`), conséquence de l'ADR 0011. Compatible avec le seul niveau existant ; schéma régénéré.
- **Vérifié avec le vrai Nextflow 26.10.7** (projet jetable) : un process `SEPARATE` appelle `station separator`, trouvée dans `bin/`. Les relevés publiés sont ceux calculés à la main. Sans `--residue`, la tâche échoue avec le message de la commande dans « Command error ».
- **Reste pour l'étape 4** : comment `zeroemit init` place la commande dans le `bin/` d'un exercice (lanceur `bin/station` et fichiers JS compilés, ou un seul fichier assemblé).

### 2026-12-08 — Jalon 1, étape 3 (début) : CLI et `doctor`

- **Fait** : `packages/cli` (`@zeroemit/cli`, commande `zeroemit`) avec `help` et `doctor`. Les contrôles sont des fonctions pures sur la sortie des commandes de version (`doctor.ts`), donc testés sans les outils. Messages en français et en anglais (`ZEROEMIT_LANG`, sinon `LANG`). Les autres commandes répondent « pas encore disponible ».
- Les versions attendues sont dans `versions.ts`, car la CLI tourne avec `npx`, hors du dépôt ; un test les compare à `.nextflow-version`, `.nvmrc` et `post-create.sh`.
- Essayé sur le Mac : Java 21 et Nextflow 26.10.7 vus ; nf-test et Docker absents, signalés.

### 2026-12-08 — Jalon 1 : découpage et contrat des stations

- PR #1 à #8 fusionnées dans `main` (commits de fusion, dans l'ordre de la pile) : jalon 0 terminé.
- Jalon 1 découpé en 8 étapes (ci-dessus). La première décision bloquante est le contrat des stations : les niveaux locaux appellent une vraie commande `station`, et le simulateur devra donner les mêmes relevés à l'octet près. ADR 0011 proposé : une seule implémentation TypeScript, une formule entière et déterministe, des résidus qui sont des relevés, des valeurs de départ réglables sans ADR.
- **Questions ouvertes** : image de conteneur de l'acte 7 (registre, nom, contenu) ; forme des champs `tests` et `environment`.

### 2026-12-08 — Jalon 0, étape 6c : interpréteur et conformité

- **Fait** : `run(script, { files, seed })` dans `packages/sim` (`src/run.ts`, `src/runtime/`) : valeurs Groovy, fichiers virtuels, réseau de channels avec ordonnanceur à graine, `channel.of`, `channel.fromPath`, `map`, `filter`, `view`, `splitCsv` (`header`, `sep`), `join`, closures, chaînes interpolées, méthodes usuelles de chaînes, listes et maps. Tout le reste est refusé par `UnsupportedFeature`, avec sa position.
- **Conformité** : `conformance/cases/` (20 cas) et `conformance/record-runs.ts`, qui lance le vrai Nextflow 26.10.7 sur chaque cas et sur la solution de chaque niveau en mode navigateur et écrit `conformance/runs.json` (`pnpm conformance:record`, ou un seul cas en argument). `src/conformance.test.ts` rejoue tout dans le simulateur sur 20 graines et vérifie les `checks` du niveau : **`04-join-terrain` passe**. 128 tests au total.
- **Appris** (vérifié contre Nextflow, chaque fois avec un cas) : `map` n'émet pas un résultat `null` et continue ; `join` sur des éléments qui ne sont pas des listes émet la clé seule ; `split` de Java supprime les chaînes vides finales mais garde la première ; `12 / 4` affiche `3` ; une map absente rend `null` pour `m.cle` ; `channel.fromPath` sur un chemin sans glob émet le chemin même si le fichier manque. L'ordre de sortie de deux channels indépendants (`from-path-view`) n'est pas garanti : cas marqué `unordered`.
- **Pièges** : l'AST des chaînes interpolées n'a pas de chaîne vide finale quand le texte se termine par une valeur (commentaire de `nodes.ts` corrigé). `record-runs.ts` lit `packages/levels/dist` : lancer `pnpm build` d'abord (le script `conformance:record` le fait). Sur le Mac : `JAVA_HOME=/opt/homebrew/opt/openjdk@21 PATH=/opt/homebrew/opt/openjdk@21/bin:$PATH NEXTFLOW=$HOME/.local/bin/nextflow`.
- **Limites** : messages d'erreur d'exécution proches de ceux de Groovy, mais pas encore comparés à ceux de Nextflow (la conformité ne compare que les sorties des cas qui réussissent) ; `run` est synchrone.

### 2026-12-08 — Jalon 0, étape 6b : contrôles après l'analyse

- **Fait** : `src/ast/` (AST calqué sur celui de Nextflow, constructeur porté de `ScriptAstBuilder`), `src/check/scope.ts` (porté de `VariableScopeVisitor`, `VariableScopeChecker`, de la passe des variables non résolues et de `CallArityVisitor`), `src/check/dsl.generated.ts` (noms prédéfinis extraits des interfaces Java de Nextflow par `scripts/extract-dsl.ts`), `lintScript` (diagnostics dans la forme et l'ordre de `nextflow lint`). La ré-analyse des déclarations invalides passe dans le constructeur, comme dans Nextflow.
- **Corpus** : 14 nouveaux fichiers (un par famille de contrôles portés, plus `valid/09-names-ok.nf` rempli de pièges à fausses alertes), enregistrés avec le vrai Nextflow 26.10.7 : 46 fichiers, 74 diagnostics, tous reproduits. `PENDING` est vide. Un test vérifie que `lintScript` ne plante sur aucune troncature des fichiers du corpus.
- **Limites connues** (documentées dans `04-simulateur.md`, aucune ne produit de fausse alerte) : noms inconnus en majuscule non signalés (Nextflow les cherche dans les classes du JDK), modules inclus non lus, scripts typés hors sous-ensemble.
- **Appris** : Nextflow ne vérifie le nombre d'arguments des appels de process et de workflow que s'il n'y a aucune autre erreur ; un process a autant de paramètres que d'instructions dans `input:` (y compris `each` et `env`). Un nom passé à un qualificatif inconnu (`value(tile)`) n'est pas déclaré, d'où une seconde erreur « `tile` is not defined ».
- **Pièges** : sur le Mac, `java` n'est pas sur le PATH : lancer `record.sh` avec `JAVA_HOME=/opt/homebrew/opt/openjdk@21 PATH=/opt/homebrew/opt/openjdk@21/bin:$PATH NEXTFLOW=$HOME/.local/bin/nextflow`.

### 2026-12-08 — Jalon 0, étape 6a : l'analyseur dans `packages/sim`

- **Fait** : ADR 0010 accepté. Grammaire de Nextflow v26.10.7 copiée sans modification dans `packages/sim/grammar/` ; `scripts/generate-parser.ts` (TypeScript exécuté directement par Node 24) réécrit les actions Java, lance `antlr-ng` et écrit `src/parser/generated/` (versionné, marqué généré dans `.gitattributes`, vérifié à jour par la CI). `parseScript` porte `DescriptiveErrorStrategy`, l'analyse SLL puis LL et la ré-analyse des déclarations invalides. `NOTICE` à la racine. Poids du paquet : ≈ 91 Ko gzip.
- **Résultat** : le corpus `conformance/parser/` devient un test ; 23 fichiers sur 32 identiques à `nextflow lint` ; les 9 autres (contrôles postérieurs à l'analyse) sont dans `PENDING_CHECKS`, avec un test `it.fails` qui oblige à les retirer de la liste dès qu'ils passent.
- **Appris** : après une ré-analyse en échec (`process` au corps invalide), Nextflow continue et signale aussi les erreurs suivantes (i13 : `TREAT` non défini) : l'arbre est donc conservé. `antlr4ng` 3 n'a plus le champ `exception` des contextes (inutile ici).
- **Pièges** : une apostrophe dans le code TypeScript injecté dans l'en-tête de la grammaire casse le découpage des actions (elle est lue comme un littéral Java) ; `antlr-ng` importe déjà `Token`, ne pas le réimporter.

### 2026-12-08 — Jalon 0, étape 5 : choix de l'analyseur syntaxique

- Corpus `conformance/parser/` : 9 fichiers valides (sous-ensemble du simulateur, dont process, sous-workflow, `output`), 22 invalides ; diagnostics attendus enregistrés avec le vrai `nextflow lint` 26.10.7 (`record.sh` → `expected.json`).
- Évalué : **A** tree-sitter-nextflow v0.4.1 en WASM ; **B** grammaire ANTLR officielle → TypeScript (`antlr-ng` + `antlr4ng`) avec portage du code Java et de `DescriptiveErrorStrategy`. Résultats (détail dans l'ADR 0010) : erreurs de syntaxe à la colonne exacte 4/10 pour A, **10/10 avec le même message pour B** ; ≈ 160 Ko gzip pour A, ≈ 91 Ko pour B ; première analyse jusqu'à 300 ms pour B.
- **B retenu** (ADR 0010, proposé).
- **Appris** : la grammaire stricte accepte `for`, `while`, `import`, `class` et les instructions au premier niveau ; c'est l'étape suivante de Nextflow (`ScriptAstBuilder`) qui les refuse, avec ses propres messages. Le simulateur devra porter ces contrôles.
- **Pièges** : `antlr-ng` compte les accolades dans les actions, y compris dans une expression régulière (`/[a-zA-Z_{]/` casse la grammaire) ; sans arrêt à la première erreur, le lexer prend de l'avance et finit par planter sur un `popMode` à pile vide ; le vrai Nextflow lui-même ne signale rien sur `}` seul (lint) et accepte `workflow }`.
- Prototypes (scripts de portage et d'évaluation) dans un dossier temporaire, hors dépôt : à réécrire proprement à l'étape 6. Le CLI tree-sitter a laissé wasi-sdk (≈ 100 Mo) dans `~/.cache/tree-sitter/` sur le poste.

### 2026-12-08 — Jalon 0, étape 4 : `packages/levels` et schéma figé

- Format de niveau **version 1** (ADR 0009, accepté) : champs spécifiés figés ; `variants`, `leaderboard`, `stations`, `executor`, `scores`, `tests`, `environment`, `map.generator` et les vérifications `published`, `map`, `score`, `tasks`, `budget` sont **réservés** (refusés avec un message clair) ; tout champ inconnu est refusé ; clés YAML en double refusées.
- `@zeroemit/levels` : schéma TypeBox (`schema.ts`) → types et `schemas/level.schema.json` généré (`pnpm schema:write`) ; `parseLevel` (YAML → niveau, erreurs avec ligne, colonne et chemin JSON) ; `levelFiles` (fichiers du dossier de lancement) ; `@zeroemit/levels/node` pour lire et écrire sur disque. Cœur sans Node ni DOM (vérifié par un test).
- Règles hors schéma : tuiles uniques, zone = première lettre de la tuile, chemins relatifs sûrs, pas de recouvrement avec les fichiers générés.
- Tuiles écrites en JSON indenté (2 espaces, ordre de clés fixe). Vérifié de bout en bout : fichiers écrits par le paquet + vrai Nextflow 26.10.7 → les trois lignes attendues.
- Tests : 37, dont validation de tous les YAML de `levels/`, schéma à jour et accepté par ajv (2020-12).
- Devcontainer : l'extension YAML valide `levels/**/*.yaml` avec le schéma.
- **Pièges** : TypeBox ne garde que 8 erreurs par défaut (`maxErrors`, réglage global) : relevé le temps de l'appel puis restauré ; les erreurs d'union sont réduites à la branche qui correspond (par exemple la vérification `view`), sinon un seul message.

### 2026-12-08 — Jalon 0, étape 3 : l'exemple face au vrai Nextflow

- Vérifié en local (macOS, Java 21 Temurin d'Homebrew, Nextflow 26.10.7 `-dist`), après écriture des tuiles dans `map/tiles/<tile>.json` et de `map/terrain.csv` à partir du YAML (script jetable, hors dépôt ; `packages/levels` le remplacera à l'étape 4).
- `nextflow lint` : aucune erreur sur `starter` et `solution` ; 2 avertissements « Variable was declared but not used » sur `starter` (normal, le code est à compléter). Règle écrite dans `07-format-niveau.md` et `CLAUDE.md` : aucune erreur ; aucun avertissement sauf ceux du code inachevé dans un code de départ.
- `nextflow run` de la solution : les trois lignes attendues, une fois les chemins normalisés. Le code de départ tourne et n'affiche rien (il échoue donc bien la vérification `view`).
- **Pièges**, consignés dans `07-format-niveau.md` :
  - le vrai Nextflow affiche des chemins absolus **réels** (`/private/tmp/…` même lancé depuis `/tmp/…`) : la normalisation doit résoudre les liens symboliques ;
  - l'ordre de sortie de `join` change d'un lancement à l'autre : `unordered: true` est nécessaire ;
  - **mode agent** : avec `CLAUDECODE` ou `AGENT` dans l'environnement, Nextflow change de format de sortie, et en 26.10.7 les lignes de `view` y sont collées sans retour à la ligne : ce format vise un agent, pas une comparaison ligne à ligne. Toute exécution dont on lit la sortie fixe `NXF_AGENT_MODE=false`.
  - `-q` est une option globale : `nextflow -q run …`, pas `nextflow run … -q`.

### 2026-12-08 — Jalon 0, étape 2 : devcontainer

- `.nextflow-version` : **26.10.7** (dernière stable au 2026-12-08 ; syntaxe stricte par défaut depuis 26.04).
- `.devcontainer/devcontainer.json` : Ubuntu 24.04, Java 21 Temurin (Nextflow accepte 17 à 26), Node 24, docker-in-docker ; extensions Nextflow, Vitest, YAML.
- `post-create.sh` installe les versions lues dans le dépôt : Nextflow par l'artefact `-dist` de la release (lanceur autonome, aucun téléchargement au premier lancement), nf-test 0.9.5 depuis la release GitHub (pas de `curl | bash`), pnpm par Corepack depuis `packageManager`, puis `pnpm install --frozen-lockfile`.
- `check.sh` vérifie Java, Nextflow (version exacte), nf-test, Node (majeure de `.nvmrc`), pnpm (version exacte), démon Docker (attente jusqu'à 30 s). Lancé après la création et à chaque démarrage.
- **Vérifié localement** : syntaxe et shellcheck des scripts, JSON valide, URLs de téléchargement résolues, contenu de l'archive nf-test, contrôles Node et pnpm sous Node 24. **Non vérifié** : le conteneur lui-même (pas de Docker sur le poste) ; la sortie exacte de `nextflow -v` est supposée de la forme `nextflow version 26.10.7.<build>`.
- **Piège** : le token `gh` du poste n'a pas le scope `workflow`, donc impossible de pousser `.github/workflows/ci.yml` (`gh auth refresh -s workflow` à faire par l'utilisateur).
- **Testé dans Codespaces (1er essai)** : Java 21, Nextflow 26.10.7 (`nextflow version 26.10.7.15252`), nf-test 0.9.5, Node 24.23 OK. **Piège** : la feature Node active Corepack, dont le raccourci `pnpm` demande une confirmation avant de télécharger la version de `packageManager` ; `check.sh` masquait la question et bloquait. Corrigé : pnpm s'installe par `corepack install`, `COREPACK_ENABLE_DOWNLOAD_PROMPT=0` est posé dans le conteneur, et `check.sh` lance chaque outil sans entrée clavier, avec 30 s maximum.
- **Validé dans Codespaces (2e essai, après reconstruction)** : Java 21, Nextflow 26.10.7, nf-test 0.9.5, Node 24.23, pnpm 12.26.0, Docker 29.10 ; `pnpm test` vert.
- Les stations (`conformance/stations/`) prévues dans le devcontainer par `05-mode-local.md` n'existent pas encore : à ajouter au jalon 1.

### 2026-12-08 — Jalon 0, étape 1 : monorepo

- Monorepo pnpm 12 (`packageManager` épinglé), TypeScript 7 strict (`tsconfig.base.json` : `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`), références de projet (`tsc -b`).
- Paquets squelettes `@zeroemit/levels` et `@zeroemit/sim`, avec un test chacun. `game` et `cli` viendront à leur jalon.
- `packages/sim` compile avec `lib: ES2023` et `types: []` : ni DOM ni API Node. Vérifié : `document` y est refusé à la compilation.
- Les tests sont exclus du build et vérifiés à part (`tsconfig.test.json`, sans émission).
- vitest 5 à la racine (`vitest.config.ts`), CI GitHub Actions (`.github/workflows/ci.yml`) : install, typecheck, test, Node 24.
- Node 24 épinglé (`.nvmrc`, `engines`, CI via `node-version-file`) pour aligner local et CI.
- ADR 0004 accepté : `LICENSE` (Apache-2.0, texte officiel) et `LICENSE-CONTENT` (CC BY 4.0, texte officiel précédé d'une note de portée).
- **Pièges** : pnpm n'est pas installé sur le poste de développement (utiliser `npx pnpm@12.26.0`) ; vitest 5 ne supporte pas Node 25. Java, Nextflow et Docker sont absents du poste : les étapes 2 et 3 se vérifient dans le devcontainer (Codespaces) ou en CI.
- Code Nextflow des niveaux (starter, solution, tests nf-test) sous Apache-2.0 ; textes et données sous CC BY 4.0. Précisé dans `LICENSE-CONTENT`, le README, l'ADR 0004 et `08-stack-licences.md`.
- `CLAUDE.md` : échanges avec l'utilisateur en français ; code, identifiants, commentaires et commits en anglais.

### 2026-12-08 — Univers, nom et classement

- Projet renommé de « nf-quest » en **Zero Emit** (`zeroemit`).
- Univers décidé : une carte en tuiles à dépolluer ; chaque concept Nextflow naît d'un problème sur la carte ; progression par passage à l'échelle ; aucune biologie requise.
- Glossaire des polluants, stations et terrains dans `02-univers.md`.
- Simulateur : relevés JSON de tuiles, stations virtuelles déterministes, quatre scores (dépollution, durée, coût, résidus).
- Classement sans serveur par rejeu sur variantes cachées (`11-classement.md`).
- Inspirations complétées : Terra Nil (voisin thématique à ne pas imiter), Oxygen Not Included (traitements en chaîne), pipelain.
- Exemple de niveau remplacé : `levels/examples/04-join-terrain.yaml`.

### 2026-12-08 — Conception initiale

- Rédaction des documents de conception, des ADR 0001 à 0005 et de `CLAUDE.md`.
- Périmètre étendu à Groovy utile, au HPC (SLURM) et au cloud, avec scores d'optimisation façon Zachtronics.
