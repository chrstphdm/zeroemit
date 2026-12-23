# Revue Socrate et Impeccable de l’interface de bureau

**Verdict sur c9f9536 — à retravailler.** Si le joueur doit connaître les trois commandes de disposition pour apercevoir la sortie du premier programme, l’écran échoue dès son ouverture.

## Mesures et décisions

La session B a mesuré la mission 4.1 dans Chrome. À 1 100 × 600, la page atteignait 652 px. Le calcul des deux lignes du Flux et du poste de travail dépassait déjà la place disponible. Le contenu accessible hors champ débordait aussi des listes. À 1 440 × 900, la zone de code avec Flux mesurait 668 × 324 px. La différence entre missions avec et sans graphe est réelle. Elle ne prouve pas qu’un lancement agrandit automatiquement le Flux.

| Observation | Réponse et preuve |
| --- | --- |
| La console sort du cadre et le pied de navigation descend avec la liste. | Hauteurs resserrées sur bureau court, liste défilante et pied indépendant. L’éditeur avec Flux conserve au moins 200 px utiles dans la disposition initiale du test. |
| L’objectif 5.5 contient tout le tarif du dépôt. | Les coûts détaillés rejoignent le carnet de Rachel dans le briefing. L’objectif indique le plafond, les 14 crédits et le zéro résidu. |
| La place utile est trop étroite pour lire le script et les fichiers. | Trois bascules en en-tête libèrent la liste, la console ou la mission. Rail et Flux restent disponibles. La largeur libérée profite à la fois au code et au graphe. |
| Un résultat peut arriver dans un panneau masqué. | La commande signale une erreur ou une réussite par un symbole. Demander un indice rouvre la mission et place le focus sur l’indice. |
| La session B soupçonne une colonne « Résidus » coupée. | Anomalie non reproduite. Contrôle de la limite droite du tableau et des valeurs des 16 cellules en français et en anglais, à 1 100 et 1 440 px. |

La disposition reste valable pendant les changements de niveau. Chaque rechargement rouvre les trois panneaux, conformément au choix du propriétaire. La hauteur choisie pour la console est indépendante. Les commandes emploient des boutons natifs, un nom traduit, `aria-controls` et `aria-expanded`. Le segment plein marque une zone visible. Le contour indique comment la retrouver.

## Recette

Le script [panels.mjs](../../../packages/game/browser/panels.mjs) couvre les huit dispositions à 1 100 × 600, 1 280 × 720, 1 440 × 900 et 1 920 × 1 080. Il exerce le clavier, un échec, un indice, la solution à zéro, le passage au niveau suivant et le rechargement. Les scripts [comparison.mjs](../../../packages/game/browser/comparison.mjs) et [story.mjs](../../../packages/game/browser/story.mjs) contrôlent le tableau et les consignes.

La détection Impeccable a relevé des écarts de tailles de police et de rayons. Les icônes de disposition ont une cible de 34 px cohérente avec les commandes du Flux. Les textes HTML restent à 12 px ou davantage. Ces contrôles ne constituent ni un audit WCAG complet ni une observation de joueur. Sur les grands graphes, tester en priorité la découverte de l’agrandissement et du défilement interne.

## Nouvelle vérification du 23 décembre 2026 · HD `fa94986`

**Le joueur peut-il suivre un ordre du drone jusqu’à son reçu sans masquer la mission ?** La revue avec le leader a retrouvé le défaut en 5.6. Dans une fenêtre de 1 100 × 600, le dessin détaillé occupe 819 px dans une bande de 419 px. Le joueur perdait la station mobile et la sortie.

Le Flux SVG montre désormais les six étapes de `fromPath` à `view` sur les 419 px disponibles. Le compteur final affiche les trois reçus. Le survol ou le focus donne un exemple. Le bouton d’agrandissement affiche les arguments et les jetons individuels, avec défilement interne au besoin. Changer de vue conserve le pas. L’éditeur garde 200 px dans la vue compacte et retrouve cette hauteur après le retour des détails. La vue expérimentale FlowRenderer reste indépendante. Une branche sur plusieurs lignes peut encore demander un défilement vertical.

**Le joueur sait-il où regarder avant de lancer ?** En 4.3, la consigne indique quand lancer le programme pour observer les places occupées. En 5.6, la prochaine partie observée doit montrer si la personne trouve seule les détails et explique les trois reçus.

### Preuves de la recette locale

Avec la [recette HD](../../recette-v1.md), exécuter `node packages/game/browser/renderers.mjs` en complément de `panels.mjs`. Le premier contrôle la molette, Alt + molette, le rendu des deux moteurs, la chaîne de 5.6, le compteur, le curseur et le clavier dans le code. Le second couvre les huit dispositions dans quatre tailles de fenêtre. La navigation dans le prologue annonce les numéros affichés. Tab depuis la solution donne le focus au programme. Page suivante fait défiler le code et Échap puis Tab permet de le quitter.

Les preuves restent dans `.zeroemit/recette-fa94986/` de la copie de recette `zeroemit-v1-09`. Comparer `mill-initial.png` et `mill-expanded.png`, puis `1100-default.png` et `1100-focus.png`. Les fichiers `audit.json`, `scan.json` et `impeccable.log` accompagnent les captures.

- axe-core n’a signalé aucune violation sur les six états testés par langue dans Chrome (accueil, démarrage, carte, 8.1 avant et après succès, fin de 5.6). La vérification automatique laisse notamment la lecture au lecteur d’écran à contrôler.
- Impeccable a émis 23 remarques sur les six sources Svelte analysées par expressions régulières et une remarque sur la proximité des tailles de titres et de texte dans la page 8.1. Le poids typographique distingue les titres. Vérifier leur repérage pendant la partie observée.
