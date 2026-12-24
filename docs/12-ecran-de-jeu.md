# 12 — L'écran de jeu

> Brief de conception (`/impeccable shape`, jalon 2, étape 1b), confirmé avec l'utilisateur le 2026-12-09. Décision de fond : ADR 0015 (accepté). Maquette animée : [`maquettes/ecran-flux.html`](maquettes/ecran-flux.html), à ouvrir dans un navigateur.
>
> Ce document fixe l'intention. Les valeurs (couleurs, tailles, typographie) seront fixées dans `DESIGN.md`, écrit à partir du premier écran construit (étape 4).

## 1. Pour qui, pour quoi

- **Le joueur** (voir `PRODUCT.md`) : il connaît bash et un peu de Python ou de R, mais ni Nextflow ni Groovy. Il joue sur ordinateur, au clavier, souvent par sessions courtes.
- **Le mode** : *Operate*. Le joueur doit écrire du code qui marche. La lisibilité et la précision passent avant le spectacle.
- **Ce qu'il doit comprendre à chaque niveau** : ce que son code fait aux données. Quels éléments entrent, lesquels sont écartés, dans quel ordre ils arrivent, qui attend qui, combien de tâches tournent en même temps.
- **Ce que seul ce jeu peut montrer** : le flux de *son* pipeline, rejoué depuis la trace du simulateur, et pas une animation générique.

## 2. La réussite

- Après un lancement, le joueur explique ce qui s'est passé en regardant le flux, sans relire la console.
- Il voit l'erreur avant de lire le message : un bidon qui refuse un jeton, un bidon vide, un jeton bloqué devant `join`, une file trop longue devant un process.
- **Honnêteté** : tout ce que le flux montre, le vrai Nextflow le fait aussi (principe 2 de `PRODUCT.md`). Par exemple, l'ordre d'arrivée varie, `join` abandonne les éléments sans correspondance et un process ne lance pas plus de `maxForks` tâches.

## 3. La direction retenue

**Un plan de réseau sobre, dans l'esprit de Mini Metro** : lignes droites, stations rondes, beaucoup d'air, peu de couleurs. Ce sont les jetons qui bougent qui portent l'attention.

### La structure d'un niveau : départ, flux, bidons

| Bande | Ce qu'elle montre |
| --- | --- |
| **Départ** (à gauche) | Les tuiles du niveau, listées comme des fichiers. Une puce par tuile : identifiant, terrain en fond, barre de pollution. Un motif (`'map/tiles/A0*.json'`) met en évidence les tuiles qu'il sélectionne ; les fichiers hors motif sont listés à part. |
| **Flux** (au centre) | Le pipeline du joueur, avec un signe par concept (voir section 4) et des jetons qui circulent. |
| **Bidons** (à droite) | Les sorties du pipeline. Chaque bidon reçoit les éléments d'une sortie de workflow et n'accepte que ce que sa règle autorise (voir ci-dessous). |

**La carte de campagne** est une vue temporaire sur ordinateur. Le bouton « Carte » dans l’en-tête de l’acte l’ouvre à la demande. Échap ou « Fermer » ramène au même écran avec le code et ses dimensions. Parcourir les actes dans cette vue laisse la mission en cours intacte. Cliquer sur un point accessible ou sur le titre correspondant ouvre la mission. Les règles d’accès sont celles du rail.

Les actes 1 à 3 suivent la parcelle sur la rive ouest. La tournée passe par le poste de Rachel, le pont ouest et le pont des ateliers. À l’acte 4, elle traverse vers les stations de la rive est. L’acte 5 repart de la station de traitement vers le dépôt des résidus. Chaque tournée commence où finit la précédente. Les positions représentent les lieux des missions. Les identifiants de tuiles peuvent être réutilisés pour des lots de relevés différents. Une coche indique une certification, y compris à zéro point. Seules les mesures issues des traitements disent ce qu’il reste à dépolluer.

### Les jetons sont des relevés

Un jeton est une **copie du relevé** d'une tuile, pas la pollution aspirée hors de la tuile. C'est ce que fait Nextflow : il fait circuler des valeurs et des chemins de fichiers, sans toucher aux originaux.

