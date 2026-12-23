# Zero Emit

Sous le pont où tu jouais avec Rachel, les bénévoles ramassent le plastique à la main. Le tamis est à l’arrêt et le drone de nettoyage attend au quai. Rachel te reconnaît. « Tu codes toujours ? »

Tu développes des logiciels, mais tu n’as jamais utilisé Nextflow. Pour aider ton amie à nettoyer la vallée de votre enfance, tu vas apprendre à réparer les scripts de l’association. Le premier écrit un message que le chauffeur du camion est incapable de lire.

**Zero Emit est un jeu pour apprendre Nextflow**, en français et en anglais. Tu écris le code, tu le lances et tu suis les relevés dans la vue des flux. La carte et la console te montrent ce que ton programme a changé. Tu peux commencer sans connaître Nextflow ni la biologie.

## Jouer dans le navigateur

[Jouer sur GitHub Pages](https://chrstphdm.github.io/zeroemit/) sur ordinateur, dans une fenêtre d’au moins 1 100 pixels de large. Cette adresse suit la branche `main`. Les travaux en cours peuvent différer de la version en ligne. Pour comparer deux versions, regarde le numéro et le début du commit près de **FR / EN**.

Cette branche de développement propose les actes 1 à 5 et les missions 8.1 à 8.5 dans le navigateur. Les profils SLURM utilisent une file simulée, sans accès à un centre de calcul. Le simulateur exécute le [sous-ensemble de Nextflow pris en charge](docs/04-simulateur.md). Les actes 6 et 7 et les missions 10.1 et 10.3 se jouent en local avec Nextflow. La [feuille de route](docs/09-roadmap.md) décrit les étapes restantes, dont le classement public.

- Ouvre **Carte** pour retrouver ton itinéraire et ferme-la avec **Échap**. Sur les tuiles, la molette fait défiler la colonne et **Alt + molette** zoome.
- Quand une mission propose un relevé, ouvre le menu **main.nf** au-dessus du code. Choisis un fichier pour le lire, puis **main.nf** pour reprendre ton brouillon. En 5.6, compare les ordres du laboratoire aux reçus de la station. **Texte brut** montre les fichiers de chaque tâche.
- Si tu bloques, ouvre un indice. **Solution · 0 pt** remplit l’éditeur et lance le code en un clic. Le niveau aidé reste à zéro point sans effacer un meilleur score antérieur.
- Le navigateur garde ta progression sur ce site. Utilise **Exporter** puis **Importer** pour changer de navigateur ou passer de la version en ligne à une version locale.

## Lancer cette version depuis le dépôt

Il te faut Git, [Node.js 24](.nvmrc) et [pnpm 12.26.0](package.json). Depuis la racine du dépôt, lance ces commandes puis ouvre l’adresse indiquée par Vite.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm --filter @zeroemit/game preview
```

Pour modifier le jeu, utilise ensuite `pnpm --filter @zeroemit/game dev`. Pour héberger la version compilée, sers le contenu de `packages/game/dist/` avec un serveur HTTP, à la racine du site ou dans un sous-dossier. Le mode hors ligne de la version compilée nécessite HTTPS ou `localhost` et un premier chargement connecté. Le [guide de livraison](docs/RELEASING.md) décrit la préparation d’une archive redistribuable.

## Passer aux exercices avec Nextflow

Ouvre le dépôt dans GitHub Codespaces ou avec Dev Containers dans VS Code. Le [conteneur de développement](.devcontainer/devcontainer.json) prépare Node, pnpm, Java 21, [Nextflow](.nextflow-version), [nf-test 0.9.5](.devcontainer/install-nextflow.sh) et [Apptainer 1.6.1](.devcontainer/install-apptainer.sh) pour les deux exercices en conteneur. Si tu installes ces outils toi-même, utilise les mêmes versions. Après l’installation des dépendances et `pnpm build`, ouvre un terminal Bash ou Zsh à la racine du dépôt.

```sh
ZE="$PWD/packages/cli/dist/main.js"
node "$ZE" doctor
node "$ZE" init ../zeroemit-exercises
cd ../zeroemit-exercises
node "$ZE" list
node "$ZE" watch
```

Choisis un dossier d’exercices vide ou à créer. Lis le README du premier exercice indiqué par `init`. Modifie le fichier de l’exercice et enregistre-le pour lancer les vérifications. **Ctrl+C** arrête la surveillance. Dans le même terminal, `node "$ZE" watch --once` vérifie une seule fois et `node "$ZE" hint` donne un indice. La progression locale reste dans `.zeroemit/state.json` dans le dossier d’exercices, indépendamment de celle du navigateur.

### Reprendre un dossier existant

Après avoir recompilé le jeu, retourne dans ton dossier d’exercices et lance `node "$ZE" sync` avec le chemin de la CLI défini plus haut. La commande ajoute les missions manquantes sans réécrire celles que tu as déjà commencées. Elle conserve tes indices et tes résultats. Arrête la surveillance avant de synchroniser.

Pour travailler directement sur une mission, place-toi dans son sous-dossier et lance `node "$ZE" watch`. Voici quelques exemples depuis la racine des exercices.

| Mission | Dossier | Matériel |
| --- | --- | --- |
| 6.6 · La version de Charles | `zeroemit/06-06-pinned-readings` | Un clone du jeu pour sélectionner la révision Git ou la copie fournie pour travailler hors ligne |
| 6.7 · Cinq unités d’écart | `zeroemit/06-07-probe-calibration` | Nextflow, nf-test et awk. Une table TSV pour les deux sondes |
| 7.1 · Même fichier, deux résultats | `zeroemit/07-01-sealed-kit` | Linux et Apptainer. Premier accès réseau pour construire le kit |
| 7.2 · Les fûts de la zone G | `zeroemit/07-02-missing-in-the-kit` | Même kit, deux stations |
| 10.1 · Les deux ruisseaux | `zeroemit/10-01-trace-the-source` | Nextflow et nf-test. La station s’exécute en local sans conteneur |
| 10.3 · À la prochaine pluie | `zeroemit/10-03-zero-emit` | Nextflow et nf-test. Le drone fournit des relevés synthétiques sans conteneur |

En 6.6, `nextflow list` te permet de retrouver les projets Git du [cache de Nextflow](https://docs.seqera.io/nextflow/cli). Le lancement direct du fichier fourni reste disponible hors ligne.

En 6.7, ouvre `assets/calibration.tsv` dans le dossier du niveau, puis compare les colonnes de `map/round/F01.tsv`. Ici, `assets/` est simplement le nom choisi par l’association pour les ressources livrées avec le pipeline. Le cache Git de 6.6 peut rester vide. Lance `node "$ZE" watch` depuis le dossier de la mission pour reproduire la panne.

Pour 7.1 et 7.2, utilise une machine Linux, ou une VM Linux sur Mac. Lance la CLI et Nextflow dans ce même environnement. Le premier `watch` construit le kit dans `~/.cache/zeroemit/zeroemit-stations-1.sif`. Si ton hébergeur bloque les espaces de noms utilisateur, consulte le [guide du mode local](docs/05-mode-local.md#kit-apptainer). Les autres exercices fonctionnent sans Apptainer.

Si tu as déjà des exercices de la version Docker, `sync` préserve tes fichiers. Pour comparer les versions sans perdre tes modifications, lance `node "$ZE" init ../zeroemit-apptainer` depuis la racine du dépôt et travaille dans ce nouveau dossier.

Après 7.5, retourne au centre régional dans le navigateur. Tu peux aussi rejoindre l’acte 8 directement depuis la fin de l’acte 5.

Après la mission 8.5, reprends la CLI avec le dossier de 10.1 puis celui de 10.3. La numérotation réserve l’acte 9 et la mission 10.2 aux futurs exercices cloud. Pour lire les consignes en français dès la création, utilise `ZEROEMIT_LANG=fr node "$ZE" init ../zeroemit-exercises`.

Les [revues de campagne](docs/revues/campagne/README.md) contiennent la résolution de l’enquête.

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
