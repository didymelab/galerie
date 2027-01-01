/* TOUT LE CONTENU MODIFIABLE DE LA GALERIE EST ICI : cadres de l'entrée, cartels, offres, options, teintes, contact.
   Changer un texte entre guillemets suffit ; rien à toucher dans index.html ni dans app.js. */
window.CONTENU = {
  contact: { mail: '', whatsapp: '' },               // whatsapp : format international sans le +, ex. 33612345678

  /* le cartel de chaque client. nom et metier s'écrivent aussi sur l'écriteau, la petite plaque visible de loin à côté du cadre.
     anime: true fait vivre le film dans le cadre ; anime: false y laisse une image fixe. film : celui qu'ouvre « Voir le film » */
  oeuvres: [
    { salle: '01', nom: 'M&C', metier: 'Coiffure et ongles', lieu: 'Montigny-en-Ostrevent', anime: true, film: 'video/oeuvre-01',
      texte: 'On entre dans le salon du bout du doigt, puis on réserve.',
      infos: [['Le site', 'Sur mesure'], ['On peut', 'Prendre rendez-vous']],
      lien: 'https://mc-coiffure-maquette.netlify.app/', lienTexte: 'Visiter son site' },
    { salle: '02', nom: 'La Planche Festive', metier: 'Planches apéritives', lieu: '', anime: false, film: 'video/oeuvre-02',
      texte: 'On compose sa planche, on paie, elle est prête à l’heure.',
      infos: [['Le site', 'Sur mesure'], ['On peut', 'Commander et payer']],
      lien: '', lienTexte: 'Site bientôt en ligne' }       // coller l'adresse dans « lien » le jour de l'ouverture
  ],

  /* les quatre cadres de l'entrée. Ordinateur : de gauche à droite. Téléphone : les deux premiers en haut, les deux suivants en bas.
     titre et prix : la légende sous le cadre (prix facultatif ; titre de 20 lettres au plus, pour tenir sur téléphone).
     visuel, au choix :
       { type: 'image', src: 'img/mon-image.webp', cadrage: 'center' }         une image qui remplit le cadre
       { type: 'film', src: 'video/mon-film.mp4', affiche: 'img/mon-film.webp' }   un film muet, en boucle
       { type: 'page', src, enseigne, menu, titre, texte, bouton, pied, plein }    une petite page de site (plein: true = image de fond, texte clair)
       { type: 'esquisse', titre }                                             un dessin d'attente
     cadrage : la partie à garder, par exemple 'top' ou '50% 20%'. Image conseillée : 1080 × 1920, le sujet au milieu (le téléphone montre un cadre presque carré).
     cartel : le texte qui s'ouvre au clic. offre: 0 ou 1 montre « Ce qui est compris » ; lien + lienTexte ouvre un site ; sans rien, le bouton « En parler ». */
  cadres: [
    { titre: 'Vitrine', prix: '900 €',
      visuel: { type: 'page', src: 'img/ceramique.webp', enseigne: 'Terre et feu', menu: ['Pièces', 'L’atelier', 'Venir'], titre: 'Céramique faite main', texte: 'Bols, assiettes et vases, tournés sur place.', bouton: 'Voir les pièces', pied: 'Du mardi au samedi, 10 h à 18 h' },
      cartel: { ligne: '900 €, exemple inventé', texte: 'Un céramiste, l’essentiel : ce qu’il fait, où le trouver, comment lui écrire. Clair, rapide, agréable à lire.', offre: 0 } },
    { titre: 'Sur mesure', prix: '1 800 €',
      visuel: { type: 'page', plein: true, src: 'img/ceramique-nuit.webp', enseigne: 'Terre et feu', titre: 'Tout commence par une poignée de terre.', pied: 'Faites tourner le tour' },
      cartel: { ligne: '1 800 €, exemple inventé', texte: 'Le même céramiste, avec une idée rien qu’à lui : la pièce naît sous le doigt du visiteur.', offre: 1 } },
    { titre: 'Étude en préparation', prix: '',
      visuel: { type: 'esquisse', titre: 'Étude en préparation' },
      cartel: { ligne: '', texte: 'Une nouvelle idée se dessine ici. Elle sera accrochée bientôt.' } },
    { titre: 'Votre métier', prix: '',
      visuel: { type: 'esquisse', titre: 'Et si c’était vous ?' },
      cartel: { ligne: '', texte: 'Ce cadre est libre. Dites-moi ce que vous faites, on imagine la suite ensemble.' } }
  ],

  /* les deux panneaux de L'Atelier, et le détail qui s'ouvre au clic */
  offres: [
    { nom: 'Vitrine', prix: '900 €', phrase: 'L’essentiel de votre métier, clair et soigné.', ecart: 'Pour être trouvé et donner confiance.',
      compris: ['Vos services, vos photos, vos horaires et votre contact', 'Aussi soigné sur téléphone que sur ordinateur', 'Préparé pour qu’on vous trouve sur Google', 'Mise en ligne à votre nom, par mes soins', 'Visites comptées sans cookies, bilan au bout d’un mois', 'Le site est à vous, à vie, avec sa copie complète'] },
    { nom: 'Sur mesure', prix: '1 800 €', phrase: 'Une histoire inventée pour vous, qui se vit en faisant défiler.', ecart: 'Le double, car tout est créé pour vous.', intro: 'Tout ce qui est dans Vitrine, et en plus :',
      compris: ['Une idée inventée pour vous, jamais réutilisée', 'Une ouverture qu’on n’oublie pas', 'Une histoire qui avance avec le doigt', 'Des images et des mouvements créés pour votre métier', 'Le Reel d’ouverture offert, prêt à publier'] }
  ],
  options: ['Un Reel pour vos réseaux', 'Un espace pour changer vous-même certains contenus', 'La commande ou le paiement en ligne'],
  optionsNote: 'Prix donné avant de commencer, selon votre besoin.',
  note: 'Un seul paiement pour le site, sans abonnement chez moi. Le nom de domaine et l’hébergement se paient à part, chaque année, à votre nom.',

  /* les trois plaques debout sur l'îlot de l'entrée, de gauche à droite */
  nuancier: 'Nuancier 2027',
  teintes: [
    { nom: 'Minéral clair', hex: '#F2EFEA', role: 'Laisse respirer les photos et les textes.' },
    { nom: 'Bleu profond', hex: '#1E3246', role: 'Pose le sérieux, inspire confiance.', clair: true },
    { nom: 'Laiton chaud', hex: '#B89B6A', role: 'Attire l’œil là où il faut cliquer.' }
  ]
};
