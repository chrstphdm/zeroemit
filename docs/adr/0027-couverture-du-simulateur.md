# 0027 — Le simulateur couvre ce qu'un débutant peut écrire

- Statut : accepté
- Date : 2026-12-15

## Contexte

La règle était d'élargir le simulateur « seulement quand un niveau en a besoin » (`CLAUDE.md`, `10-risques-questions.md`). En jouant l'acte 1, le propriétaire a écrit deux constructions que le vrai Nextflow accepte et que le simulateur refusait : `sum += amount` dans une closure (1.4, #134) et `polluted << r.tile` (1.5). Le message de refus (« le vrai Nextflow l'accepte peut-être ») laissait croire que le code était juste, alors qu'il contenait une faute de frappe.

Un débutant lit la documentation de Nextflow et de Groovy et essaie ce qu'il y trouve, pas seulement ce que le niveau enseigne. Chaque refus d'une construction valide le coupe dans son élan et lui apprend que le jeu n'est pas fiable. Décision du propriétaire (2026-12-15) : « on doit tout supporter ».

## Décision

1. **But** : le mode navigateur accepte tout ce qu'un débutant peut écrire en syntaxe stricte en suivant la documentation officielle : instructions et opérateurs du langage, méthodes de la bibliothèque standard documentées (`stdlib-types`), fabriques de channels et opérateurs de la référence, et ce que les process permettent dans un niveau navigateur. On n'attend plus qu'un niveau en ait besoin.
2. **Inchangé : ne jamais inventer.** Chaque construction ajoutée arrive avec son test unitaire et un cas de conformité enregistré avec le vrai Nextflow. Tant qu'elle n'est pas vérifiée, le simulateur la refuse.
3. **Un refus guide le joueur.** Le message dit ce qui n'est pas encore pris en charge et propose un chemin : la construction que le niveau enseigne, ou le mode local. Il ne dit plus que le vrai Nextflow l'accepte « peut-être ». Quand une valeur `null` est en cause, il rappelle qu'elle vient souvent d'une clé mal orthographiée.
4. **Inventaire et priorité.** Un inventaire (`docs/04-simulateur.md`) liste, page par page de la référence officielle, ce qui est pris en charge, vérifié ou encore refusé. On comble d'abord ce que les joueurs rencontrent : refus constatés en recette ou en essai, puis constructions des pages que les niveaux citent dans `docs:`.
5. **Hors de portée du navigateur** : ce qui demande une vraie exécution (conteneurs, exécuteurs réels, réseau, fichiers hors du système virtuel). Ces constructions restent refusées, avec un message qui renvoie au mode local.

## Conséquences

- `CLAUDE.md` et `10-risques-questions.md` perdent la règle « seulement quand un niveau en a besoin » ; `04-simulateur.md` change son premier principe.
- Le simulateur grossit, ainsi que le corpus de conformité et la durée de son enregistrement. La CI native en paie le prix.
- La fiabilité perçue du jeu augmente : un code valide, même hors programme, tourne et montre son vrai résultat, y compris ses erreurs (un `null` affiché apprend plus qu'un refus).
- Le travail se fait par petites PR, une famille de constructions à la fois, chacune avec sa conformité.

## Options écartées

- **Garder la règle et seulement améliorer les messages** : moins de travail, mais le débutant qui suit la documentation reste bloqué sur du code valide.
- **Tout prendre en charge sans conformité** (deviner la sémantique de Groovy) : contraire à « ne jamais inventer un comportement de Nextflow ».
