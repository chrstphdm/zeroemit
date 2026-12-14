# Revue narrative des niveaux et proposition d'arc (#68)

Revue du 2026-12-15, demandée par le propriétaire sur #68. Elle couvre :
- les champs `title`, `story` et `goal` des 27 niveaux de main (actes 1 à 3, 6 et 7) ;
- les niveaux 4.1 et 4.2, lus sur leurs branches (#103, #105) sans y toucher.

Elle les compare au fil rouge (`docs/02-univers.md`) et au curriculum (`docs/06-curriculum.md`). C'est une proposition : aucun niveau n'est réécrit avant l'accord du propriétaire.

## Ce qui marche déjà

- **Chaque niveau part d'un besoin concret** : un relevé illisible, une tuile qui manque, une barrière en trop, un certificat périmé. Le `goal` décrit le symptôme visible puis l'outil (« La console n'affiche que des chemins de fichier. Avec `map`… »). La règle « un problème, puis le concept » est tenue.
- **Le ton est juste** : rassurant (« Pas de panique : chaque erreur dit où regarder »), sans sermon. La seule mention de l'environnement (6.3, « la région n'en veut plus » des émissions) est un choix de station, pas une leçon de morale.
- **Les actes sont bien raccordés** :
  - 2.1 reprend l'acte 1 (« À l'acte 1, tu tenais les relevés à la main ») ;
  - 3.1 ouvre les relevés ;
  - 4.1 part des relevés « enfin triés » ;
  - 6.1 marque le passage au réel (« plus de maquette »).
- **Les zones avancent avec le joueur** : les actes 1 à 3 restent sur la parcelle (zones A et B) ; les actes 6 et 7 traversent les zones C à J, une ou deux par niveau. Le joueur sent qu'il gagne du terrain.
- **Les documents de mission et les personnages secondaires sont stables** : la coordinatrice, l'équipe de terrain, le service de cartographie et l'atelier apparaissent avec le même rôle à chaque fois.

## Ce qui rend l'ensemble décousu

1. **Le fil rouge est absent.** Aucun niveau ne dit qu'un polluant revient, qu'une concentration monte en aval, ou qu'il y a quelque chose en amont. C'est pourtant la colonne vertébrale prévue par `02-univers.md` (« un même polluant revient, de site en site, même après traitement »). Aujourd'hui, chaque niveau est une mission isolée, réussie puis oubliée.
2. **Le passage à l'échelle ne se sent pas.**
   - Le tableau des échelles est clair : parcelle, puis vallée, région, pays, continent.
   - Mais rien ne dit au joueur quand il change d'échelle : 4.1 ne mentionne pas la vallée, et 6.1 confie « trois tuiles de la zone C » à l'échelle de la région.
   - L'argument de Nextflow (le même pipeline, du poste au cloud) n'est jamais posé comme une promesse.
