# 05 — Le mode local (`packages/cli`)

Le mode local fait jouer les actes 6, 7 et 10 (et le bonus réel de l'acte 8) avec le vrai Nextflow, dans l'esprit de rustlings : des exercices à compléter dans son éditeur, et une commande qui vérifie à chaque sauvegarde. Rien n'y est simulé.

## Déroulement pour le joueur

1. `zeroemit init` crée un dossier de travail avec un sous-dossier par exercice : le script à compléter, ses données, ses tests nf-test, un fichier d'état.
2. `zeroemit watch` surveille l'exercice en cours. À chaque sauvegarde : `nextflow lint`, puis `nextflow run`, puis les vérifications du niveau, puis `nf-test test` sur l'exercice (détails plus bas). Le résultat s'affiche dans le même style que le jeu navigateur.
3. Tests verts : l'exercice est validé, la commande affiche le texte d'histoire et passe au suivant.
4. Après une mise à jour des niveaux, `zeroemit sync` ajoute les nouveaux exercices au dossier existant.

## Dossier d'exercices (en place)

L’option `--pack <dossier>` est répétable lors de l’initialisation. Chaque [pack de niveaux](adr/0012-packs.md) est validé selon le [format de niveau](07-format-niveau.md).

- `zeroemit [--pack <dossier>]... init [dossier]` crée `zeroemit-exercises/` (ou le dossier donné, qui doit être absent ou vide). Il contient un sous-dossier par exercice local, `<pack>/<acte>-<ordre>-<id>` (par exemple `zeroemit/06-01-first-real-run/`) :
  - le code de départ ;
  - les fichiers du niveau ;
  - les tests nf-test ;
  - `bin/station` (lanceur shell et JS compilé dans `bin/.station/`, qui demande Node) ;
  - un `README.md` dans la langue du joueur.
- **Progression** : `.zeroemit/state.json` à la racine (`format`, `lang`, packs ajoutés, et pour chaque exercice `<pack>/<id>` : dossier, `done`, indices vus). Les commandes cherchent ce fichier dans le dossier courant puis dans ses parents. L'exercice en cours est le premier non terminé.
- `zeroemit hint` agit sur l'exercice du dossier courant, sinon sur l'exercice en cours : il montre l'indice suivant (trois au plus), puis répète le dernier.
- `zeroemit reset` réécrit le code de départ et les fichiers du niveau, sans toucher aux autres fichiers (`work/`, notes).
- `zeroemit list`, dans un dossier d'exercices, marque `✓` ce qui est terminé et `→` l'exercice en cours.
- Pas encore décidé : comment le paquet npm embarque `levels/`. Aujourd'hui la CLI lit le dossier du dépôt, ce qui suffit dans Codespaces.

## Récupérer les nouveaux exercices

Après une mise à jour, `zeroemit list` affiche le contenu des packs disponibles. Si ton dossier date d’avant l’acte 10, il peut afficher « Les deux ruisseaux » alors que l’exercice manque encore sur disque. Depuis le dossier d’exercices ou un de ses sous-dossiers, lance les commandes suivantes. Si tu utilises [la CLI depuis le dépôt](../README.md), remplace `zeroemit` par `node "$ZE"`.

```sh
zeroemit sync
zeroemit list
```

La commande ne prend aucun argument. Elle relit le pack du jeu et les packs choisis à l’initialisation, dans le même ordre. Chaque nouvel exercice prend sa place selon l’acte et le numéro du niveau. Son README reprend la langue du dossier. Les exercices déjà enregistrés conservent leurs fichiers, leur emplacement et leur progression, y compris les indices et les brouillons. Une seconde synchronisation sans changement ne réécrit rien.

Si le chemin prévu est occupé, même par un dossier vide ou un lien symbolique, la synchronisation s’arrête avant d’installer les nouveaux exercices. Vérifie le chemin indiqué et conserve tes fichiers personnels. Pour restaurer le code de départ d’un exercice déjà enregistré, `zeroemit reset` reste une commande distincte qui **écrase les modifications de cet exercice**.

## `zeroemit watch` (en place)

- Agit sur l'exercice du dossier courant, sinon sur l'exercice en cours.
- **Un cycle** enchaîne quatre étapes, plus une cinquième pour certains niveaux, et s'arrête à la première qui échoue, avec un message dans la langue du joueur :
  1. `nextflow lint` : erreurs avec `fichier:ligne:colonne`. Les avertissements sont affichés sans bloquer.
  2. `nextflow -q run main.nf` : en cas d'échec, le message complet de Nextflow (dont « Command error » et le dossier `work/`).
  3. Les `checks` du niveau, sur la sortie standard.
  4. `nf-test test` : sa sortie en cas d'échec, sans les codes de couleur que nf-test écrit toujours.
  5. Pour chaque vérification `catches_fault` (ADR 0014) : `nf-test test` relancé avec `ZEROEMIT_FAULTY_STATION=<station>`. Les tests doivent alors échouer ; s'ils passent, le message explique qu'ils ne certifient rien.
- **Image des stations** : pour un exercice `environment.station: container`, `watch` construit d'abord l'image si elle manque (ADR 0034).
- **Relance** : un nouveau cycle part à chaque sauvegarde dans le dossier de l'exercice, après 300 ms sans autre modification. Les fichiers écrits par les outils (`work/`, fichiers et dossiers cachés, `bin/`) ne déclenchent rien.
- **Réussite** : l'exercice est marqué terminé dans `.zeroemit/state.json`, la commande indique l'exercice suivant et s'arrête.
- `zeroemit watch --once` fait un seul cycle et rend le code 0 si l'exercice passe, 1 sinon.
- `-q` cache le journal de Nextflow (en-tête, une ligne par process) pour que les `checks` ne voient que la sortie du pipeline. Pour lire le journal, le joueur lance `nextflow run main.nf` lui-même : à reprendre dans le texte du niveau 6.2 (explorer `work/`, `nextflow log`).

## Vérifications

- Les vérifications sont des tests nf-test fournis avec l'exercice : sorties de process, relevés publiés, état final de la carte, nombre de tâches, snapshots.
- Le joueur voit ces tests : il apprend nf-test en les lisant. L'acte 7 lui fait ensuite écrire les siens.
- Les champs `checks:` communs au navigateur (lignes de `view`, fichiers publiés) sont aussi évalués par la CLI à partir de la sortie réelle.

## Environnement

- **Installation de Nextflow et nf-test** : `.devcontainer/install-nextflow.sh` (versions épinglées), partagé par le devcontainer et le job de CI `real-nextflow`.
- **Devcontainer**. Le script de création installe Java, Nextflow, nf-test, Node, pnpm et Apptainer. Seuls les exercices 7.1 et 7.2 utilisent l’image des stations.
- **Vérifier l'environnement** : `bash .devcontainer/check.sh` compare les outils installés aux versions épinglées (`.nextflow-version`, `.nvmrc`, `packageManager`) ; il tourne aussi à chaque démarrage du conteneur.
- **Sans devcontainer** : `zeroemit doctor` liste ce qui manque et comment l'installer. Il vérifie :
  - Java de 17 à 26 ;
  - Nextflow à la version épinglée (sinon il conseille `NXF_VER`) ;
  - nf-test (avertissement si sa version diffère de celle du devcontainer) ;
  - Node 24 ou plus récent, pour les stations ;
  - Apptainer et son image SIF pour 7.1 et 7.2 uniquement. Leur absence produit un avertissement.

  Il rend le code 1 s'il manque un outil indispensable. Les versions attendues sont copiées dans `packages/cli/src/versions.ts`, car la CLI tourne hors du dépôt ; un test vérifie qu'elles restent égales aux épinglages du dépôt.

## Kit Apptainer

Sous Ubuntu 24.04, le [script d’installation](../.devcontainer/install-apptainer.sh) utilise le paquet Apptainer 1.6.1 sans setuid pour AMD64 ou ARM64. Il vérifie son empreinte avant installation. Sur macOS, placer le dépôt et les outils dans une même VM Linux. Exécuter `zeroemit doctor` et `zeroemit watch` dans cet environnement.

La construction du kit demande les espaces de noms utilisateur et des plages de sous-identifiants pour le compte. Sur une installation standard, vérifier la présence du nom de connexion ou de l’identifiant numérique du compte dans `/etc/subuid` et `/etc/subgid`. Si elles manquent, suivre le [guide d’administration Apptainer](https://apptainer.org/docs/admin/latest/user_namespace.html) avec l’administrateur. Une installation dans un conteneur de développement ne garantit pas que son hôte autorise cette exécution imbriquée. Dans ce cas, utiliser directement Linux ou une VM.

Le premier lancement télécharge la base OCI de Node et installe `procps` dans le kit. Les suivants réutilisent le [fichier SIF local](adr/0034-apptainer.md). Les données se répartissent entre quatre emplacements.

| Emplacement | Que retrouve le joueur ? |
| --- | --- |
| `~/.nextflow/assets` ou `NXF_ASSETS` | Les dépôts de pipelines gérés par Nextflow. En 6.6, la copie locale de secours évite ce téléchargement. |
| `assets/` à la racine du projet | Les fichiers de référence versionnés avec le pipeline. En 6.7, les deux processus reçoivent la même table TSV. |
| `work/` | Les dossiers des tâches et leurs journaux, dont `.command.err` en 7.2. |
| `~/.cache/zeroemit/` | Le kit des stations. `zeroemit watch` le construit à partir des commandes de la CLI. |

### Reprendre sur Linux si l’hôte refuse le kit

Si la construction échoue à cause des permissions de l’hôte, garde ton dossier d’origine. Pour la campagne incluse dans le jeu, arrête `watch` avec **Ctrl+C**. Place-toi à la racine des exercices, là où se trouvent `.zeroemit/` et `zeroemit/`. Crée une sauvegarde dans un dossier neuf.

```sh
sauvegarde=$(mktemp -d ./reprise-XXXXXX) &&
COPYFILE_DISABLE=1 tar --format=ustar -czf "$sauvegarde/partie.tar.gz" \
  --exclude=work --exclude=.nextflow --exclude='.nextflow.log*' \
  --exclude=.nf-test --exclude='.nf-test.log*' .zeroemit zeroemit &&
echo "$sauvegarde/partie.tar.gz"
```

Transfère cette archive en privé vers ta machine Linux. Elle contient tes scripts, tes données et `.zeroemit/state.json` qui garde les réussites et les indices consultés. Les anciens dossiers de calcul restent sur la machine de départ. Si tu as ajouté des packs avec `--pack`, cette procédure ne suffit pas. Leurs chemins sont propres à ta machine.

Sur Linux, prépare la [même version du jeu et des outils](../README.md#passer-aux-exercices-avec-nextflow). Définis `ZE` depuis la racine du dépôt comme dans le guide. Dans le même terminal, rejoins le dossier où tu as placé `partie.tar.gz`.

```sh
reprise=$(mktemp -d ./exercices-XXXXXX) &&
tar -xzf partie.tar.gz -C "$reprise" &&
cd "$reprise" &&
node "$ZE" list
```

Vérifie tes réussites et ouvre ton dernier fichier pour retrouver tes modifications. Pour reprendre en 7.1, entre dans `zeroemit/07-01-sealed-kit` et lance `node "$ZE" watch`. Le premier lancement construit un kit adapté à cette machine. Conserve la sauvegarde jusqu’à ce que le niveau fonctionne.

## Bonus HPC réel (acte 8)

La piste du cluster Docker Compose est mise de côté. Le bonus 8.6 reste ouvert. Apptainer permet de lancer les programmes des stations dans une image. Il faudra encore un ordonnanceur SLURM pour mesurer les temps et les heures CPU du bonus.

## Implémentation

- TypeScript, distribué par `npx` (aucune installation globale). Messages en français ou en anglais selon `ZEROEMIT_LANG`, sinon la locale (`LANG`).
- Réutilise `packages/levels` (lecture et validation du YAML) et le formatage des messages du jeu.
- Lance Nextflow et nf-test comme sous-processus ; analyse la sortie de `-with-trace` et les rapports nf-test.
- Progression stockée dans un fichier `.zeroemit/state.json` du dossier de travail.
