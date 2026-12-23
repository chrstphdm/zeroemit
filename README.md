# Zero Emit

Sous le pont où tu jouais avec Rachel, les bénévoles ramassent le plastique à la main. Le tamis est à l’arrêt et le drone de nettoyage attend au quai. Rachel te reconnaît. « Tu codes toujours ? »

Tu développes des logiciels, mais tu n’as jamais utilisé Nextflow. Pour aider ton amie à nettoyer la vallée de votre enfance, tu vas apprendre à réparer les scripts de l’association. Le premier écrit un message que le chauffeur du camion est incapable de lire.

**Zero Emit est un jeu pour apprendre Nextflow**, en français et en anglais. Tu écris le code, tu le lances et tu suis les relevés dans la vue des flux. La carte et la console te montrent ce que ton programme a changé. Tu peux commencer sans connaître Nextflow ni la biologie.

## Jouer dans le navigateur

[Jouer sur GitHub Pages](https://chrstphdm.github.io/zeroemit/) sur ordinateur, dans une fenêtre d’au moins 1 100 pixels de large. Le workflow de publication sur `main` choisit une révision précise du jeu. Les travaux en cours peuvent différer de la version en ligne. Pour comparer deux versions, regarde le numéro et le début du commit près de **FR / EN**.

Les **37 missions de la campagne** se jouent et se terminent dans le navigateur. Au moulin, le bouton **Niveau suivant** te conduit de 5.6 au centre régional en 8.1. Après 8.5, tu peux relire l’épilogue en rouvrant la mission. Les actes 6, 7, 9 et 10 sont en chantier. Tu peux conserver ta sauvegarde.

Tu n’as besoin d’aucun terminal ni compte cloud pour jouer. Au centre, tu relies les fichiers du drone aux résultats du labo. Les cinq missions se font dans `main.nf`, avec le [simulateur](docs/04-simulateur.md) du jeu. Si tu as joué à l’ancienne version, [tes brouillons et tes scores sont conservés](docs/adr/0036-enquete-du-pont.md).

- Ouvre **Carte** pour retrouver ton itinéraire et ferme-la avec **Échap**. Sur les tuiles, la molette fait défiler la colonne et **Alt + molette** zoome.
- Quand une mission propose un relevé, ouvre le menu **main.nf** au-dessus du code. Choisis un fichier pour le lire, puis **main.nf** pour reprendre ton brouillon. En 5.6, compare les ordres du laboratoire aux reçus de la station. **Texte brut** montre les fichiers de chaque tâche.
- Si tu bloques, ouvre un indice. **Solution · 0 pt** remplit l’éditeur et lance le code en un clic. Le niveau aidé reste à zéro point sans effacer un meilleur score antérieur.
- En 4.8 et 5.5, ouvre **Bilan de la tournée** pour comparer tes résultats à trois stratégies de référence. Ton code reste dans le navigateur. Le [classement de démonstration](docs/11-classement.md) est réservé au développement.
- Le navigateur garde ta progression sur ce site. Utilise **Exporter** puis **Importer** pour changer de navigateur ou passer de la version en ligne à une version locale.

## Lancer cette version depuis le dépôt

Il te faut Git, [Node.js 24](.nvmrc) et [pnpm 12.26.0](package.json). Depuis la racine du dépôt, lance ces commandes puis ouvre l’adresse indiquée par Vite.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm --filter @zeroemit/game preview
```

Pour modifier le jeu, utilise ensuite `pnpm --filter @zeroemit/game dev`. Pour héberger la version compilée, sers le contenu de `packages/game/dist/` avec un serveur HTTP, à la racine du site ou dans un sous-dossier. Le mode hors ligne de la version compilée nécessite HTTPS ou `localhost` et un premier chargement connecté. Le [guide de livraison](docs/RELEASING.md) décrit la préparation d’une archive redistribuable.

## Ateliers en chantier

Les 14 exercices avec le vrai Nextflow restent dans le dépôt pour une version ultérieure. La [décision de périmètre](docs/adr/0035-campagne-navigateur.md) détaille les apprentissages concernés. Le [guide technique](docs/05-mode-local.md) reste disponible pour les contributeurs.

## Explorer et contribuer

| Pour… | Commencer par… |
| --- | --- |
| Comprendre le jeu | [Vision](docs/00-vision.md) · [Univers](docs/02-univers.md) · [Parcours pédagogique](docs/06-curriculum.md) |
| Signaler un problème ou proposer un niveau | [Contribuer](CONTRIBUTING.md) · [Format YAML](docs/07-format-niveau.md) · [Niveaux](levels/) |
| Explorer les moteurs | [Architecture](docs/03-architecture.md) · [Simulateur](packages/sim/) · [Mode local](docs/05-mode-local.md) · [Conformité](conformance/) |
| Suivre le projet | [Journal](docs/STATUS.md) · [Décisions](docs/adr/) · [Livraison](docs/RELEASING.md) · [Instructions pour les agents](AGENTS.md) |

Parmi nos [inspirations](docs/01-inspirations.md), Gitvana nous a donné l’idée des exercices courts, SQL Murder Mystery celle d’une enquête qui avance au fil des résultats et Rustlings celle des exercices vérifiés à chaque sauvegarde. SadServers inspire les diagnostics de panne et les jeux de Zachtronics, les défis d’optimisation.

## Licences et crédits

Le code, y compris les exemples, solutions Nextflow et tests nf-test, est sous [Apache-2.0](LICENSE). Les textes et données des niveaux et les illustrations du jeu relèvent de [CC BY 4.0](LICENSE-CONTENT), sauf mention particulière. Voir les [crédits et attributions](CREDITS.md) et les [notices](NOTICE) pour les contributions et ressources tierces.

Zero Emit est un projet indépendant, sans affiliation avec Seqera, l’éditeur de Nextflow.
