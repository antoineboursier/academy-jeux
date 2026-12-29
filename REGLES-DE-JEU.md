# Règles de jeu de Linu Games

Ce fichier dit comment nos jeux parlent au joueur : messages, interface, graphisme, équilibrage.
On le relit avant chaque changement, et on l'enrichit à chaque retour de joueur.

**Le principe de base : on joue dans le décor, pas dans une application web.** Si une information concerne un lieu ou un personnage, elle s'affiche dessus.

## 1. Les messages

### Où afficher quoi

| Ce qui se passe | Forme | Exemple | Code |
|---|---|---|---|
| Un gain ou une perte à un endroit précis | Chiffre dans le décor | `+9 repas`, `−2 réputation` | `Kit.pop(x, y, texte, type)` |
| Un compteur du haut change nettement | Chiffre qui s'envole vers le compteur | `+5 222 €`, `−9 moral` | `Kit.gain('#h-sat', texte, type)` |
| Un événement change la partie | Bannière en travers de l'écran | `Canicule !`, `Raid !` | `Kit.banner(titre, détail, type)` |
| Une info d'ambiance, sans chiffre | Sous-titre en bas | « Il pleut, tout le monde rentre » | `Kit.say(texte, type)` |
| Une action refusée | Bulle au doigt, et le bouton tremble | `Il manque 600 €` | `Kit.no(texte)` |
| Un choix à faire | Fenêtre, le jeu se met en pause | Accepter ou refuser | `Kit.modal(...)` |

Types : `good`, `bad`, `cost` (dépense voulue), `info`.

### Les règles

1. **Jamais de toast.** Une boîte grise dans un coin, c'est du web.
2. **Un chiffre affiché est un vrai chiffre.** `+9 repas` veut dire 9 points de plus sur la note du jour de cet étudiant. Pas de chiffre décoratif.
3. **Signe, chiffre, mot.** `−6 moral`. Toujours le mot : la couleur seule ne suffit pas, et `+3` ne dit rien.
4. **Trois mots au plus** dans le décor. Une phrase va dans un sous-titre ou une bannière.
5. **On additionne.** Deux gains identiques au même endroit en moins d'une seconde deviennent un seul chiffre.
6. **Dix chiffres au plus** à l'écran, une bannière à la fois.
7. **Pas de chiffre pour l'argent courant.** On montre le bilan du jour, les achats, les primes et les amendes. Pas chaque euro.
8. **Une perte dit pourquoi.** `−9 moral` est suivi de la cause quand on la connaît : `−4 calme`.
9. **Rien ne se perd.** Bannières, sous-titres et bilans sont relisibles dans le Journal (bouton ☰).
10. **Un refus explique et aide.** Ce qui manque, et si possible dans combien de temps on l'aura.

### Durées

- Chiffre : 1,7 seconde.
- Sous-titre : 1,8 seconde, plus 0,05 seconde par lettre.
- Bannière : 1,9 seconde, plus 0,04 seconde par lettre du détail.

## 2. Le bon dosage d'effets

- **Ni zéro, ni trop.** Une étude sur 3 018 joueurs a comparé quatre doses d'effets dans un même jeu. Sans effets ou avec un excès d'effets, les joueurs jouent moins longtemps, moins bien et avec moins de plaisir qu'avec une dose moyenne ou forte. [1]
- **L'effet suit l'importance.** Un repas : un petit chiffre. Une étoile gagnée : bannière, son et fête.
- **Le texte sert à montrer la progression.** Sur 45 joueurs, un texte qui a du sens informe mieux sur ses progrès que des particules seules (5,62 contre 4,43). Mais trop de mots négatifs font se sentir moins bon : on dose les pertes. [2]
- **L'effet ne ment pas.** S'il suggère autre chose que la règle, le jeu paraît injuste ou difficile à comprendre. [3]

## 3. L'interface

