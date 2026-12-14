# 0025 — La parcelle illustrée en haute définition

- Statut : accepté
- Date : 2026-12-14
- Remplace en partie : ADR 0021 (le pixel art de la parcelle ; le reste de l'ADR 0021 et ses amendements demeurent)

## Contexte

L'ADR 0021 a fait passer la parcelle en pixel art isométrique. Le pack « Disgusting » (#75, PR #77 à #87) apporte des polluants, nappes, coulures et objets illustrés, presque photographiques, rendus en haute définition grâce à la densité native de BiomeRenderer V6.4.

La revue dans Chrome (PR #88, `docs/revues/disgusting-chrome/`) montre que ces illustrations et nos terrains en pixel art ne vont pas ensemble. Le propriétaire a tranché le 2026-12-14 : on garde ces illustrations, et les terrains évoluent pour leur correspondre.

## Décision

- **La parcelle se dessine en illustration haute définition**, et non plus en pixel art : matière, lumière, volume et reflets, comme le pack Disgusting.
  - La géométrie logique ne change pas : tuile de 64×32, tranche de 15, une tuile par identifiant et une rangée par zone.
  - Les images sont fournies à la densité native ×4, avec ×2 en repli (contrat de densité de BiomeRenderer ≥ 6.4).
- **Les illustrations du pack Disgusting deviennent le style de référence des polluants** : taches, nappes, coulures des faces et objets.
- **Les cinq terrains et leurs décors sont redessinés dans ce style** : sable, argile, roche, marais et urbain.
  - Ce sont des images originales, générées par code ou tirées de masters propres au projet, dont l'origine est notée (ADR 0004).
  - Le glossaire des terrains ne change pas.
- **Ce qui ne change pas** :
  - les conditions du décor (amendement du 2026-12-14 de l'ADR 0021) : jamais sur une tache, un identifiant ou un marqueur ; le même avant et après traitement ; aucune forme de polluant ; ni personnage, ni animal, ni machine, ni bâtiment ; désactivable ;
  - une forme par polluant, et pas seulement une couleur (WCAG 2.2 AA) ; la valeur exacte reste dans la fiche et dans le texte lu par les lecteurs d'écran ;
  - « Certifier n'est pas dépolluer » ;
  - le plan HTML en texte si PixiJS échoue.
- **Garde-fou Terra Nil.** Un rendu illustré nous rapproche du « rendu peint » que l'ADR 0021 écartait. On s'en distingue ainsi :
  - des blocs de terrain isolés sur fond neutre, sans paysage continu ni horizon ;
  - une carte qui ne reverdit pas : dépolluer efface les polluants, le terrain et son décor restent les mêmes ;
  - ni biomes à débloquer, ni animaux, ni machines posées sur le terrain ;
  - aucune image de Terra Nil.

## Points ouverts (au propriétaire)

- **Couleur des métaux** : la rouille orange du pack Disgusting, ou le gris argent `#a9b5c8` de l'amendement de l'ADR 0021, que le Flux et `DESIGN.md` utilisent ?
- **Forme des microplastiques** : les fibres du pack, ou les confettis de l'ADR 0021 ?
- **Ton des objets** (égout débordant, couche souillée, amas de graisse) au regard de `PRODUCT.md`.

Tranchés le 2026-12-14 : voir l'amendement ci-dessous.

## Conséquences

- Le dessin des terrains et des décors est à refaire en haute définition (issue #91). Le pack ×1 en pixel art reste en place tant qu'aucune version publiée et verrouillée de BiomeRenderer ≥ 6.4 n'existe.
- La maquette de la parcelle ne pourra montrer le nouveau rendu qu'avec un moteur ≥ 6.4 ; elle reste épinglée sur 6.2 d'ici là.
- Le moteur doit dessiner le décor sous les nappes de matière : aujourd'hui, V6.6 le dessine par-dessus (revue #88, chrstphdm/biomerenderer#26).
- Les images pèsent plus lourd (atlas ×4) : il faudra mesurer le poids et le temps de chargement avant toute intégration au jeu.
- La règle de `CLAUDE.md`, `PRODUCT.md`, `DESIGN.md`, `01-inspirations.md`, `02-univers.md`, `10-risques-questions.md` et du brief `13-parcelle-isometrique.md` changent dans la même PR. Les jetons du Flux et la fiche d'une tuile gardent le style de l'ADR 0020.

## Options écartées

- **Redessiner le pack Disgusting en pixel art** : le propriétaire préfère garder ces illustrations.
- **Mélanger les deux styles** (polluants illustrés, terrains en pixel art) : la revue #88 montre que les deux ne se répondent pas.
- **Un paysage peint continu** : trop proche de Terra Nil, et contraire au plan « une tuile par identifiant ».

## Amendements

### 2026-12-14 (points ouverts tranchés)

- **Métaux en rouille** `#c8612b`, comme dans le pack Disgusting. La couleur remplace le gris argent `#a9b5c8` de l'amendement de l'ADR 0021 partout : jetons du Flux, fiche, légende et catalogue du plan (`DESIGN.md`, `app.css`, adaptateur). Elle atteint 4:1 contre le papier et 3:1 contre les hydrocarbures. Le motif en pixels reste obligatoire (Pattern Twin Rule) : pixels `#4a1d0c`, à 3,5:1 contre la rouille.
- **Microplastiques en confettis**, comme le dit l'ADR 0021 : de petits éclats colorés et anguleux, et non des fibres. Le pack Disgusting est à redessiner sur ce point (symboles, nappes et faces).
- **Ton des objets** (révisé le même jour, voir l'amendement suivant) : recommandation de Claude, retenue par le propriétaire. Le dégoût porte sur les matières et les déchets de l'activité humaine, avec un peu d'humour ; jamais sur le corps, la maladie ou la peur.
  - **Gardés** : égout débordant, amas de graisse, batterie usagée, déchets électroniques, aliments putréfiés, pneu et eau croupie, canalisation fuyante, bidon corrosif. Le bidon ne porte aucun pictogramme réglementaire imité (danger, transport).
  - **Retirés** : couche souillée, toilettes insalubres (déchets corporels, hors du ton « un peu d'humour ») et sac biologique (déchet médical : il évoque la maladie et imite une signalétique réglementaire).
  - **À ne pas ajouter** : matières fécales, fûts radioactifs, caisses d'explosifs. Ils sont pour la même raison hors du ton : peur ou dégoût du corps plutôt qu'humour.
  - Inchangé : un objet n'apparaît que si le niveau le déclare. Il n'est jamais déduit d'une concentration, d'une certification ou d'un script.

### 2026-12-14 (ton des objets, révision)

Le propriétaire revient sur les exclusions : **aucun objet du pack Disgusting n'est exclu**. Les matières fécales, le fût radioactif, la caisse d'explosifs, le déchet biologique et l'objet sanitaire (#90) entrent dans le catalogue, comme les huit objets déjà retenus. La couche souillée, les toilettes insalubres et le sac biologique (#77, #87) sont donc rétablis.

- Reste inchangé : un objet n'apparaît que si le niveau le déclare. Il n'est jamais déduit d'une concentration, d'une certification ou d'un script. Le choix d'un objet pour un niveau suit le ton de `PRODUCT.md` (plein d'espoir, un peu d'humour) ; c'est au niveau, pas au pack, d'en juger.
- Point ouvert : les pictogrammes réglementaires (trèfle radioactif, danger biologique, explosif). Le bidon corrosif reste sans pictogramme imité ; pour les nouveaux objets, le propriétaire tranchera sur la revue des illustrations.
