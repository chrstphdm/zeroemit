# 0005 — S'inspirer de Gitvana sans rien en copier

- Statut : accepté
- Date : 2026-12-08

## Contexte

Gitvana est l'inspiration de départ du projet. Une reprise trop visible (univers, noms, style graphique, code) exposerait le projet à une accusation de plagiat, même si Gitvana est sous licence MIT.

## Décision

- On revendique publiquement l'inspiration de Gitvana et des autres jeux listés dans `docs/01-inspirations.md`.
- On ne reprend que des mécaniques génériques (liste blanche du même document).
- On ne reprend aucune expression : code, textes, images, sons, univers, personnages, noms d'actes, style « -vana », pixel art rétro, progression en chemin de montagne.
- Pendant le développement, on ne lit pas le code source de Gitvana pour s'en inspirer.
- Nos mécaniques distinctives sont mises en avant : scores d'optimisation façon Zachtronics, portabilité local / cluster / cloud jouable, narration portée par les résultats, conformité vérifiée.

## Conséquences

- Univers, nom et direction artistique doivent être choisis en dehors de tout ce qui rappelle Gitvana (`docs/02-univers.md`). Fait par les ADR 0006 et 0007.