- **Quatre places possibles** pour une information : le décor lui-même (un arbre qui jaunit), un signe posé dans le décor (un chiffre, une icône), l'écran (les compteurs), ou un effet sur l'écran (le ciel orangé). On essaie dans cet ordre. [4]
- **Les compteurs restent à l'écran.** Pour suivre une ressource vitale, un affichage fixe marche mieux que le décor seul. [5] D'où les compteurs du haut, plus les chiffres dans le décor.
- **Montrer avant d'écrire.** Une clim se voit en façade, un étage trop chaud se voit en rouge.
- **Un choix impossible reste visible, avec sa raison.** Cadenas : pas encore débloqué. Prix rouge et barre : pas assez d'argent.
- **Une jauge montre la bonne zone**, pas seulement un niveau : manque, bien, trop.
- **Les limites se voient** : bord du terrain, hauteur maximale, roche.
- **Boutons de 44 pixels au moins**, plus grands pour ce qu'on touche sans arrêt (chiffres du sudoku).
- **Pas de pop-up à répétition** : 30 secondes au moins entre deux fenêtres qui ne demandent rien.
- **On peut toujours** : reprendre, recommencer, revenir au menu.

## 4. Le graphisme

- **La silhouette d'abord.** Une pièce se reconnaît à sa forme et à son pictogramme, même de loin. [6]
- **Test du gris.** On passe une capture en noir et blanc : si on ne distingue plus les pièces, les personnages et le fond, le contraste est à revoir. [7]
- **Trois niveaux d'importance** : ce qu'on touche est vif et contrasté, ce qui vit est moyen, le fond est pâle.
- **Une couleur par famille** de pièces, la même partout.
- **Aplats plutôt que détails.** Trop de détails fatigue et ralentit le téléphone (retour d'Antoine).
- **Une ambiance par jeu** : police de titre, palette et ton propres. La mécanique des messages, elle, est commune.
- **Le motif est large, l'aplat est franc.** Sur un petit écran, un détail fin devient du bruit. Trame et motifs seulement sur les grandes surfaces.
- **Des univers à nous.** On s'inspire des mécaniques, jamais des personnages, images ou noms d'un autre jeu.

### Un style par jeu

| Jeu | Direction | Règles propres |
|---|---|---|
| Tower | Affiche rétro imprimée | 18 encres, aucun relief ni ombre, trame dans le ciel, contour d'encre sur les personnages |
| Hospital | Aquarelle isométrique | Pas de contour, ombres violettes, lumière peinte au sol (jamais d'effet collé à l'écran), haies et feuillages flous, couleurs gaies |
| Colony | Fourmilière de nuit, touche coréenne | On reste dans une fourmilière : dôme de terre, jardin géant, vraies couches de terre. La Corée se limite aux tenues, aux lanternes et aux cloisons de papier. Une couleur par chambre, une tenue par métier. Au zoom, on traverse de la terre ; les herbes restent en surface. Ni racines, ni insectes réalistes |
| Arrows, Sudoku | Sobre | Rien ne distrait de la grille |

## 5. L'équilibrage

- **Chaque solution a une contrepartie.** La clim marche tout de suite, mais réchauffe le quartier.
- **Chaque pièce a son intérêt.** Avant de l'ajouter, on dit ce qu'elle fait mieux que les autres et ce qu'elle coûte en échange (prix, place, bruit, entretien). Si une autre fait mieux partout pour presque le même prix, on la change ou on la retire.
- **L'intérêt se voit.** Quand une pièce agit sur un chiffre, ce chiffre est affiché.
- **Si une seule suffit, on le dit**, et on ne laisse pas payer un doublon inutile.
- **Un problème qui revient a trois réponses** : le subir, le dépanner, ou le régler pour de bon. La dernière coûte très cher, et on voit son prix même sans pouvoir la payer.
- **Le même imprévu ne revient pas** avant trois autres, sauf s'il n'y en a plus assez.
- **Pas de bonne réponse unique** : au moins deux façons de gagner, vérifiées en simulation.
- **Une baisse a une cause visible**, et une action pour y répondre.
- **On prévient avant de punir** : une canicule est annoncée deux jours avant.
- **On peut toujours se relever** : une faillite propose une seconde chance.
- **L'argent sert toujours à quelque chose.** S'il s'accumule, il manque un objectif, une salle ou un gros projet.
- **Un palier toutes les 3 à 6 minutes** : une salle, une maladie, un objet ou une prime.
- **Une partie ne disparaît jamais sans copie.** Avant de remplacer ou de retirer une sauvegarde, on appelle `Secours.ranger` (kit.js). Seul un effacement demandé par le joueur efface aussi les copies. Test : perte.mjs.
- **On teste avec des parties simulées** avant de mettre en ligne, y compris une ancienne sauvegarde.

## 6. Accessibilité

- **Jamais la couleur seule, jamais le son seul.** [8]
- **Bleu et rouge** pour bon et mauvais sur les cartes colorées ; ailleurs, le signe + ou − double la couleur.
- **Texte cerné** d'un contour clair pour rester lisible sur tous les fonds.
- **Animations réduites** si le téléphone le demande : les chiffres apparaissent sans bouger.
- **Pas de flash ni d'écran qui tremble.**
- **Lecteur d'écran** : bannières, sous-titres et refus sont annoncés.

## 7. À creuser

- Gestion : que faire quand un chiffre important apparaît hors de l'écran ? (flèche au bord)
- Une vraie signature sonore par type de message.
- Rendu des pièces d'Hospital à partir de modèles 3D libres.
- Tests avec d'autres joueurs que nous.

## Sources

1. Dominic Kao, *The effects of juiciness in an action RPG*, 2020 (résumé) : https://www.x-mol.com/paper/1307980428882448384
2. *Juicy Text*, effets de texte dans les jeux : https://arxiv.org/html/2512.13695
3. Pichlmair et Johansen, *Designing Game Feel. A Survey* : https://ar5iv.arxiv.org/html/2011.09201
4. Les quatre familles d'interface de jeu : https://www.toptal.com/designers/ui/game-ui
5. Comparaison d'affichages dans un jeu de tir (à transposer avec prudence) : https://www.yorku.ca/mack/ec2018.html
6. Clarté plutôt que détail (article de blog) : https://bugnet.io/blog/readable-game-art-why-clarity-beats-detail
7. Réduire la confusion visuelle, analyse des valeurs : https://gamedeveloper.com/design/how-to-reduce-visual-confusion-in-your-game
8. Game Accessibility Guidelines : https://gameaccessibilityguidelines.com/?p=21

Les règles sans numéro viennent de nos propres tests et des retours d'Antoine et de Charlotte.

## Réglages et boutons

- **Une seule fenêtre Réglages**, la même dans tous les jeux, derrière la roue crantée. Une option ne se trouve nulle part ailleurs.
- **Une maison** toujours visible ramène à l'accueil des jeux. La partie est enregistrée avant.
- **Un picto, un mot ou deux dessous.** Les pictos communs sont dans `commun/kit.js` (`Kit.I`). Une option coupée est barrée, pas seulement grisée.

## Panneaux

- **130 mots au plus** par écran. Au-delà, on coupe en onglets.
- **On montre le débloqué et le palier suivant, rien d'autre.** Pas de « ??? », pas de total à atteindre, pas d'onglet vide : le reste apparaît quand on y arrive.
- **Une carte verrouillée ne montre que son nom et sa condition.**
- **Les chiffres vont en tuiles**, pas en phrases.

## Son

- **Chaque lieu a ses sons**, qu'on entend en s'approchant. Toujours un peu décalés.
- **Une voix enregistrée** plutôt que celle du téléphone. Jamais deux fois la même phrase avant d'avoir fait le tour.
- **Les volumes se mesurent** : aucun son ne dépasse les autres, et l'ambiance baisse quand la voix parle.

## Difficulté

- **Arrows** : ce qui rend dur, ce n'est pas le nombre de flèches, c'est de ne pas voir laquelle part. On mesure les départs possibles et les piles de même sens.
- **Chaque ressource a un usage jusqu'au bout** : argent, savoir, nourriture, points de recherche.
- **Déplacer coûte moins que refaire** : on réfléchit avant de poser, sans être puni après.

## Tuto

- **Une consigne à la fois**, 20 mots au plus, lisible à 9 ans. Une flèche montre la prochaine chose à toucher.
- **On apprend en jouant** : le tuto construit la vraie partie, et se termine par un petit cadeau.
- **Le temps s'arrête** quand il faut choisir ou poser.
- **On peut toujours passer**, et le revoir depuis le menu.
- **Test obligatoire** : un robot qui ne suit que la flèche doit arriver au bout.