- **Actes 1 à 3** (pas encore de process) : rien ne change sur les tuiles. On trie, on regroupe, on affiche. L'arrivée montre ce qui est sorti du pipeline.
- **À partir de l'acte 4** : quand une station a traité un relevé, sa tuile se met à jour dans la bande Départ. Ses cases de pollution se vident et elle porte la mention « ✓ traité ». Le relevé traité et le résidu, eux, vont dans leurs bidons.

### Les bidons cibles

Un bidon est une **sortie de workflow** (`publish:` et `output { }`, ADR 0018), déclarée par le niveau. Il porte le nom de la sortie (`oil`), et la ligne qui y mène porte le nom du channel publié (`sorted.oil`, `SEPARATE.out.sludge`). Rien n'est rempli « par magie » : un jeton n'entre dans un bidon que si le code du joueur publie ce channel.

Chaque bidon a une **règle d'acceptation**, écrite sur son étiquette en toutes lettres. Exemples :
- une combinaison autorisée : « hydrocarbures + solvants seulement » ;
- une exclusion : « sans hydrocarbures » ;
- un seuil : « hydrocarbures ≤ 10 » ;
- un type de résidu : « boues seulement ».

Les règles de combinaison obligent le joueur à coder des cas précis : une condition de `branch` à plusieurs polluants, un `filter` qui teste un ensemble de clés, l'ordre des branches. Un bidon conforme passe en « ✓ conforme ». Un jeton refusé est marqué « ✗ » et le bidon passe en « ✗ refusé ». C'est la vérification du niveau, rendue visible.

Le bidon est le moment fort de l'écran : un jeton qui tombe dedans, le compteur qui monte, l'état qui change. C'est le seul mouvement travaillé comme un temps de mise en scène.

### Le terrain est un attribut

Le terrain (`sand`, `clay`…) reste une donnée, sans paysage dessiné. Il apparaît en fond des puces et des jetons. Il sert à `join` et à `combine`, et il modifie l'efficacité des stations (`02-univers.md`).

## 4. Un signe par concept

**Des signes géométriques**, nets, dessinés à la main en SVG, à l'intérieur d'une station ronde, avec le nom de l'opérateur en dessous et sa closure ou ses arguments en petit. Les signes de plomberie (vanne, raccord) sont écartés.

| Concept | Élément visuel |
| --- | --- |
| Channel (file) | Une ligne pleine. Chaque élément est un jeton qui la parcourt. |
| Channel de valeur (`channel.value`) | Une ligne d'une autre matière (double trait, ton crème), avec un jeton unique qui reste en place : chaque tâche le lit sans le consommer. |
| `fromPath`, `of`, `fromList`, `fromFilePairs` | Station de départ (flèche montante), branchée sur la bande Départ. `fromFilePairs` émet un tuple : la clé, puis le groupe de fichiers, lu par ce qui les distingue (« after·before »). |
| `mix` | Deux traits qui se rejoignent en un. Les jetons passent aussitôt, dans l'ordre de leur arrivée : une autre graine donne un autre ordre. |
| `filter` | Triangle pointe en bas. Les jetons refusés partent sur une ligne en pointillés, « écartées ». |
| `map` | Signe de transformation. Le jeton change de forme en passant (par exemple, il devient un tuple). |
| `branch` | Fourche (un trait qui se sépare en deux). Une ligne de sortie par branche, chacune nommée (`oil`, `other`) ; chaque jeton ne part que sur la ligne de sa branche, et celui qu'aucune étiquette ne prend est écarté. |
| `join` | Deux anneaux entrelacés. Les jetons sans partenaire attendent à côté de la station, visibles ; à la fin, ceux qui n'ont pas trouvé de partenaire sont abandonnés. |
| `groupTuple` | Trois traits liés. Les jetons attendent sous la station jusqu'à la fin du channel, puis chaque clé repart en un seul jeton, sa liste lue « A01·A03 ». |
| `combine` | Signe de grille : chaque paire sort comme un jeton. Chaque jeton reste sous la station pour s'associer aux éléments à venir de l'autre channel, jusqu'à la fermeture des deux entrées. |
| `collect`, `toList` | Une boîte qui tient trois points. Les jetons attendent sous la station jusqu'à la fin du channel ; un seul jeton sort, qui contient tous les autres. `flatten` fait l'inverse. |
| `splitCsv` | Signe de registre (trois traits) : un document entre, une **fiche** par ligne en sort (voir ci-dessous). |
| `view` | Un œil. Sa ligne s'écrit dans la console et le jeton continue (`view` renvoie les mêmes éléments). |
| Sortie de workflow (`publish:`) | Un **bidon** au bout de la ligne : nom de la sortie, règle, contenu, compteur, état. |
| `process` | Un module rectangulaire à **N postes** (N = `maxForks` ou le parallélisme disponible), avec la file d'attente visible devant. Chaque sortie nommée (`emit:`) est une ligne de sortie qui porte son nom. |
| Conteneur | Un cadre en pointillés autour du module : le kit scellé. |
| Tuple | Des jetons accrochés les uns aux autres (le relevé, avec sa fiche de terrain accrochée). La meta map se lit au survol. |

