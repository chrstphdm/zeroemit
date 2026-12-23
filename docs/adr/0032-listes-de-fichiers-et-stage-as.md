# 0032 — Listes de fichiers et renommage à l’entrée d’une tâche

- Statut : accepté par le propriétaire le 2026-12-23 sous réserve de conformité native, vérifiée sur Nextflow 26.10.7
- Date : 2026-12-23

## Contexte

Une tâche de l’acte 5 doit recevoir ensemble plusieurs fichiers de même nom issus de répertoires de travail distincts. Le sous-ensemble initial de `path` ne préparait qu’un fichier par tâche. Les règles de préparation relèvent du simulateur, les commandes virtuelles et leur sens restent dans l’hôte (ADR 0022).

## Décision

Une entrée simple `path` peut recevoir un chemin ou une liste plate non vide de chemins. La liste constitue un élément du channel. Elle arrive dans une seule tâche, dans l’ordre reçu. Les noms interpolés sont séparés par des espaces. La préparation ne trie jamais les fichiers.

Le simulateur accepte `stageAs` avec un motif littéral réduit à un nom de fichier simple. La [table officielle de Nextflow](https://docs.seqera.io/nextflow/process#multiple-input-files) et le contrôle natif `node conformance/check-path-staging.ts` établissent les cas suivants.

| Motif | Un fichier | Trois fichiers |
| --- | --- | --- |
| Aucun ou `*` | Nom d’origine | Noms d’origine |
| `part*.txt` | `part.txt` | `part1.txt`, `part2.txt`, `part3.txt` |
| `part?.txt` | `part1.txt` | `part1.txt`, `part2.txt`, `part3.txt` |
| `part??.txt` | `part01.txt` | `part01.txt`, `part02.txt`, `part03.txt` |
| `fixed.txt` | `fixed.txt` | `fixed.txt1`, `fixed.txt2`, `fixed.txt3` |

Deux sources distinctes qui demandent le même nom local provoquent une erreur avant tout appel à l’hôte. Un chemin répété peut partager son nom local, tout en restant présent plusieurs fois dans la commande.

## Conséquences

- La trace garde un parent pour l’élément liste et un par autre entrée. L’opérateur qui regroupe les chemins conserve leurs parents.
- Pour chaque liste, `ProducedFile.inputPaths` et `TaskDiagnostic.inputPaths` conservent les chemins absolus originaux, répétitions comprises. Le champ `input` reste lisible par les consommateurs qui attendent une chaîne. Pour plusieurs fichiers, il affiche la liste. Une vérification de provenance utilise `inputPaths`.
- Les commandes ne reçoivent que les fichiers préparés dans leur répertoire virtuel. Aucun shell n’est ajouté au simulateur.
- Les listes vides ou imbriquées, les listes dans un tuple, les directives dynamiques combinées à une liste ou à un renommage, les dossiers et les motifs interpolés ou mixtes restent refusés. Les noms locaux doivent être simples et distincts des noms de sortie.
- La sonde native utilise uniquement des fichiers texte de test. Elle compare la commande, les liens, le contenu des entrées et les causes d’échec avant exécution. Le calcul du résultat par l’hôte reste à vérifier séparément.

## Options écartées

- Renommer les fichiers en amont changerait le processus producteur et masquerait la collision que rencontre le joueur.
- Prendre le premier fichier ou imposer un tri romprait la correspondance avec les entrées de la tâche native.
