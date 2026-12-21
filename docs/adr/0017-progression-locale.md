# 0017 — Progression locale, export, pénalité des indices

- Statut : accepté
- Date : 2026-12-09

## Contexte

Le jeu navigateur est 100 % statique (ADR 0001) : pas de compte, pas de serveur. La progression du joueur doit donc vivre dans son navigateur et pouvoir en sortir (changer de machine, sauvegarder).

Le mode local a déjà un format : `.zeroemit/state.json` (`packages/cli/src/state.ts`, `format: 1`). Les exercices y sont rangés par clé `<pack>/<id du niveau>`, avec `done` et `hints` (le nombre d'indices montrés).

Pendant le `shape` (étape 1b), l'utilisateur a décidé que les indices viennent à la demande, un par un, et que chacun réduit le score final. Or le classement (ADR 0008) ne connaît que la solution rejouée par la GitHub Action. Il ne peut pas savoir combien d'indices un joueur a lus.

## Décision

### Ce qu'on garde, par niveau

La clé est la même que dans la CLI : `<pack>/<id du niveau>`.

| Champ | Sens |
| --- | --- |
| `done` | Niveau réussi, au moins une fois |
| `hints` | Nombre d'indices montrés (0 à 3) : ne redescend jamais, même après une remise à zéro du code |
| `solutionUsed` | Facultatif. Vrai dès que le joueur a demandé la solution de ce niveau |
| `draft` | Le code en cours |
| `best` | Le code de la meilleure réussite, avec ses scores locaux et la graine |
| `seenStory` | Le briefing et la suite de l'histoire déjà lus |

S'y ajoutent, pour tout le jeu : la langue, les packs chargés et l'acte en cours. Un seul objet JSON, versionné (`format: 1`).

### Où

- Dans le **`localStorage`**, sous une seule clé versionnée (`zeroemit:progress:v1`). Le volume est de quelques centaines de Ko au plus, même avec le code de tous les niveaux. L'accès synchrone simplifie le démarrage.
- On écrit à chaque réussite, à chaque indice et (avec un délai) pendant la frappe.
- Si deux onglets sont ouverts, l'événement `storage` recharge l'autre. Le dernier qui écrit gagne, niveau par niveau.

### Export et import

- **Export** : un fichier `zeroemit-progression.json` (le même objet, plus la date et la version du jeu).
- **Import** :
  - le fichier est validé (format, clés connues) avant tout changement ;
  - deux choix : **remplacer** tout, ou **fusionner** ;
  - la fusion garde, niveau par niveau, `done` s'il est vrai d'un côté, le `hints` le plus grand et le `best` le meilleur. Le `draft` est celui du fichier le plus récent ;
  - un fichier d'un format plus récent que le jeu est refusé, avec un message.
- **Un seul format** pour le navigateur et la CLI. Le type et la validation vont dans un paquet sans Node ni DOM (`packages/levels`), et la CLI le reprend. Un joueur peut ainsi passer du navigateur (actes 1 à 5) au mode local (actes 6 et 7) avec une seule progression. La commande d'import dans la CLI viendra quand on en aura besoin.

### La pénalité des indices

- **Elle ne porte que sur le score local** : celui qu'affichent l'écran de réussite et l'écran de campagne. Chaque indice montré dans un niveau retire un pourcentage de son score local. Le barème (−5 %, −10 %, −20 % pour commencer) est de l'équilibrage, réglable sans ADR.
- **Le classement n'en tient pas compte**, et le dit :
  - la GitHub Action rejoue la solution, rien d'autre (ADR 0008) ;
  - le nombre d'indices est déclaré par le joueur ; il n'est ni vérifiable ni envoyé.
- La pénalité est **annoncée avant** de montrer l'indice (« Indice 1/3 · −5 % »), jamais découverte après.
- Remettre le code à zéro ne remet pas les indices à zéro. Seule une remise à zéro explicite de la progression du niveau le fait, et elle est confirmée.

### Solution de référence (ajout du 21 décembre 2026)

Le joueur peut remplir l’éditeur avec la solution de référence. Le bouton indique le coût avant son utilisation. Le simulateur vérifie le code comme pour toute autre tentative. Une réussite débloque la suite avec **0/100** pour cette tentative et les suivantes sur ce niveau. Un meilleur score acquis auparavant est conservé. Les autres niveaux gardent leur barème.

La demande est enregistrée avec le brouillon. Une modification du code ou le retour au code de départ conserve cette information. La fusion de deux sauvegardes conserve `solutionUsed` si l’une des deux le porte. Les sauvegardes anciennes restent lisibles. Un ancien lecteur strict peut refuser un export contenant ce champ.

## Conséquences

- Aucun serveur, aucune donnée qui quitte le poste du joueur sans qu'il exporte lui-même.
- Vider les données du navigateur efface la progression. L'écran de campagne rappelle l'export, sans insister.
- Le format de la CLI passe dans un paquet commun. Le format 1 ne change pas (les champs ajoutés sont optionnels), et un `state.json` existant reste valable.
- Un joueur peut modifier son fichier pour effacer ses indices. C'est sans enjeu : le score local n'est qu'à lui.

## Options écartées

- **IndexedDB** : asynchrone et plus lourd à manipuler, pour un volume qui tient dans le `localStorage`. On y passera si le volume l'exige, par exemple avec des traces enregistrées.
- **Compter les indices dans le classement** : invérifiable, donc contraire à l'ADR 0008 (« jamais de confiance au score envoyé par le joueur »).
- **Bloquer la pénalité côté serveur** : il n'y a pas de serveur.
- **Un compte GitHub pour synchroniser la progression** : du travail en plus, et des données personnelles, sans besoin réel à ce stade.

## Complément (2026-12-11, jalon 2, étape 7a)

- Pour savoir quel côté d'un import est **le plus récent**, l'objet garde la date de sa dernière écriture dans le navigateur : champ facultatif `saved` (ISO 8601). Le format reste le 1 ; la CLI ne l'écrit pas, et un côté sans date compte comme le plus ancien.
- Le fichier exporté contient aussi `exported` (la date de l'export) et `game` (la version du jeu). La boîte d'import montre la date d'export.
- `mergeImported`, `exportProgress` et `certifiedCount` rejoignent `packages/levels/src/progress.ts`, sans Node ni DOM.

