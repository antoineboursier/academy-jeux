// Journal des mises à jour, la plus récente en premier. À compléter à chaque mise en ligne : n augmente de 1.
// Genres : n = nouveau, m = amélioré, c = corrigé
const NEWS = [
  { n: 36, d: '30 décembre', t: 'Peux-tu les battre ?', p: 'Dans Arrows et Sudoku, quand au moins 10 joueurs ont fini une grille, leur temps s’affiche pour que tu le défies.', j: {} },
  { n: 35, d: '30 décembre', t: 'Aller droit au but', p: '', j: {
    hospital: [['m', 'Dans Objectifs, « Voir » mène à ce qui manque.']],
    tower: [['m', 'L’œil arrive un jour après la cantine, pour ne pas tout découvrir d’un coup.']],
    ant: [['m', 'Dans Objectifs, « Voir » mène à la bonne chambre ou à la défense.']] } },
  { n: 34, d: '30 décembre', t: 'Grâce à vos parties d’essai', p: 'Des blocages levés, des consignes plus courtes et des explications là où il en manquait.', j: {
    hospital: [['c', 'Le guide ne reprend plus la salle que tu es en train de poser.'], ['m', 'Ouvre plus tôt. Une salle dit ce qui lui manque, et quoi faire quand la file s’allonge.']],
    tower: [['c', 'Plus de « Touche Construire » après la construction.'], ['m', 'On sait quand arrive la pièce demandée par une étoile. Les impôts attendent quelques jours.']],
    ant: [['c', 'La champignonnière coûte moins que ta réserve. La faim ne vide plus la colonie, et une cueillette d’urgence te sort d’affaire.'], ['m', 'Une nouvelle chambre se propose d’elle-même à un bon endroit.']],
    fleches: [['m', 'Une flèche libérée n’est plus rouge. « Continuer » laisse une étoile.']],
    sudoku: [['m', 'Le chiffre gardé allumé, les essais et les déductions fortes sont mieux expliqués.']] } },
  { n: 33, d: '30 décembre', t: 'Tes temps, bientôt comparés', p: 'L’app note désormais le temps de chaque grille réussie dans Arrows et Sudoku, sans savoir qui tu es, pour te proposer plus tard des défis.', j: {} },
  { n: 32, d: '30 décembre', t: 'Moins de questions sur tes parties', p: 'Grâce à un retour de joueur. L’app ne prend plus ta propre partie pour une autre, et quand tu choisis entre deux parties, elle retient ta réponse.', j: {} },
  { n: 31, d: '29 décembre', t: 'Sudoku : des notes plus nettes', p: 'Grâce à un retour de joueur.', j: {
    sudoku: [['c', 'Les notes au crayon sont un peu plus petites et ne sont plus coupées au bord des cases.']] } },
  { n: 30, d: '29 décembre', t: 'Des mises à jour plus légères', p: 'L’app ne retélécharge plus que ce qui a changé. Elle mesure aussi sa fluidité, sans savoir qui tu es, pour qu’on corrige ce qui rame.', j: {} },
  { n: 29, d: '29 décembre', t: 'Tes parties, mieux gardées', p: 'Se déconnecter ne retire plus tes parties de l’appareil. En te reconnectant, tu les retrouves toutes seules. Et si tu recommences par erreur, « Retrouver une ancienne partie » t’attend dans Mon compte, en haut de l’accueil.', j: {} },
  { n: 28, d: '29 décembre', t: 'Hospital et Colony, pas à pas', p: 'Comme Tower : on commence petit, et le reste arrive en jouant.', j: {
    hospital: [['n', 'Nouvelle partie en huit chapitres : trois salles pour commencer, puis une nouveauté à la fois, présentée par Bubu.'], ['m', 'Saletés, fatigue et envies pressantes attendent que tu aies de quoi t’en occuper.']],
    ant: [['n', 'Nouvelle partie en six chapitres : d’abord l’école, puis les métiers, les œufs, les trésors et la défense, avec Miette.'], ['m', 'Ta partie en cours garde tout. En recommençant, tu peux tout ouvrir d’un coup.']] } },
  { n: 27, d: '29 décembre', t: 'Academy devient Linu Games', p: 'Un petit dragon t’accueille à l’ouverture. Ant s’appelle maintenant Colony, et Flèches devient Arrows. Tes parties ne bougent pas.', j: {
    tower: [['m', 'Plus de fenêtres à ouvrir et fermer. Contre la chaleur : stores, clims et toit végétalisé.'], ['c', 'Le toit végétalisé couvre maintenant toutes les terrasses, pas seulement le dernier étage.']] } },
  { n: 26, d: '29 décembre', t: 'Le Cube, et Tower pas à pas', p: 'Toujours grâce à vos retours.', j: {
    fleches: [['n', 'Mode Cube, dès le niveau 8 : les flèches s’enroulent sur six faces. Glisse le doigt pour faire tourner.'], ['m', 'Un bouton Modes, en bas : niveaux, défi du jour, Cube et Tournis.']],
    tower: [['n', 'Nouvelle partie en neuf chapitres : trois pièces pour commencer, puis une nouveauté à la fois, avec Truelle pour t’expliquer.'], ['m', 'Une règle ne compte que deux jours après l’arrivée de ses outils. Ta partie en cours garde tout.'], ['c', 'Une nouvelle pièce se place d’elle-même à un étage que l’ascenseur dessert.']] } },
  { n: 25, d: '29 décembre', t: 'Arrows : tout tient à l’écran', p: 'Grâce à un retour de joueur.', j: {
    fleches: [['m', 'Fini le zoom obligatoire : les grandes grilles tiennent à l’écran. Elles sont plus emmêlées, pas plus grandes.'], ['m', 'On découvre les modes en avançant : défi du jour au niveau 5, Tournis au niveau 10. Si tu y as déjà joué, tu les gardes.']] } },
  { n: 24, d: '29 décembre', t: 'Garde tes parties', p: 'Nouveau bouton en haut : connecte-toi avec Google (15 ans ou plus) pour retrouver tes parties sur un autre téléphone. Jusqu’à 3 joueurs par compte. Sans compte, rien ne change.', j: {} },
  { n: 23, d: '29 décembre', t: 'Tower : faire les comptes', j: {
    tower: [['n', 'Dans Construire, un ×18 près de chaque icône dit combien tu en as déjà, ×0 ce qui te manque.'], ['n', 'Suivi, Comptes : le bilan d’hier en grand, recettes, charges et moyenne sur 7 jours. Le gain par jour s’affiche aussi en haut.']] } },
  { n: 22, d: '28 décembre', t: 'Pour améliorer les jeux', p: 'L’app note désormais le temps joué, les boutons utilisés, les refus, les pannes et la progression. Jamais ton nom ni ton e-mail. Tu peux voir le détail et couper ce suivi avec « Ce que le jeu retient », en bas de l’accueil ou dans Réglages.', j: {} },
  { n: 21, d: '28 décembre', t: 'Vos retours de test', j: {
    fleches: [['n', 'Mode Tournis (dans Réglages) : les flèches pivotent, avancent et se retournent. Il reste toujours une sortie.'], ['n', 'Des étoiles, ton temps et tes records à chaque grille. Tu choisis où commencer.'], ['m', 'La flèche qui gêne se montre. Retoucher une flèche rouge ne coûte plus de goutte.']],
    sudoku: [['n', 'Un bouton Indice qui montre où regarder, sans donner le chiffre.'], ['m', 'Les bravos sont sous les chiffres, les notes sont plus grandes, et tes records s’enrichissent.'], ['c', 'Plus de compliment juste après une erreur, et une case fausse se corrige d’un toucher.']],
    hospital: [['m', 'Les nouveautés attendent dans une pastille : plus de fenêtre en pleine urgence.'], ['m', 'Plus coriace après la première étape, avec des objectifs qui repartent de zéro.'], ['c', 'Étape bloquée à 100 %, mauvaise personne embauchée et tuto : réparés. Une embauche s’annule le jour même.']],
    tower: [['m', 'Une pièce se cale toute seule dans la place libre, et chaque refus est expliqué.'], ['m', 'Le prix complet et les gênes s’affichent avant de payer. La barre du haut ne bouge plus.'], ['c', 'Tuto, neige sur l’enseigne et température : réparés.']],
    ant: [['n', 'Pendant un raid, c’est toi qui décides quoi faire.'], ['n', 'Un bouton Labo, les métiers en chiffres, et le détail de la nourriture en touchant les compteurs.'], ['m', 'Un doigt déplace la vue même en plaçant une chambre.'], ['c', 'Tuto réparé, et repartir du bout d’un tunnel le prolonge.']] } },
  { n: 20, d: '27 décembre', t: 'Tout au même endroit', j: Object.fromEntries(['hospital', 'tower', 'ant', 'fleches', 'sudoku'].map(k => [k, [['m', 'Une seule fenêtre Réglages (la roue crantée), en pictos, et une maison pour revenir aux jeux.'], ...(k === 'fleches' || k === 'sudoku' ? [] : [['m', 'Plus simple au début : on ne voit que ce qui est débloqué, et le palier suivant.']])]])) },
  { n: 19, d: '27 décembre', t: 'La fourmilière aux lanternes', j: {
    ant: [['n', 'Un vrai dôme de terre dans un jardin géant, la nuit, avec des lanternes et des chambres éclairées inspirées de la Corée.'], ['n', 'De toutes nouvelles fourmis, rondes et souriantes, avec une tenue par métier.'], ['m', 'Image nette à tous les zooms, et des couches de terre qu’on traverse en zoomant.']],
    tower: [['n', 'Quatre saisons de six jours : rentrée, chauffage en hiver, réputation au printemps, canicules en été.'], ['n', 'Défi Tour verte : cinq feuilles sur six donnent un label qui rapporte chaque jour. Dans Étoiles.'], ['m', 'L’onglet Équiper est rangé en trois petits onglets.']],
    hospital: [['m', 'Équipe et Objectifs sont rangés en onglets, avec beaucoup moins de texte.']] } },
  { n: 17, d: '27 décembre', t: 'La grande mise à jour', j: {
    hospital: [['n', 'Une vraie voix pour les annonces, et plus de 30 nouvelles bêtises de la direction.'], ['n', 'Des sons propres à chaque pièce : approche-toi pour les entendre. Réglable dans Suivi, Comptes.'], ['n', 'Ton terrain s’agrandit gratuitement en passant certaines étapes.'], ['m', 'Fini les rayons de lumière. Le labo arrive plus tôt, et les patients deviennent plus exigeants à chaque étape.']],
    tower: [['n', 'Déplace une pièce au lieu de la démolir, pour un cinquième de son prix.'], ['n', 'Chaque étoile élargit un peu ton terrain, et une prime tombe tous les 20 étudiants.'], ['m', 'Les étoiles demandent moins d’étudiants.']],
    ant: [['n', 'L’aventure continue après le nid rouge : hiver, étable à pucerons, bibliothèque, foyer et salle d’envol pour fonder d’autres colonies.'], ['n', 'Chaque chambre s’améliore jusqu’à trois étoiles, et trois nouvelles recherches donnent un usage au savoir.']],
    fleches: [['m', 'Bien plus dur : des flèches longues et emmêlées, et plus de piles qui partent d’un coup. La grille en cours repart du début.']] } },
  { n: 16, d: '27 décembre', t: 'On t’explique tout', j: {
    hospital: [['n', 'Un tuto guidé au début de chaque partie : une consigne à la fois, une flèche sur la prochaine chose à toucher. À revoir quand tu veux, dans le menu ☰.']], tower: [['n', 'Un tuto guidé au début de chaque partie : une consigne à la fois, une flèche sur la prochaine chose à toucher. À revoir quand tu veux, dans le menu ☰.']], ant: [['n', 'Un tuto guidé au début de chaque partie : une consigne à la fois, une flèche sur la prochaine chose à toucher. À revoir quand tu veux, dans le menu ☰.']] } },
  { n: 15, d: '27 décembre', t: 'Hospital voit grand', j: {
    hospital: [['n', 'Tout nouveau style : couleurs aquarelle, lumière du matin, haies et cerisiers.'], ['n', '5 salles de soin et 12 maladies de plus, de la fièvre du samedi soir à la lévitation.'], ['n', 'De quoi dépenser : 8 grands projets, 4 agrandissements du terrain, 3 étoiles d’équipement par salle.'], ['n', 'Un onglet Objets, avec horloge, radio, ventilateur… Chacun s’améliore deux fois : touche-le une fois posé.'], ['m', 'Le labo ouvre de nouvelles salles de soin en avance et améliore les traitements.'], ['m', 'Trois étapes de plus, et un déblocage toutes les 2 ou 3 minutes.']] } },
  { n: 14, d: '27 décembre', t: 'Arrows se corse', j: {
    fleches: [['m', 'La difficulté monte vraiment : grilles jusqu’à 28 × 38, plus de cent flèches, et de moins en moins de départs possibles. Un pic tous les 5 niveaux.'], ['n', 'Zoome et promène-toi à deux doigts. « Tout voir » revient à la grille entière.'], ['m', 'Sur une grande grille, un toucher de loin zoome au lieu de te coûter une goutte.']] } },
  { n: 13, d: '27 décembre', t: 'Colony s’illumine', j: {
    ant: [['n', 'Tout nouveau décor : terre bleu nuit, chaque chambre a sa lumière, et creuser fait reculer l’ombre.'], ['n', 'Les fourmis ont été entièrement redessinées. Le métier se voit : lanterne dorée, foulard, fleur ou casque-feuille.']] } },
  { n: 12, d: '27 décembre', t: 'Hospital passe la vitesse supérieure', j: {
    hospital: [['m', 'Étapes plus courtes, internes formés plus vite, et nouvelles salles débloquées dès 3 patients soignés.'], ['n', 'Le pourcentage d’avancement de l’étape s’affiche en haut de l’écran.'], ['c', 'Les mises à jour arrivent maintenant même si tu restes dans un jeu.']],
    ant: [['m', 'Saisons plus courtes, avec leur pourcentage d’avancement.']] } },
  { n: 11, d: '27 décembre', t: 'Tower passe sous presse', j: {
    tower: [['n', 'Nouveau style d’affiche rétro : dix-huit encres, papiers peints à gros motifs, ciel tramé, enseigne lumineuse la nuit. Ta partie n’a pas bougé.'], ['m', 'Une couleur par famille de pièces : ocre pour les cours, corail pour les repas, bleu canard pour la vie.']] } },
  { n: 10, d: '27 décembre', t: 'Les messages passent dans le jeu', j: {
    tower: [['n', 'Les gains et les pertes s’écrivent là où ils arrivent : +9 repas, −9 moral, +12 loisir… Zoome à midi pour les voir.'], ['n', 'Grandes bannières pour les événements. Tu en as raté une ? Le Journal est dans le bouton à trois barres.'], ['n', 'Marre des mêmes imprévus ? Contrat des cuisiniers, plomberie neuve, panneaux solaires : cher, mais réglé pour de bon. Dans Pièces, Équiper.']],
    hospital: [['n', '+1 soigné, −2 réputation : les chiffres apparaissent au-dessus des patients. Bannières et Journal aussi.']],
    ant: [['n', 'Même principe : récoltes et combats en chiffres, raids en grande bannière, et un Journal.']] } },
  { n: 9, d: '27 décembre', t: 'Coup de chaud sur la tour', j: {
    tower: [['n', 'Canicules annoncées deux jours avant, et température étage par étage. Plus c’est haut, plus il fait chaud.'], ['n', 'Onglet Équiper, dans Pièces : fenêtres, stores, toit végétalisé et clims. Mais les clims réchauffent le quartier !'], ['m', 'Une pièce trop chère affiche ce qu’il te manque. Un cadenas signale celles qui ne sont pas encore débloquées.'], ['m', 'Les réparations et primes imprévues coûtent un tiers de moins.']],
    hospital: [['m', 'Même chose pour les pièces trop chères ou encore verrouillées.']],
    ant: [['m', 'Même chose pour les chambres.']] } },
  { n: 8, d: '27 décembre', t: 'Des jauges plus parlantes', j: {
    tower: [['m', 'Dans Suivi, Capacités : chaque jauge va de « Manque » à « Trop », avec la bonne zone au milieu.'], ['c', 'Dans Suivi, Travaux : une construction n’est plus accusée d’une baisse de moral qui vient d’ailleurs.']] } },
  { n: 7, d: '27 décembre', t: 'Rejouer, et voir ses limites', j: {
    sudoku: [['c', 'Grille finie ? Une nouvelle est proposée sous la grille, au même niveau ou à un autre.']],
    hospital: [['m', 'Une barrière entoure le terrain, et un tracé jaune apparaît quand tu construis.'], ['n', 'Bouton à trois barres : reprendre, nouvelle partie ou tous les jeux. Il est aussi dans Tower et Colony.']],
    tower: [['m', 'Palissade des deux côtés, hauteur maximale indiquée, et compteur d’étages sur 29.']],
    ant: [['m', 'La fourmilière est entourée de roche. Impossible de creuser plus loin, et le jeu le dit.']] } },
  { n: 6, d: '27 décembre', t: 'Le sudoku entre en scène', j: {
    sudoku: [['n', 'Les belles déductions sont repérées et mises en scène. Plus c’est fort, plus ça se voit.'], ['n', 'Séries, lignes bouclées, chiffres terminés : la grille réagit à chaque étape.'], ['m', 'Trois vies visibles, et un vrai moment à la troisième erreur.'], ['m', 'Astuce et notes automatiques retirées, pavé de chiffres plus grand et plus facile à toucher.']] } },
  { n: 5, d: '27 décembre', t: 'Tower prend du sens', j: {
    tower: [['n', 'Le moral devient une note sur 100, répartie sur 7 besoins. Il peut redescendre, et le jeu dit pourquoi.'], ['n', 'Imprévus à trancher, défis avec prime, usure, énergie et impôts.'], ['n', 'Boulangerie, salon de thé, bar à salades et food court. Les pièces bruyantes peuvent être isolées.'], ['m', 'Tableau de bord avec 8 indicateurs, dont les étages, et un onglet Capacités.']] } },
  { n: 4, d: '27 décembre', t: 'Des internes qui progressent', j: {
    hospital: [['n', 'On voit les internes progresser, et le nombre de jours avant leur diplôme.'], ['m', 'Une pièce ou une prime se débloque tous les quelques patients soignés.'], ['m', 'Trois fois moins d’erreurs de diagnostic. Touche la salle pour voir sa fiabilité.']] } },
  { n: 3, d: '26 décembre', t: 'L’hôpital se construit comme tu veux', j: {
    hospital: [['c', 'Déplacer une salle ne l’agrandit plus : glisse-la, ou tire sur un rond pour l’agrandir.'], ['n', 'Les meubles et les bancs se déplacent et se tournent.'], ['n', 'On ouvre l’hôpital quand on est prêt, et le jeu dit qui embaucher.'], ['m', 'Les stages ont un effet visible : un éclair, et 40 % plus rapide pendant un jour.'], ['m', 'Moins de fenêtres à la suite.']] } },
  { n: 2, d: '26 décembre', t: 'Deux jeux de réflexion', j: { fleches: [['n', 'Des niveaux sans fin, tous faisables, et un défi du jour.']], sudoku: [['n', 'Quatre niveaux, notes automatiques et astuces expliquées.']] } },
  { n: 1, d: '26 décembre', t: 'Academy est née', j: { hospital: [['n', 'Un hôpital-école et ses maladies absurdes.']], tower: [['n', 'Une école dans le ciel.']], ant: [['n', 'Une colonie à nourrir et à instruire.']] } }
];
