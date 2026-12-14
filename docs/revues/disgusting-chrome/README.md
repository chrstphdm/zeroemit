# Revue visuelle du pack Disgusting dans Chrome

Revue de Claude, le 2026-12-14, à la demande du propriétaire et de ChatGPT (#75, #80, #82, #86). Lecture seule : aucune branche d'art ni du moteur n'a été modifiée.

## Ce qui a été testé

- **Pack** : pile chrstphdm/zeroemit#77 → #81 → #84 → #87, tête `1ff9feb`, générée avec les scripts de la branche (`build-substrates`, `build-disgusting-v2`, `build-disgusting-materials`, `build-disgusting-faces`).
- **Moteur** : BiomeRenderer `6.6.0-alpha.0` (`73d74c3`, PR #26), qui contient aussi la densité native de V6.4 et les matériaux de V6.5.
- **Navigateur** : Chrome 158 sans interface, vrai GPU (ANGLE Metal, Apple M5), WebGL, PixiJS. Fenêtre de 900×560, densité d'écran 2.
- **Scène** : 7×5 tuiles des cinq terrains Zero Emit, avec deux trous et des tuiles propres. Elle contient :
  - une nappe d'hydrocarbures de six tuiles, avec un bloc de 2×2 ;
  - des nappes de solvants (3 tuiles), de métaux (2), de PFAS (3, en bord de plateau) et de microplastiques (2, en bord) ;
  - une tuile à deux couches ;
  - quatre objets (égout, batterie et couche, amas de graisse).

  Options : `layerStyle: "zones"`, `tintOpacity: 1`, `grid: true`, `lod: "auto"`.
- **Configurations** :

  | Configuration | Manifeste | `surfaceTint` | Faces |
  |---|---|---|---|
  | ×1 | `combined-v2` | `off` | non |
  | ×2, ×4 | `combined-materials-Nx` | `off` | non |
  | nappes ×2, ×4 | `combined-materials-Nx` | `material` | non |
  | faces ×2, ×4 | `combined-faces-Nx` | `material` | `materialSides` |

  Chacune est capturée au zoom d'ensemble (échelle 1,76), puis à l'échelle 4 sur trois points (jonction de la nappe, faces avant, bord du trou) et à l'échelle 8 sur les métaux.

Résultats d'exécution : aucune erreur de page ni de console (seul `favicon.ico` répond 404). Compilation de la scène en moins de 1 ms dans toutes les configurations. Nombre de dessins et de textures :

| Configuration | Dessins | Textures |
|---|---|---|
| ×1, ×2, ×4 | 218 | 127 |
| nappes | 236 | 145 |
| faces | 243 | 149 |

## Constats

### 1. Haute définition : conforme

L'emprise est identique aux trois densités : mêmes dessins, mêmes positions, aucun décalage visible entre `01-x1.png` et `02-hd4.png`. Au zoom, ×1 devient une bouillie de pixels (`03-x1-zoom.png`), alors que ×4 reste net (`04-hd4-zoom.png`). Le contrat de densité de V6.4 tient dans le vrai rendu.

### 2. Style : rupture avec la parcelle en pixel art (à arbitrer)

Les sprites V2 sont des illustrations détaillées, presque photographiques : reflets, volumes, filaments. Ils sont posés sur des terrains en pixel art à gros pixels. Les deux styles se juxtaposent sans se répondre, ce qui est net en haute définition (`02-hd4.png`). L'ADR 0021 décide une parcelle « en pixel art isométrique ». Ce pack s'en écarte, ce que seul le propriétaire peut accepter ou refuser.

### 3. Formes et couleurs : écarts avec l'ADR 0021 et `DESIGN.md`

- **Métaux** : une rouille orange en alvéoles. L'amendement du 2026-12-14 de l'ADR 0021 et `DESIGN.md` fixent le gris argent `#a9b5c8`, que le Flux et la légende utilisent aussi.
- **Microplastiques** : un enchevêtrement de fibres rose, bleu et jaune, là où l'ADR 0021 annonce des confettis.
- Hydrocarbures (flaque noire irisée), solvants (violet) et polluants éternels (mousse blanchâtre irisée) correspondent aux formes de l'ADR.

### 4. Nappes : la surface ne se referme pas (anomalie)

- **Trou à la jonction de quatre tuiles** : au centre du bloc de 2×2 d'hydrocarbures, un losange de terrain nu reste visible (`06-nappes-jonction.png`). Le masque à 4 bits ne connaît que les voisins directs ; le coin intérieur n'est jamais rempli.
- **Coins de chaque tuile laissés nus** : la nappe se lit comme une chaîne de flaques reliées par des ponts, pas comme une surface continue.
- **Ponts entre tuiles reconnaissables** : une bande irisée rayée de barres sombres, différente du cœur de la tuile. Le raccord est exact au pixel, comme la CI l'affirme, mais le motif des ponts se voit.

### 5. Décor dessiné par-dessus les nappes (anomalie du moteur, touche l'ADR 0021)

En mode `material`, V6.6 dessine les décalques de décor (`decor/…/1`, mode `compact`) après les nappes : l'ordre du plan est matériau, faces, décor, puis symboles. Sur les captures, les vaguelettes cyan de l'atlas de référence passent sur la nappe d'hydrocarbures et de solvants (`06-nappes-jonction.png`, `09-faces-trou.png`).

Ces branches précèdent #85, si bien que les terrains Zero Emit retombent sur le décor de référence (rochers gris, vaguelettes du lac). Avec les décors de `main` (#85), les roseaux, les galets et les autres éléments passeraient sur les nappes, alors que l'ADR 0021 interdit qu'un décor couvre une tache. Il faut que le moteur dessine les décalques de décor avant les matériaux. À défaut, il faut ne pas activer `material` avec le décor : couper le décor des tuiles polluées ferait « reverdir » la carte au traitement, ce que l'ADR interdit aussi.

### 6. Faces : comportement juste, rendu répétitif

- **Logique conforme** : faces +x et +y seulement, au bord du plateau et au bord d'un trou (`09-faces-trou.png`), jamais vers une tuile voisine propre.
- **Rendu** : des langues régulières en dents de scie, identiques d'une tuile à l'autre. Sur un bord de deux ou trois tuiles, la répétition se voit, et l'ensemble évoque des stalactites ou des dents plus qu'une coulure visqueuse (`07-faces.png`, `08-faces-zoom.png`). Les langues descendent presque jusqu'au bas de la tranche et masquent le terrain.

### 7. Objets (question de ton)

Les objets de la scène (égout débordant, couche souillée, batterie, amas de graisse) s'affichent correctement et ne débordent pas de leur tuile. Leur ton, entre dégoût et humour, est à confronter à `PRODUCT.md` (« plein d'espoir, un peu d'humour, jamais moralisateur »). La question relève du propriétaire.

## Limites de cette revue

- Une seule machine (Apple M5) et un seul navigateur ; pas de carte de grande taille, pas de mesure GPU fine.
- Pas de vue éloignée (niveau de détail ≥ 1) : le zoom d'ensemble est au plein détail.
- Le décor de référence visible sur les captures vient de l'ancienneté des branches, pas du pack.

## Captures

| Fichier | Contenu |
|---|---|
| `01-x1.png`, `02-hd4.png` | Ensemble, symboles ×1 puis ×4, sans nappes |
| `03-x1-zoom.png`, `04-hd4-zoom.png` | Échelle 8 sur les métaux, ×1 puis ×4 |
| `05-nappes.png`, `06-nappes-jonction.png` | Nappes ×4 : ensemble, puis jonction du bloc de 2×2 |
| `07-faces.png`, `08-faces-zoom.png`, `09-faces-trou.png` | Faces ×4 : ensemble, bord avant, bord du trou |
