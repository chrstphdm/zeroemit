# Se repérer dans Zero Emit

[Version HD examinée](https://github.com/chrstphdm/zeroemit/tree/66fc3bb09bd33f4dce8620e5a6c4a0a8cd3798f3) · [Suivi #228](https://github.com/chrstphdm/zeroemit/issues/228) · 24 décembre 2026

**Les trois agents ont atteint la mission 1.4.** Ils ont trouvé le lancement, compris la comparaison des sorties et reconnu le passage à la mission suivante. Le point fragile est le changement d’état. Après une erreur, une modification ou une reprise, une partie de l’écran peut encore décrire un autre essai. La carte et le Flux donnent aussi des informations utiles que le joueur doit souvent rapprocher lui-même.

## Trois visites indépendantes

Trois agents sans historique ont ouvert l’accueil dans trois profils Chrome vierges en français, sans consulter le code du jeu, ses corrigés ou les autres rapports. Chacun a vu ses propres captures et manipulé le site. Leurs objectifs différaient. Les observations concernent le développement et ne constituent ni un test humain ni une mesure du taux de réussite des débutants.

| Écran | Tâche confiée | Actions observées |
| --- | --- | --- |
| 1 366 × 768 | Découvrir le jeu et réussir une mission | L’agent a défilé pour ne pas manquer le récit, obtenu 100 aux deux premières missions et 95 en 1.3 avec un indice. Il a rejoint 1.4 depuis la carte. |
| 1 100 × 600 | Comprendre le résultat et corriger une erreur | L’agent a activé le retour à la ligne, replié la liste et certifié 1.1 à 1.4. En 1.3, il a comparé cinq, trois puis deux arrêts. |
| 1 600 × 900 | Explorer la vallée et retrouver sa progression | L’agent a certifié 1.1 à 1.3, exploré les actes 2 et 8 puis retrouvé son brouillon de 1.4 après rechargement. Il a hésité sur la nécessité de refaire 1.3. |

Les deux lectures de l’accueil à 1 366 et 1 600 px situent la découverte de Nextflow au sixième tableau. Le premier écran évoque une fiction interactive. Le paysage et le tamis manipulable méritent de rester. Une ligne près de la marque, « Apprends Nextflow en aidant Rachel à dépolluer la vallée », suffirait à annoncer l’activité sans anticiper le cours. « Passer au jeu » expliquerait mieux que « Commencer » ce que fait le raccourci.

## Priorités de conception

### 1. Séparer le record, le dernier lancement et le brouillon

Reproduction en 1.1 à 1 366 × 768. Réussir avec les guillemets doubles, remplacer tout le programme par `workflow {}` et ne pas le relancer. L’ancien 100/100 reste à côté de la nouvelle source, la console conserve le bon message et la sortie attendue indique « pas encore lancé ». Le niveau reste légitimement acquis. Aucun programme vide n’a été certifié dans cet essai.

![Programme vide, bilan de la réussite précédente et console de l’ancien lancement](visite/apres-vide.png)

Réserver le grand bilan au lancement qui vient de réussir. Après modification, afficher « Code modifié · à relancer », marquer la console « Dernier lancement » et garder le record dans la liste. Après rechargement d’un niveau certifié, rappeler sa réussite et proposer de poursuivre sans devoir rejouer. En 1.3, le bouton « Niveau suivant 1.4 » disparaît alors que la coche reste. L’accueil renvoie à 1.3. Si un brouillon non terminé existe, distinguer la reprise de ce brouillon et le passage à la suite.

### 2. Rendre l’erreur corrigeable dès le premier essai

Sur la fiche du dépôt, la ligne à modifier dépasse la zone de texte de 157 px à 1 100 × 600 et de 5 px à 1 280 × 720, avec les panneaux ouverts et le retour à la ligne désactivé. À 1 366 × 768, elle tient, mais la fiche de la mission 1.2 masque ensuite le champ des métaux à droite. Les deux agents ont trouvé la commande. Signaler le débordement à côté de celle-ci et présenter « Afficher la ligne entière · Alt + Z » à la première occurrence. Préserver la préférence mémorisée.

![Un guillemet a été modifié. Le diagnostic désigne la ligne suivante et les contrôles annoncent un échec](visite/syntaxe.png)

Si le programme ne compile pas, l’erreur empêche de tester l’exercice. Laisser les critères en attente et proposer de rejoindre le diagnostic depuis le bilan. Si le programme s’exécute, conserver la comparaison attendue/obtenue, qui aide réellement à se corriger. L’indice de 1.1 parle de la rubrique sur les guillemets alors que le premier lancement a replié le briefing et que l’indice apparaît sous la parcelle. Donner le lien directement dans l’indice et distinguer le coût déjà engagé de celui du suivant.

### 3. Faire lire le trajet des données sur le terrain

En 1.3, les arrêts sélectionnés varient de cinq à deux. La pollution ne doit pas baisser quand on imprime une liste. Distinguer le trajet de l’état du sol en marquant sur la grille les sites effectivement émis, même quand la liste est fausse. Le titre replié pourrait annoncer le nombre d’arrêts. Vérifier la réaction à A03, qui vaut exactement dix.

En 1.4, C01 montre cinq cases pleines pour 21 unités. Les six unités d’huile en occupent deux, les quinze de plastique en occupent trois. [La grille](../../../packages/game/src/components/DepartureBand.svelte) et [la fiche](../../../packages/game/src/components/TileDetail.svelte) arrondissent séparément par polluant. Remplacer « 1 case = 5 unités » par « Jusqu’à 5 unités par case » et faire tester une dernière case partielle. Laisser les chiffres exacts à portée de lecture sans couvrir les tuiles voisines.

### 4. Conserver le Flux et rapprocher la ligne à modifier

En 5.6, à 1 100 × 600, la chaîne de départ tient dans le bandeau. Les neuf critères précèdent le briefing et la parcelle commence à 1 200 px du haut de la fenêtre. La zone de droite offre 528 px pour 1 853 px de contenu. Le code commence par la définition de DRONE tandis que le branchement demandé se fait plus bas.

![Le Flux de départ et les neuf critères de la tournée du moulin](visite/debut56.png)

Proposer depuis la consigne un accès au bloc à modifier, sans donner la liaison. Après exécution, mettre en évidence le premier raccord manquant en gardant les autres vérifications consultables. En 8.5, à la fin du rejeu initial, la pastille 36, les 36 sorties en trop et les lignes de console décrivent les mêmes résultats. Les relier au survol et au focus clavier. Garder la hauteur de l’éditeur et les détails à la demande.

### 5. Donner des repères communs à la carte, au clavier et à la reprise

La carte situe bien le joueur et les étapes ouvertes. Dans la barre numérotée de 1 à 10, un acte en chantier ressemble à un prérequis manquant. La carte passe de 5 à 8. Préciser « 6 actes jouables · 37 missions » sur la carte et rendre les numéros indisponibles explicites sans ajouter de panneau permanent. Après un changement d’acte, la commande Précédent du navigateur a quitté le jeu dans la visite à 1 600 px. Définir un retour prévisible entre actes sans créer une entrée d’historique à chaque édition.

Après activation de « Niveau suivant » au clavier en 1.1, le focus revient au document. Les tabulations suivantes mènent à Exporter, Importer, FR et EN. Cibler la nouvelle consigne et rendre l’éditeur directement accessible. À 1 092 px CSS, largeur possible sur un portable de 1 366 px avec un zoom de 125 %, l’avis réservé aux petits écrans remplace le jeu. Tester une disposition de bureau repliée avant de masquer l’éditeur. Aucun parcours mobile n’est proposé.

## Cas à corriger en priorité dans l’enquête

Deux observations indépendantes de la mission 8.1 à 1 280 × 720 confirment qu’il est difficile de savoir quelle colonne vérifier.

**Le bilan compare les lignes entières.** Les six identifiants sont dans la console avec la valeur 20. Six lignes attendues sont indiquées « absente » et six autres sont en trop. Pour une clé unique identifiable des deux côtés, montrer « K01 · attendu 2 · obtenu 20 ». Garder le diagnostic actuel en cas d’ambiguïté. Ce rapprochement visuel doit laisser intacte la validation indépendante de l’ordre.

![Les six plages de la console ont une valeur erronée, mais la sortie attendue les dit absentes](visite/plages.png)

**La grille ne permet pas de comparer les six totaux.** Les cases de K06 dépassent du cadre et les valeurs des plages précédentes sont coupées. Le détail reste accessible au focus, une plage à la fois. Essayer de placer le numéro et le total sur deux lignes et d’adapter les motifs, puis vérifier que les six valeurs restent lisibles.

![K01 à K06 comprimées sur une rangée avec les chiffres coupés](visite/k1280.png)

| Largeur de fenêtre en pixels CSS | 1 100 | 1 280 | 1 440 | 1 600 | 1 920 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Largeur disponible par tuile | 46 | 50 | 61 | 72 | 92 |
| Largeur de contenu mesurée | 62 | 62 | 62 | 72 | 92 |

## Regard de design indépendant

Deux agents supplémentaires ont examiné séparément le design et les mesures techniques. Le premier a évalué l’accueil, 1.1 et 8.1 à 1 280 × 720 avant tout accès au détecteur. Le second a relevé les dimensions et les alertes dans deux formats de bureau. Les scores reposent sur un jugement heuristique individuel. Ils ne mesurent ni un pourcentage d’utilisateurs satisfaits ni la conformité WCAG.

| Critère de Nielsen | /4 | Pour gagner un point |
| --- | ---: | --- |
| Visibilité de l’état du système | 2 | F3 et F7 |
| Langage du joueur | 3 | F5 et F9 |
| Contrôle et liberté | 3 | F1 |
| Cohérence | 3 | F1 et F3 |
| Prévention des erreurs | 2 | F1 |
| Reconnaissance plutôt que mémorisation | 2 | F4 et F5 |
| Souplesse et efficacité | 3 | F6 et F10 |
| Esthétique et économie | 3 | F4 et F9 |
| Diagnostic et reprise | 2 | F2 |
| Aide et documentation | 3 | F8 |
| **Total** | **26/40** | **Utilisable, avec des difficultés de lecture et de reprise à traiter** |

Le paysage et le tamis donnent envie d’explorer. Les chiffres, le code et les consignes se différencient bien. Le tampon puis la réponse du chauffeur font sentir ce qui vient de changer sur le terrain. En 8.1, cette continuité s’affaiblit. La personne qui débute doit rapprocher six messages d’absence des six lignes de console. Au clavier, il faut parcourir la grille pour retrouver les valeurs exactes. Une personne habituée aux outils de développement sait avancer dans le rejeu, mais voit deux flèches circulaires en fin de parcours.

| Repère | Priorité | Observation et changement à tester |
| --- | --- | --- |
| F1 | Haute | L’infobulle de « Solution · 0 pt » explique le zéro permanent. Rendre ce coût visible avant le clic et préserver le brouillon pour pouvoir le retrouver, tout en conservant le lancement immédiat demandé. |
| F2 | Haute | En 8.1, distinguer une valeur erronée d’une ligne absente. |
| F3 | Haute | Séparer la réussite acquise, le résultat de la dernière exécution et le code à vérifier. |
| F4 | Haute | Préserver les six totaux des plages et les motifs à 1 100 et 1 280 px. |
| F5 | Moyenne | Rendre le problème de terrain visible près du but de 8.1 avant les critères. |
| F6 | Moyenne | Signaler la fin de ligne masquée sans changer silencieusement le réglage de l’éditeur. |
| F7 | Moyenne | Une réussite peut apparaître au pas 1/41 du rejeu. Indiquer « Exécution réussie · relecture en cours » avec accès à la fin. |
| F8 | Moyenne | Rendre le lien pédagogique gratuit accessible au moment de la première erreur. |
| F9 | Moyenne | Donner un nom fonctionnel au choix de vue « FlowRenderer (beta) » et conserver le nom technique dans les informations de version. |
| F10 | Moyenne | À la fin du rejeu, distinguer « Rejouer » de « Revenir au début » en toutes lettres. |

Le détecteur a signalé 70 écarts de style dans 13 fichiers, dont 33 tailles de texte, 29 couleurs et 8 rayons. Certains, dont les couleurs de syntaxe et les légendes à 12 px, sont prévus dans [le guide](../../../DESIGN.md). Aucune raison de recolorer l’ensemble. Le contrôle dans Chrome relève une hiérarchie des titres peu contrastée en taille, des lignes longues dans les deux ouvertures à 1 100 × 650 et peu d’espace autour du titre Flux en 8.1. Le gras distingue déjà les titres. Les mesures de texte coupé et de grille ont davantage de poids que ces alertes.

## Rejouer la revue avec une personne qui débute

1. Sur l’accueil, demander ce qu’elle pense faire ici, puis la laisser choisir comment commencer.
2. En 1.1, la laisser faire le premier essai. Noter où elle regarde, si elle repère la fin de ligne et si elle atteint la documentation sans dépenser un autre indice.
3. En 1.3, lui faire désigner les arrêts sur la grille et expliquer le cas A03. Recharger après réussite et observer comment elle rejoint 1.4.
4. En 5.6, lui faire pointer le trajet du relevé puis la ligne à modifier. En 8.1, demander si les six plages ont été lues. En 8.5, demander d’où viennent les 36 résultats.
5. À la fin, revenir sur un exercice réussi et modifier le code. Demander à quel programme correspond la console.

Contrôles complémentaires en français sur la version HD. Le clavier, le rechargement et les débordements ont été vérifiés dans Chrome. Axe n’a signalé aucune violation sur les quatre états analysés (ouverture de 1.1, départ, premier échec et résultat initial du moulin). Ces contrôles ne couvrent pas les lecteurs d’écran, les autres navigateurs ou les 37 missions en entier. La séance humaine reste à consigner dans la [fiche d’observation](../../partie-observee-v1.md).
