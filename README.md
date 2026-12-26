# Academy

Trois jeux de gestion dans une seule app web installable, jouable hors ligne : Hospital, Tower et Ant.

- `jeux/` : le code de chaque jeu
- `commun/` : socle partagé (sauvegarde, caméra, interface, sons)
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

Les parties sont dans le navigateur (localStorage), rien n'est envoyé. Garder les clés `hospital`, `tower`, `ant` et convertir les anciens formats au chargement.