Au pont, deux branches du Flux représentent le carnet des flacons et les analyses du laboratoire. Elles se rejoignent sur `join` avant le regroupement par côté.

### Ce que `splitCsv` veut dire dans l'univers

Les CSV du jeu sont des **documents de mission**, distincts des relevés JSON des tuiles (glossaire, `02-univers.md`) :

- **la feuille de mission** (`mission.csv`) : la liste des tuiles qu'on confie au joueur, une ligne par tuile, avec la zone et la priorité. Elle sert au niveau 3.2. C'est le pendant, dans le jeu, de la *samplesheet* d'un vrai pipeline, une habitude que le joueur retrouvera dans les projets réels ;
- **le cadastre** (`cadastre.csv`) : le registre des terrains, tenu par le service de cartographie, une ligne par tuile. Il sert au niveau 3.4 : les relevés de cette parcelle ne notent pas le terrain, donc il faut les joindre au cadastre.

Dans le flux, le document est une source qui entre dans la station `splitCsv`. Chaque ligne en sort comme une **fiche** : un petit jeton aux bords d'étiquette, dont le survol montre les colonnes de l'en-tête (la meta map).

En 3.2, la ligne de CSV fournit `tile`, `zone` et `priority`. Pour chaque arrêt, le flux doit transporter une paire composée d’une fiche avec `id`, `zone` et `priority` et du chemin de fichier correspondant. Le nom du fichier imprimé à l’écran ne dit pas si ce chemin est bien présent dans le canal.

Le critère pédagogique reste visible dans les vérifications. Si toutes les lignes correspondent mais que le critère manque, la console explique la prochaine étape à la fin du rejeu. Ce message est distinct des sorties de Nextflow. Une correction du texte dans l’éditeur efface le conseil précédent.

## 5. États et volumes

**Les états de l'écran :**
- briefing (au début du niveau) ;
- édition, avec le lint en direct ;
- erreur de syntaxe ;
- lancement en cours, en pause ou pas à pas ;
- vérification échouée : le bidon fautif est marqué, avec un message qui dit quel jeton il a refusé et pourquoi ;
- réussite avec le tampon et le score, puis le débrief facultatif et le niveau suivant. Les fenêtres de récit d’acte (ADR 0031) s’ouvrent à la première visite du premier niveau et à la première certification du dernier, après le rejeu. Si le joueur termine le prologue, l’ouverture est intégrée au départ avec Rachel. Le joueur peut relire ces textes en un clic depuis l’en-tête de l’acte, y compris l’épilogue de 8.5. Échap ferme la fenêtre.

**Les volumes :**
- de 4 à environ 50 tuiles par niveau ; au-delà de 15 à 20, la bande Départ défile ou se replie par zone ;
- de 1 à 6 stations visibles ;
- process : de 1 à 4 postes en général.

**Les cas limites à prévoir :**
- un pipeline vide ou qui ne lit rien ;
- un `view` qui écrit 50 lignes ;
- une file très longue devant un process ;
- un `join` dont rien ne correspond ;
- un bidon qui reste vide ;
- plusieurs jetons refusés dans le même bidon.

