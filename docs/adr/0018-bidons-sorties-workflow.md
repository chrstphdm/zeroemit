# 0018 — Les bidons sont des sorties de workflow

- Statut : proposé
- Date : 2026-12-09

## Contexte

L'écran de niveau (ADR 0015) se termine par des **bidons** : chacun reçoit les éléments d'une sortie du pipeline et n'accepte que ce que sa règle autorise. Par exemple « hydrocarbures + solvants seulement », « sans hydrocarbures » ou « boues seulement ». Les règles de combinaison obligent le joueur à coder des cas précis.

Une vérification doit tourner à l'identique dans le simulateur, dans le vrai Nextflow (conformité, mode local) et dans la GitHub Action du classement (`07-format-niveau.md`, « Vérifications »). Il faut donc qu'un bidon soit quelque chose que le vrai Nextflow produit.

Vérifié avec Nextflow 26.10.7, sans option expérimentale (l'exemple ci-dessous passe `nextflow lint` et tourne tel quel) :
- un workflow d'entrée avec une section `publish:` et un bloc `output { }` écrit, pour chaque sortie qui déclare un `index`, un fichier JSON sous `results/` ;
- ce fichier contient un élément par valeur du channel publié : un tuple devient une liste, une map un objet, un chemin une chaîne (chemin absolu) ;
- l'ordre des éléments dans l'index suit l'ordre d'arrivée, qui n'est pas garanti.

```groovy
workflow {
    main:
    channel.fromPath('map/tiles/*.json')
        .map { f -> [f.baseName, f] }
        .branch { _id, f ->
            oil: f.text.contains('oil')
            other: true
        }
        .set { sorted }

    publish:
    oil = sorted.oil
    other = sorted.other
}

output {
    oil {
        index {
            path 'oil.json'
        }
    }
    other {
        index {
            path 'other.json'
        }
    }
}
```

## Décision

- **Un bidon est une sortie de workflow** (`publish:` et `output { }`) : son nom est celui de la sortie, et son contenu est le fichier d'index `results/<nom>.json`. On n'injecte rien dans le code du joueur, et on ne lit pas l'intérieur des channels.
- **Le code de départ fournit le bloc `output { }`** des bidons du niveau, et la section `publish:` à compléter ou à brancher. Le joueur voit donc, dès qu'il y a des bidons, la façon moderne de publier des résultats avec Nextflow. Cela rejoint le nom du jeu (ADR 0007).
- **Nouvelle vérification `drum`** dans le format de niveau (ajout compatible, champ jusqu'ici absent) :

  ```yaml
  checks:
    - drum:
        output: oil                 # nom de la sortie de workflow
        tiles: [A01, A05, A08, A09] # facultatif : exactement ces tuiles, ordre libre
        only: [oil, solvents]       # facultatif : aucun autre polluant présent
        without: [forever]          # facultatif : aucun de ces polluants
        max: { oil: 10 }            # facultatif : seuils par polluant
  ```

  Les règles portent sur la **pollution de chaque élément**. Un élément du bidon est rattaché à un relevé de cette façon :
  - une map qui a une clé `pollutants` est elle-même le relevé ;
  - sinon, c'est le premier chemin vers un fichier JSON qui a une clé `pollutants` (le relevé d'une tuile, un relevé traité, un résidu) ;
  - la tuile est la clé `tile` de ce relevé.

  Un élément sans relevé fait échouer `only`, `without` et `max`, avec un message qui le dit. Un polluant à 0 compte comme absent.
- **Le message d'échec** nomme le bidon, l'élément et la partie de la règle qu'il enfreint, par exemple « Le bidon `oil` refuse A04 : il contient `metals`, hors de `only: [oil, solvents]` ». L'écran le montre sur le bidon (ADR 0015).
- **Le simulateur** apprend `publish:` et `output { }` pour l'index seulement. Une option qu'il ne connaît pas est refusée (`UnsupportedFeature`). Chaque forme a son cas de conformité. La trace (ADR 0016) marque les sorties de workflow comme des puits nommés.

## Conséquences

- Un bidon est vérifiable partout, avec le vrai Nextflow, et le classement peut le rejouer.
- Le joueur rencontre `publish:` et `output { }` dès les premiers bidons (acte 2 ou 3), plus tôt qu'un cours classique. Pour ne pas l'écraser :
  - le bloc `output { }` est fourni ;
  - l'éditeur pourra le replier ;
  - le premier niveau à bidons l'explique en une phrase.
- Les bidons de l'écran (`12-ecran-de-jeu.md`) portent le nom de la sortie (`oil`), et la ligne qui y mène porte le nom du channel (`sorted.oil`).
- Les fichiers publiés (`path` dans `output { }`) ne sont pas nécessaires aux bidons. La vérification réservée `published` reste à spécifier séparément quand un niveau en aura besoin.
- Le format de niveau passe par un ajout compatible : `07-format-niveau.md`, `schema.ts` et le schéma généré, dans la PR du premier niveau qui l'emploie.

## Options écartées

- **Un bidon = un channel nommé lu dans le simulateur** (`sorted.other`) : invérifiable avec le vrai Nextflow sans modifier le code du joueur.
- **Ajouter des `view` au code du joueur** avant le lancement, en local et en conformité : fragile (où les insérer ?), invisible pour le joueur, et ça change la sortie qu'il voit.
- **Des vérifications `view` seules** : elles comparent du texte, pas un contenu de pollution, et ne savent pas dire quel élément enfreint quelle règle.
- **Des fichiers publiés (`publishDir`)** : c'est une directive de process, et il n'y a pas de process aux actes 2 et 3.
