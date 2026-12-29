# Linu Games

Une app web installable, sans pub, jouable hors ligne. Gestion : Hospital, Tower et Colony (dossier `ant`). Réflexion : Arrows (dossier `fleches`) et Sudoku.

Les dossiers, adresses et clés de sauvegarde gardent leurs anciens noms : les changer ferait perdre les parties.

- `jeux/` : le code de chaque jeu
- `commun/` : socle partagé (`kit` : sauvegarde, caméra, interface, sons ; `reflex` : base des jeux de réflexion)
- `app/` : menu, icônes, images, service worker
- `public/` : l'app assemblée, servie telle quelle

## Publier

| Branche | Lien | Assemblage |
|---|---|---|
| `test` | version de test | `python3 build.py test` |
| `main` | version stable | `python3 build.py` |

On travaille sur `test`. Quand une version est validée : fusionner dans `main`, relancer `python3 build.py`, pousser.
Le contenu de `public/` doit être régénéré et commité à chaque changement.
Revenir en arrière : redéployer une version précédente depuis Vercel, ou annuler le commit.

## Sauvegardes

Les parties sont dans le navigateur (localStorage), rien n'est envoyé. Garder les clés `hospital`, `tower`, `ant`, `fleches`, `sudoku` et convertir les anciens formats au chargement.

## Nouveautés

À chaque mise en ligne, ajouter une entrée en tête de `app/nouveautes.js` (`n` augmente de 1). Au prochain lancement, l'accueil l'affiche une fois, et les jeux concernés portent l'étiquette « Mis à jour ».

## Règles de jeu

Lire `REGLES-DE-JEU.md` avant de toucher à l'interface, aux messages ou au graphisme.
