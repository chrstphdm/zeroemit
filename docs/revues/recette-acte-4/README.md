# Recette navigateur de l'acte 4 (#126)

Recette en lecture seule des niveaux 4.1 à 4.8 de la PR #126 (tête `6373d0a`), le 2026-12-15. Aucune modification du code de ChatGPT.

## Conditions

- Chrome 158 (CDP), Apple M5, fenêtre 1440 × 900, `deviceScaleFactor` 2 ; serveur Vite du worktree de #126.
- Pour chaque niveau, en français puis en anglais : code de départ lancé, puis solution de référence lancée ; on attend la fin du rejeu (« Aller à la fin », `pas X/Y`) avant de lire la parcelle, la console, les vérifications et le tampon.
- Lancement aussi au clavier (Cmd+Entrée).
- `nextflow lint` 26.10.7 (Java 21, `NXF_AGENT_MODE=false`) sur chaque code de départ et chaque solution.

## Résultat

Fonctionnellement vert : les huit niveaux se certifient en français et en anglais, avec le bon déblocage dans l'ordre ; aucun texte français ne fuit en anglais ; le clavier lance ; la parcelle suit les valeurs traitées après le rejeu (4.1 : 208 → 46 unités).

| Niveau | Départ (sortie) | Solution (sortie) | Certifié FR / EN |
|---|---|---|---|
| 4.1 Une première station | `100`, `100` | `10`, `28` | oui / oui |
| 4.2 La fiche voyage avec le relevé | `unknown: 28`… | `A02: 28`, `A01: 10` | oui / oui |
| 4.3 Deux places dans la station | 4 tuiles, mais pic de 4 places : vérification en échec | 4 tuiles, pic dans la limite | oui / oui |
| 4.4 Rien ne disparaît | `residue A02: null` | `residue A02: 77` | oui / oui |
| 4.5 Assez de boudins pour chaque tuile | 2 tuiles sur 3 | 3 tuiles | oui / oui |
| 4.6 Une seule culture, trois tuiles | 1 tuile | 3 tuiles | oui / oui |
| 4.7 Le fichier introuvable | `10`, puis l'erreur | `10`, `28` | oui / oui |
| 4.8 Une vallée, plusieurs stratégies | coût 45, résidus 141, refusé | coût et résidus dans le budget | oui / oui |

## Constats

À corriger dans #126 (bloquant au regard de `CLAUDE.md`) :

1. **La solution de 4.8 a six avertissements de `nextflow lint`** : `Parameter was not used -- prefix with _` aux lignes 85, 86, 87, 88, 89 et 91 de `main.nf`, sur le `f` des fermetures `view { meta, f -> meta.id }`. Correctif : `{ meta, _f -> meta.id }`. Les sept autres solutions passent sans avertissement ; les avertissements des codes de départ viennent du code inachevé (admis).

À trancher ou à reprendre (non bloquant) :

2. **4.7, forme de l'erreur** : `ERROR ~ station: cannot read 'A01.json'` suivi de `main.nf:16:5`. À comparer avec la forme réelle d'un échec de process dans Nextflow (`ERROR ~ Error executing process > '…'`, puis `Caused by:` et la commande), que le simulateur doit reprendre selon `CLAUDE.md`.
3. **4.7, lancement en échec** : la parcelle garde les valeurs d'avant le lancement alors que la tâche de A01 a réussi. C'est cohérent avec « jamais de valeurs déduites », mais la règle pour un lancement partiel n'est écrite nulle part (#64).
4. **4.8, consigne** : trop longue ; « crédits du modèle » et « (coûts provisoires) » parlent du jeu, pas de la carte.
5. **Panneau « Répertoires work simulés »** : son texte s'adresse au développeur (« Instantanés des commandes virtuelles réellement soumises. Pas de fichiers shell ni de chemins Nextflow natifs. »). Proposition : « Ce que chaque tâche a reçu et produit. »
6. **Narration** : les retouches proposées dans `docs/revues/narration/` ne sont pas encore appliquées (4.1 la vallée, 4.2, 4.3, 4.6 « Dans notre modèle ») ; 4.8, dernier niveau de l'acte, ne révèle pas encore l'indice des polluants éternels (`02-univers.md`, « L'histoire »).
7. **Console** : les dernières lignes sont estompées et tronquées par le bas du panneau, même rejeu fini (capture 4.1).
8. **Parcelle pendant le rejeu** : elle montre les valeurs initiales jusqu'à la fin, puis bascule d'un coup. À voir avec #64 (récompense et dépollution).
9. Écran étroit : la porte « Continuer quand même » s'affiche sous 1280 px, c'est le comportement attendu.

## Captures

| Fichier | Ce qu'on voit |
|---|---|
| `fr-first-treatment-solution.png` | 4.1 certifié 100/100, parcelle à 46 unités (A01 18, A02 28), console estompée (constat 7) |
| `fr-inspect-task-work-starter.png` | 4.7 départ : `work/sim/1/` terminée, `work/sim/2/` en échec, ligne d'erreur, parcelle inchangée à 208 (constats 2, 3, 5) |
| `fr-choose-treatment-solution.png` | 4.8 solution certifiée : avertissements de lint visibles dans l'éditeur (constat 1), parcelle à 62 |
| `en-choose-treatment-solution.png` | 4.8 en anglais, sans texte français |

Les 32 captures complètes (8 niveaux × départ/solution × FR/EN) ne sont pas versionnées.