3. **La première dépollution n'est pas mise en scène.**
   - Les actes 1 à 3 ne nettoient rien, et c'est voulu : il n'y a pas de process.
   - 4.1 est donc le premier moment où le code du joueur change vraiment la parcelle (#64 sépare « certifier » et « dépolluer »).
   - Le récit actuel de 4.1 en fait une étape technique (« lire ses fichiers de sortie ») plutôt qu'un tournant.
4. **Le niveau 4.2 n'a pas de problème visible sur la carte.**
   - Son récit est purement technique : « Les deux tâches écrivent un fichier nommé treated.json ».
   - Le problème existe pourtant sur la carte : sans fiche, le jeu ne sait plus quelle tuile allumer ni à quelle tuile attribuer la nouvelle concentration.
5. **Le collègue de l'autre région n'existe pas encore.**
   - `02-univers.md` prévoit un collègue « dont les résultats ne correspondent jamais » : c'est la raison d'être des conteneurs.
   - À la place, on trouve « une équipe d'une région voisine » (6.5) et « un collègue » sans suite (7.3).
   - 7.1 motive les conteneurs par une machine vide, et non par deux régions qui obtiennent des résultats différents avec le même pipeline. C'est valable, mais c'est le moment prévu pour ce personnage, et il manque.
6. **Petites incohérences avec le glossaire** :
   - 3.4 dit que le séparateur « ne règle pas son débit de la même façon sur le sable et sur la roche ». Or le glossaire ne modifie le séparateur que sur l'argile (70 %) et le marais (80 %). Corriger en « sur le sable et sur l'argile » ;
   - 1.2 et 1.4 parlent de « l'atelier », 3.6 de « l'atelier de la vallée » alors qu'on est encore sur la parcelle. C'est acceptable (l'atelier de la vallée sert la parcelle), à dire une fois.
7. **Une piste déjà dans le glossaire n'est pas exploitée pour l'acte 4.**
   - Les microplastiques « retiennent parfois d'autres polluants : à séparer en premier ».
   - C'est la raison idéale pour que la première station soit le tamis, ce que fait déjà 4.1. Il suffit de le dire.

## Proposition d'arc

### Le fil rouge : les polluants éternels

**Je propose de faire des polluants éternels (`forever`) le polluant qui revient.** Le glossaire leur donne déjà ce caractère : « très difficiles », aucun agent n'en vient à bout, le filtre à charbon n'en retire que 40 %. Ils sont déjà présents dès 1.3 (B01, 5 unités).

Les indices viennent **toujours des sorties du pipeline du joueur**, jamais du récit seul (règle de `02-univers.md`). Le récit pose une question ; la console y répond.

| Acte | Échelle | Ce que le joueur apprend | Indice du fil rouge, lu dans ses sorties |
|---|---|---|---|
| 1 | Parcelle | Lire un relevé | 1.5 : une trace de mousse blanche dans plusieurs zones, sous le seuil. Rien d'alarmant. |
| 2 | Parcelle | Faire circuler | 2.4 (avant/après) : le premier nettoyage de l'équipe de terrain a fait baisser tout, sauf les polluants éternels. |
| 3 | Parcelle | Trier, assembler | 3.7 (bilan) : les polluants éternels sont dans toutes les zones. La coordinatrice ouvre la vallée : « ça vient d'ailleurs ». |
| 4 | Vallée | Les stations | 4.1 : premier nettoyage réel, tamis d'abord (les plastiques retiennent les autres polluants). 4.8 : aucune station ni aucun agent n'efface les polluants éternels ; le filtre à charbon les réduit. |
| 5 | Vallée | La chaîne | 5.5 : zéro émission sur la vallée ; le relevé du lendemain montre les polluants éternels revenus sur les tuiles en aval. Le collègue d'une autre région demande la recette (5.4) : il voit la même chose chez lui. |
| 6 | Région | Le vrai Nextflow | 6.5 : le pipeline du collègue (aujourd'hui « une équipe voisine »). `nextflow log` (6.2) montre que les concentrations montent d'une zone à la suivante, vers l'amont. |
| 7 | Région | Kits et certificats | 7.1 ou 7.2 : le collègue n'obtient pas les mêmes résultats que toi avec le même pipeline ; le kit scellé règle l'écart. Les certificats (7.3 à 7.5) prouvent que les zones sont propres, puis 7.5 montre qu'une zone certifiée s'est de nouveau salie. |
| 8 | Pays | HPC | Deux mille tuiles : la carte des polluants éternels, calculée à l'échelle, dessine un gradient vers l'amont. |
| 9 | Continent | Cloud | La flotte remonte le gradient ; le budget force à choisir où chercher. |
| 10 | La source | Pipeline final | Le joueur trouve la source et la traite ; *zero emit* sur toute la carte. |

### Repères par acte

- **Chaque changement d'échelle est annoncé** par la coordinatrice, au premier niveau de l'acte, en une phrase qui dit ce qui casse : trop de tuiles, plus de maquette, machine vide, file saturée. Concerne 4.1, 6.1, 8.1 et 9.1.
- **Le dernier niveau de chaque acte** (3.7, 4.8, 5.5, 7.5…) est un bilan : la sortie du joueur révèle l'indice suivant.
- **Deux personnages récurrents, pas plus** :
  - la coordinatrice, déjà là ;
  - le collègue d'une autre région, qui entre en 5.4 et revient en 6.5 et 7.1. Pas de nom imposé : le propriétaire peut leur en donner un.
- **La dépollution réelle commence à 4.1** et le récit le dit (« pour la première fois, ton code nettoie la parcelle »). La carte suit les valeurs traitées fournies par le jeu (#64) ; la certification reste une récompense symbolique (acte 7).

### Retouches proposées sur l'existant, toutes petites

| Niveau | Retouche |
|---|---|
| 1.5 | Laisser une trace de polluants éternels sous le seuil dans deux zones, pour que la sortie la montre. |
| 2.4 | Une paire où tout baisse sauf `forever`, visible dans la sortie avant/après. |
| 3.4 | « sur le sable et sur l'argile » au lieu de « sur la roche » (glossaire). |
| 3.7 | Une dernière phrase de la coordinatrice : elle ouvre la vallée. |
| 4.1 | Annoncer la vallée et le premier vrai nettoyage ; dire pourquoi le tamis passe en premier (glossaire). |
| 4.2 | Partir de la carte : sans fiche, impossible de savoir quelle tuile a été nettoyée, la parcelle ne sait plus quelle tuile allumer. |
| 6.5 | « Une équipe d'une région voisine » devient le collègue de l'autre région. |
| 7.1 | Garder la machine vide ; ajouter que le collègue n'obtient pas les mêmes résultats avec le même pipeline. |

Aucune de ces retouches ne change un concept, une vérification ou une solution ; 1.5 et 2.4 changent quelques valeurs de carte, à revérifier (conformité, `nextflow lint`).

## Décisions demandées au propriétaire

1. Les polluants éternels comme fil rouge : oui ou non ?
2. Le collègue de l'autre région comme second personnage récurrent (5.4, 6.5, 7.1) ; noms ou pas de noms pour les deux personnages ?
3. Le principe « le dernier niveau de chaque acte révèle l'indice suivant ».
4. Feu vert pour les retouches du tableau, dans une PR par acte. 4.1 et 4.2 relèvent des PR de ChatGPT (#103, #105) : je lui transmets les propositions sur GitHub plutôt que de modifier ses branches.

Une fois l'arc validé, il ira dans `docs/02-univers.md` (section « L'histoire ») et `docs/06-curriculum.md` (un indice par acte). Cette revue restera la trace du raisonnement.
