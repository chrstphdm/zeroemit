# 0028 — Configuration, profil et infrastructure simulée en mode navigateur

- Statut : accepté (par le propriétaire, 2026-12-15)
- Date : 2026-12-15

## Contexte

Les actes 8 et 9 se jouent dans le navigateur : le joueur règle un pipeline pour un cluster SLURM ou un cloud simulés, par `nextflow.config` (`process {}`, `withName:`, `withLabel:`, `profiles {}`, `executor {}`, `params {}`) et par les directives des process. L'acte 6 enseigne la même syntaxe en mode local, avec le vrai Nextflow.

Trois choses manquent (famille 10 de #137, ADR 0027) :
- le simulateur ne lit pas `nextflow.config` ; le champ de niveau `config` existe (`07-format-niveau.md`) mais personne ne l'interprète ;
- le navigateur n'a pas de ligne de commande : rien ne dit quel profil est actif (`-profile slurm`) ni quels `params` sont fixés au lancement. En local, c'est le test nf-test du niveau qui passe `options "-profile solvents"` ;
- le champ réservé `executor` du niveau mélange deux choses : le **monde** simulé (partitions du cluster, catalogue d'instances, charge de fond, budget) que le joueur subit, et le **choix** que le joueur fait dans `executor { }` de `nextflow.config`.

## Décision

1. **La configuration du joueur est le texte de `nextflow.config`**, champ `config` du niveau, tel qu'il existe. Le simulateur en lit un sous-ensemble strict : `process {}` (directives, `ext.*`, sélecteurs `withName:` et `withLabel:`, avec la priorité du vrai Nextflow), `params {}` et `params.x = v`, `profiles {}`, `executor {}`, `workDir`. Toute autre construction est refusée avec un message qui guide (ADR 0027). Chaque règle de résolution (priorité des sélecteurs, ordre des profils, valeurs par défaut) est vérifiée contre le vrai Nextflow 26.10.7, en comparant la configuration résolue (`nextflow config -profile …`) à celle du simulateur.
2. **Le lancement est décrit par un nouveau champ `launch`** (optionnel, navigateur) : `launch.profile` (liste de noms de profils, comme `-profile a,b`) et `launch.params` (map, comme `--seuil 5`). C'est l'équivalent de la ligne de commande, fixé par le niveau, jamais par le joueur : le joueur écrit le profil, le niveau l'active. Un profil activé mais absent de la configuration est une erreur comme dans Nextflow (`Unknown configuration profile`).
3. **Le monde simulé s'appelle `infrastructure`**, et remplace le champ réservé `executor`, pour ne pas le confondre avec le scope `executor { }` de la configuration. `infrastructure.model` vaut `local`, `slurm` ou `cloud` ; ses paramètres (ressources du poste, partitions, charge de fond, catalogue d'instances, taux spot, budget) sont décrits par chaque PR qui introduit le modèle (PR 4 à 7 du plan de #137). Le champ reste réservé tant qu'aucun modèle n'est implémenté.
4. **Le choix du joueur est lu dans la configuration résolue** : `executor.name` (ou `process.executor`) doit correspondre au modèle de l'infrastructure, sinon le simulateur échoue avec un message qui guide (un niveau SLURM lancé avec l'exécuteur local ne voit pas de file d'attente).
5. **Le mode local ne change pas** : il lit le même `nextflow.config`, et `launch` ne s'applique qu'au navigateur.

## Conséquences

- Le schéma de niveau gagne `launch` et renomme `executor` en `infrastructure` (réservé) : le format reste en version 1 car le champ renommé n'était pas utilisé ; `schemas/level.schema.json` est régénéré.
- Un niveau de l'acte 8 s'écrit comme un niveau de l'acte 6 : même syntaxe de configuration, mêmes sélecteurs, donc ce que le joueur apprend en local se rejoue dans le simulateur.
- La résolution de configuration est un module à part (`packages/sim`), testé par comparaison avec `nextflow config`, sans dépendance au DOM.
- Le joueur ne peut pas choisir son profil lui-même dans le navigateur : c'est voulu (un niveau veut vérifier que *le profil* qu'il a écrit fait le travail), mais un jeu libre ou un classement pourrait avoir besoin d'un sélecteur d'interface plus tard ; cela demandera un nouvel ADR.

## Options écartées

- **Un sélecteur de profil dans l'interface** : plus libre, mais il déplace la décision du niveau vers l'écran, ajoute un état à sauvegarder dans la progression (ADR 0017) et casse la reproductibilité du classement (ADR 0008).
- **Réutiliser le champ `executor` pour le monde simulé** : un seul nom, mais deux sens (le monde du niveau, le choix du joueur dans `executor { }`).
- **Interpréter la configuration avec le vrai Groovy ou un évaluateur général** : contraire à « jamais inventer » et hors du navigateur ; le sous-ensemble strict reste vérifiable ligne à ligne.
