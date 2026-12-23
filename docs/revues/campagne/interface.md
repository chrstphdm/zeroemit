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
