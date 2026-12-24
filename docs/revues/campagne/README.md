# Revue Socrate de la campagne

**Revue de webdesign** · [Trois premières visites et contrôles visuels sur ordinateur](visite.md) · 24 décembre 2026

**Développement après les correctifs de la bêta** · [Premier parcours, 37 missions et 36 transitions](premier-parcours.md) · 24 décembre 2026

**Bêta 0.1.0-beta.1** · [Revue pédagogique des 37 niveaux jouables et contre-exemples du correcteur](pedagogie-beta1.md) · 24 décembre 2026

Le 23 décembre 2026, le leader Claude a relu l’enquête, la session A a examiné les 48 missions de `c9f9536` en français et en anglais, la session B a confronté l’interface aux critères Impeccable. Cette synthèse intègre les contre-vérifications dans le code, les essais Chrome et la mission 10.3 livrée depuis. Aucun essai humain ne se déduit de ces contrôles.

[Les 51 missions](niveaux.md) · [La vallée et le Flux](flux.md) · [L’interface de bureau](interface.md)

**Verdict initial — à retravailler.** La question qui départage les scènes utiles du remplissage est simple. Une fois la console ouverte, qu’est-ce que le joueur peut déduire avant que Rachel lui donne la réponse ?

Trois ruptures bloquaient le dénouement. Les archives disparaissaient du récit à la frontière. Les mesures de deux jours différents semblaient se contredire. Enfin, la mousse revenait la nuit alors que l’usine était fermée et personne ne faisait le rapprochement avec la pluie. Les vidanges clandestines du gardien décrivent le passé. Le trop-plein sous la dalle explique les rejets actuels. La mousse déclenche une visite, puis le laboratoire mesure les polluants. À la fin, le programme de l’association doit encore fonctionner le lendemain du départ du joueur.

## Deuxième lecture du 23 décembre

Le leader Claude a relevé une rupture décisive. Le joueur qui restait dans le navigateur perdait la résolution de l’enquête. Le [périmètre de la v1](../../adr/0035-campagne-navigateur.md) donne maintenant une fin à 8.5. Les actes 6, 7 et 10 ci-dessous décrivent les prototypes.

Les étiquettes et les mesures changent de sens selon le prélèvement. Le prologue nomme le sol du dépôt, le lot du moulin reprend sa propre numérotation et le centre demande des prélèvements d’eau. Les flacons du joueur situent le problème en amont. L’enquête des techniciens explique le joint et le trop-plein. Le relevé ultérieur du drone appartient à l’épilogue.

## Décisions par acte

| Acte | Ce que le joueur doit pouvoir raconter | Décision |
| --- | --- | --- |
| 1 | Pourquoi rester et aider Rachel alors qu’on ignore tout de Nextflow ? | Garder les bateaux, le canif et la tournée du chauffeur. La botte perdue prépare le retour au saule. Les dix unités déterminent l’ordre des visites. |
| 2 | Les deux équipes ont-elles envoyé toutes leurs fiches ? | Confronter la réponse à un fichier imprévu. Distinguer une paire manquante d’une mesure de dépollution. |
| 3 | Quelle équipe peut comparer deux agents sur un même terrain ? | Garder la proposition bancale de Rachel en 3.6. Sa question fait comprendre pourquoi il faut quatre essais. Rattacher C07 à l’essai de réception. |
| 4 | Pourquoi le drone ne bouge-t-il pas quand le tamis vient de marcher ? | Conserver le départ à quai après restitution des identifiants. Expliquer le changement de lot avant de réutiliser A01. |
| 5 | Le camion est parti. Qui prend les résidus ? | Garder plusieurs stratégies sous 14 crédits. Épargner ou composter sont des préférences que le joueur arbitre. Au moulin, faire distinguer trois ordres de deux trajets. |
| 6 | Comment s’assurer que Charles travaille sur la même révision ? | En 6.7, réutiliser les deux sondes depuis un autre dossier met en évidence la différence entre le projet et son cache Git. Les instructions Git de 6.6 forment une section facultative. |
| 7 | À quoi sert un certificat qui passe avec une station en panne ? | Garder les pannes injectées. Donner un titre distinct à la tournée de contrôle de 7.4. |
| 8 | Le pont est-il à l’origine du rejet ? | Les flacons en amont écartent cette hypothèse. La barque bloquée sous les branches explique le retour du drone. Les photos datées ouvrent la piste des pluies. |
| 9 | Que ferait gagner la flotte à l’enquête ? | Aucun niveau livré. Cloud reporté. Ne pas interrompre le trajet jouable entre le pont et les ruisseaux. |
| 10 | Que signifierait « zéro » si 36 unités restent dans le bassin ? | En 10.3, prouver l’absence de rejet supplémentaire, comptabiliser les filtres et surveiller le stock. Rachel et les équipes reprennent les scripts et le drone. |

## À vérifier avant publication

1. Faire expliquer les trois reçus de la station pour deux trajets et observer le passage direct du moulin au centre.
2. Demander ce que prouvent les flacons du pont et ce que Rachel apprend ensuite grâce au drone.
3. Vérifier que la personne retrouve l’épilogue et ses scores après avoir quitté le jeu.

La [recette](../../recette-v1.md) précise les essais restants. Les tests automatisés portent sur les textes affichés et les résultats des programmes. La compréhension du récit reste à observer.