## 6. Interaction et disposition

- **Toujours visibles** : un rail des actes (avec la teinte de l'acte), un en-tête (numéro du niveau, objectif épinglé, Indice, Lancer).
- **Accueil de développement** (#68). À chaque ouverture, l’adresse principale présente sept pages, du retour dans la vallée au premier relevé. Le PC de l’association et ses scripts incomplets donnent au joueur une raison d’apprendre Nextflow. Le défilement et les flèches du clavier permettent de les parcourir. Le flux interactif rejoue la solution de 4.1 dans le simulateur, indépendamment de la progression. Le joueur choisit sa langue, puis « Commencer » ou « Reprendre ». Le choix du dernier niveau ouvert est propre à ce navigateur (`zeroemit:last-level`). Si le niveau est absent ou verrouillé, le jeu propose le premier niveau disponible à terminer. Un lien direct vers un niveau accessible ouvre le jeu immédiatement. Le bouton ZE du rail ramène à l’accueil et conserve le brouillon.
- **Le rail** : un acte jouable dans le navigateur est un bouton, qui ouvre son premier niveau encore à certifier (ou le dernier, si tout est certifié). La liste suit l'acte du niveau ouvert.
- **Le pied de la liste** : « Ta progression », avec Exporter et Importer (ADR 0017), puis le choix de la langue. L'import vérifie le fichier avant tout changement et ouvre une boîte de dialogue : ce que contient le fichier, ce que contient le navigateur, puis Annuler, Remplacer ou Fusionner (le choix par défaut). Un fichier refusé le dit, avec la raison, et rien ne change.
- Le flux montre le plan du pipeline avant le lancement et la relecture ensuite. Replier le Flux avance le rejeu à la fin et libère la place pour le code. Replier la parcelle masque à la fois la vue HD et le détail des tuiles. Ces choix durent jusqu’au rechargement. « Lancer » garde la place du code. « Agrandir le flux » donne la priorité au schéma et « Agrandir le code » rétablit la disposition initiale.
- **Le lint** tourne en direct ; **le lancement** se fait à la demande (Ctrl+Entrée).
- **La console**, accrochée sous l'éditeur comme le terminal d'un éditeur de code, sur fond sombre (demande du propriétaire, #136, amendement de l'ADR 0015). Le joueur règle sa hauteur avec une poignée, à la souris ou au clavier ; la hauteur est gardée dans le navigateur, et l'éditeur garde toujours quelques lignes.
- Le volet de droite comporte quatre onglets fixes. Les flèches gauche et droite, Début et Fin changent de vue au clavier. Chacun conserve sa position de lecture pendant la mission.
- **Mission** s’ouvre à chaque changement de niveau. Le briefing illustré donne accès à l’éditeur et aux critères. En revenant sur un niveau terminé, la certification reste visible et la mission suivante encore inachevée est accessible.
- **Parcelle** réunit le terrain, les mesures et les stocks. Sur une ligne de six plages, le numéro et le total se superposent verticalement si la largeur manque.
- **Aide** donne accès aux rubriques de documentation et aux indices déjà ouverts sans coût. La demande explicite d’un indice supplémentaire ouvre cet onglet et place le focus sur l’indice.
- **Résultats** est consultable avant le premier essai et sélectionné à chaque lancement. En cas d’erreur de compilation, le diagnostic mène au code et les critères restent en attente. Après modification, la console identifie le dernier lancement et le nouveau brouillon reste à vérifier. Quand l’ordre est libre, deux lignes dont le libellé avant les deux-points est unique de part et d’autre sont affichées ensemble sans modifier la règle de réussite.
- **Sortie attendue**, dans Résultats sous le score éventuel : les lignes que le niveau attend, avec leur source (console ou `view`) et leur ordre. Après un lancement, chaque ligne est juste ou fausse ; sous une ligne fausse, la ligne obtenue, avec le premier caractère qui diffère souligné. Le joueur compare sans aller d'un panneau à l'autre (retour du premier essai, 2026-12-11). Le panneau **Vérifications** précise les critères de démarche et de fin du lancement. Les deux panneaux gardent leur compteur visible lorsqu’on les replie.
- **Solution · 0 pt** remplace le contenu de `main.nf` et lance les vérifications en un clic. Le joueur peut avancer dès la réussite. Le niveau rapporte alors zéro point, y compris après réinitialisation du code. Un record antérieur reste acquis (ADR 0017).
- **Les indices** viennent à la demande, un par un, et chacun réduit le score de progression locale (voir section 7). Un indice payé se replie et se rouvre sans rien coûter de plus : celui qu'on vient de payer s'ouvre déplié, tous sont repliés quand on revient sur le niveau (#136).
- **Le flux** se rejoue depuis la trace du simulateur : lecture, pause, pas à pas, rejouer, et une horloge simulée. À graine égale, le même rejeu. Quand la graine peut changer le lancement (une station lit plusieurs channels, ou un channel est lu deux fois), « Autre graine » relance avec la suivante ; la graine retombe à 0 à chaque niveau, et la réussite garde celle du lancement.
- **Survol ou focus clavier** sur une puce ou un jeton : son détail (16 cases de pollution, jusqu’à 5 unités par case, et les valeurs exactes). Sur un bidon : la liste de ses jetons, et pour un jeton refusé, la partie de la règle qu'il enfreint.
- **Une couleur d'action** (le vert de Lancer et des tuiles traitées). Les lignes du flux sont neutres ou tirées de la teinte de l'acte. Les couleurs des polluants servent aux barres et aux cases, et chaque polluant a aussi un motif.
- **Les nombres** sont en chiffres tabulaires. La police à chasse fixe est réservée au code, aux identifiants et aux données.

## 7. Contraintes et décisions ouvertes

**Contraintes :**
- ordinateur seulement (pas de tablette ni de téléphone). Sous 1100px de large, un avis le dit, et propose de continuer quand même, car un zoom à 200 % réduit aussi la largeur (WCAG 1.4.4) ;
- Svelte 5 et SVG (ADR 0003), simulateur dans un Web Worker ;
- WCAG 2.2 AA :
  - clavier complet, y compris sur les puces et les jetons ;
  - « animations réduites » : le flux démarre en pause et avance pas à pas ;
  - la console reste l'équivalent textuel du flux, annoncée aux lecteurs d'écran ;
- tous les textes en français et en anglais.

**À décider plus tard, à ne pas inventer pendant la construction :**
- **La trace d'exécution du simulateur** (ADR à écrire, étape 1c) : jetons par arête, tâches avec poste et horaires, attentes de `join`. Le flux ne montre que ce que la trace contient.
- **La pénalité des indices** : elle ne peut porter que sur le score de progression locale, puisque le classement ne voit pas les indices (ADR à écrire, étape 1c, avec la progression locale).
- **Les règles des bidons** : décidées par l'ADR 0018 (vérification `drum` sur l'index d'une sortie de workflow).
- **Hors v1** — Vue agrégée de l’ordonnanceur et du cloud.
- **Les signes non dessinés** dans la maquette : `map` (un rond qui devient carré), le tuple (des segments accrochés) et la fiche (une étiquette percée) sont dessinés depuis l'étape 4b. `groupTuple`, `combine`, `collect` et le channel de valeur viendront avec leurs opérateurs. Tous sont fixés dans `DESIGN.md`.
- **Les motifs par polluant**, obligatoires pour l'accessibilité : fixés dans `DESIGN.md`.

## La maquette

[`maquettes/ecran-flux.html`](maquettes/ecran-flux.html) rejoue un pipeline d'exemple : `fromPath`, `filter`, `join` avec le cadastre, `branch`, puis `SEPARATE` (3 postes), `view`, et trois bidons (`sorted.other`, `SEPARATE.out.treated`, `SEPARATE.out.sludge`). Elle mélange des concepts des actes 3 et 4 pour tout montrer d'un coup ; ce n'est pas un niveau. Ses données sont inventées et son animation est écrite à la main, sans le simulateur. Ajouter `#t=11` à l'adresse la fige à 11 s.
