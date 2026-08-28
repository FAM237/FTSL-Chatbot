// ==========================================================================
// FIRST TRUST SAVINGS & LOAN S.A. (FTSL) - DONNÉES INITIALES CLIENT & MÉTIER
// Établissement de Microfinance de 2ème Catégorie agréé par le MINFI & la COBAC
// Siège Social : Boulevard de la Liberté, Akwa - BP 1530 Douala, Cameroun
// Site officiel : https://www.firsttrust.online/
// ==========================================================================

export const INITIAL_UTILISATEURS = [
  {
    idUtilisateur: 'usr-1',
    matricule: 'CLT-2024-001',
    nom: 'Kamdem',
    prenom: 'Alain',
    email: 'alain.kamdem@email.com',
    telephone: '+237 699 12 34 56',
    role: 'client',
    departement: 'Particuliers & Entreprises',
    fonction: 'Client Titulaire Compte Épargne & Prêt',
    statut: 'Actif',
    agenceRattachement: 'Agence Siège Social Akwa',
    derniereConnexion: 'Aujourd’hui 10:45',
    droits: {
      peutGererUtilisateurs: false,
      peutAttribuerRoles: false,
      peutGererFaqNlp: false,
      peutGererAgences: false,
      peutExporterStats: false,
      peutChatterClient: false,
      peutUtiliserCopilot: false
    }
  },
  {
    idUtilisateur: 'usr-2',
    matricule: 'MKT-7809',
    nom: 'Njoya',
    prenom: 'Chantal',
    email: 'chantal.njoya@firsttrust-sa.com',
    telephone: '+237 670 11 22 33',
    role: 'agent_mkt',
    departement: 'Relation Clientèle',
    fonction: 'Conseillère Relation Client & Traitement Tickets',
    statut: 'Actif',
    agenceRattachement: 'Agence Siège Social Akwa',
    derniereConnexion: 'Aujourd’hui 08:00',
    droits: {
      peutGererUtilisateurs: false,
      peutAttribuerRoles: false,
      peutGererFaqNlp: false,
      peutGererAgences: false,
      peutExporterStats: true,
      peutChatterClient: true,
      peutUtiliserCopilot: true
    }
  },
  {
    idUtilisateur: 'usr-3',
    matricule: 'MKT-4412',
    nom: 'Manga',
    prenom: 'Paul',
    email: 'paul.manga@firsttrust-sa.com',
    telephone: '+237 691 44 55 66',
    role: 'agent_mkt',
    departement: 'Relation Clientèle',
    fonction: 'Conseiller Commercial & Support Digital',
    statut: 'Actif',
    agenceRattachement: 'Agence Yaoundé Bastos',
    derniereConnexion: 'Hier 16:45',
    droits: {
      peutGererUtilisateurs: false,
      peutAttribuerRoles: false,
      peutGererFaqNlp: false,
      peutGererAgences: false,
      peutExporterStats: true,
      peutChatterClient: true,
      peutUtiliserCopilot: true
    }
  },
  {
    idUtilisateur: 'usr-4',
    matricule: 'DIR-MKT-01',
    nom: 'Eboumbou',
    prenom: 'Roger',
    email: 'roger.eboumbou@firsttrust-sa.com',
    telephone: '+237 699 88 77 66',
    role: 'directeur_mkt',
    departement: 'Direction Marketing',
    fonction: 'Directeur Marketing & Développement Commercial (Admin)',
    statut: 'Actif',
    agenceRattachement: 'Direction Générale FTSL',
    derniereConnexion: 'Aujourd’hui 09:15',
    droits: {
      peutGererUtilisateurs: true,
      peutAttribuerRoles: false,
      peutGererFaqNlp: false,
      peutGererAgences: false,
      peutExporterStats: true,
      peutChatterClient: true,
      peutUtiliserCopilot: true
    }
  },
  {
    idUtilisateur: 'usr-5',
    matricule: 'DSI-DIR-001',
    nom: 'Mbarga',
    prenom: 'Jean-Luc (Dr.)',
    email: 'jl.mbarga@firsttrust-sa.com',
    telephone: '+237 699 00 11 22',
    role: 'super_admin_dsi',
    departement: 'DSI & Sécurité',
    fonction: 'Directeur des Systèmes d’Information & RSSI',
    statut: 'Actif',
    agenceRattachement: 'Centre Serveur & Direction Générale',
    derniereConnexion: 'En ligne',
    droits: {
      peutGererUtilisateurs: true,
      peutAttribuerRoles: true,
      peutGererFaqNlp: true,
      peutGererAgences: true,
      peutExporterStats: true,
      peutChatterClient: true,
      peutUtiliserCopilot: true
    }
  },
  {
    idUtilisateur: 'usr-6',
    matricule: 'DSI-2024-08',
    nom: 'Talla',
    prenom: 'Christian',
    email: 'christian.talla@firsttrust-sa.com',
    telephone: '+237 671 22 33 44',
    role: 'super_admin_dsi',
    departement: 'DSI & Sécurité',
    fonction: 'Ingénieur Systèmes, Plateforme Online & Sécurité Réseau',
    statut: 'Actif',
    agenceRattachement: 'Direction DSI',
    derniereConnexion: 'En ligne',
    droits: {
      peutGererUtilisateurs: true,
      peutAttribuerRoles: true,
      peutGererFaqNlp: true,
      peutGererAgences: true,
      peutExporterStats: true,
      peutChatterClient: true,
      peutUtiliserCopilot: true
    }
  }
];

export const INITIAL_AGENCES = [
  {
    idAgence: 1,
    nom: 'Agence Siège Social Akwa',
    adresse: 'Boulevard de la Liberté / Rue Pau, Akwa',
    ville: 'Douala',
    quartier: 'Akwa',
    telephone: '+237 233 42 15 80',
    email: 'siege.akwa@firsttrust.online',
    horaires: 'Lun - Ven: 07h30 - 17h00 | Sam: 08h30 - 13h00',
    responsable: 'M. Kamga Jean',
    servicesDisponibles: ['Ouverture de compte', 'Épargne & DAT', 'Crédit PME & Particuliers', 'Western Union & MoneyGram', 'Ria & OM / MoMo', 'Collecte Journalière', 'First Trust Online']
  },
  {
    idAgence: 2,
    nom: 'Agence Yaoundé Bastos',
    adresse: 'Face Ambassade du Nigéria, Bastos',
    ville: 'Yaoundé',
    quartier: 'Bastos',
    telephone: '+237 222 20 45 12',
    email: 'bastos@firsttrust.online',
    horaires: 'Lun - Ven: 07h30 - 17h00 | Sam: 08h30 - 13h00',
    responsable: 'Mme Ngo Bisseck',
    servicesDisponibles: ['Épargne & Placements', 'Crédits Professionnels', 'Transferts Internationaux', 'First Trust Online', 'Guichet Mobile Money']
  },
  {
    idAgence: 3,
    nom: 'Agence Douala Bonanjo',
    adresse: 'Rue des Banques, Quartier Administratif Bonanjo',
    ville: 'Douala',
    quartier: 'Bonanjo',
    telephone: '+237 233 43 10 20',
    email: 'bonanjo@firsttrust.online',
    horaires: 'Lun - Ven: 08h00 - 16h30',
    responsable: 'M. Ewane Patrick',
    servicesDisponibles: ['Comptes Entreprises', 'Cautions de Marchés', 'Dépôts à Terme', 'Virements & Transferts']
  },
  {
    idAgence: 4,
    nom: 'Agence Douala Bonamoussadi',
    adresse: 'Carrefour Bonamoussadi, face marché',
    ville: 'Douala',
    quartier: 'Bonamoussadi',
    telephone: '+237 233 47 18 90',
    email: 'bonamoussadi@firsttrust.online',
    horaires: 'Lun - Ven: 07h30 - 17h00 | Sam: 08h30 - 13h00',
    responsable: 'M. Foko Martin',
    servicesDisponibles: ['Collecte Journalière Marché', 'Épargne sur Livret', 'Crédit Scolaire & Consommation', 'Western Union', 'Orange Money & MTN MoMo']
  },
  {
    idAgence: 5,
    nom: 'Agence Douala Ndokoti',
    adresse: 'Carrefour Ndokoti, Immeuble First Trust',
    ville: 'Douala',
    quartier: 'Ndokoti',
    telephone: '+237 233 40 55 12',
    email: 'ndokoti@firsttrust.online',
    horaires: 'Lun - Ven: 07h30 - 17h00 | Sam: 08h30 - 13h00',
    responsable: 'Mme Tagne Viviane',
    servicesDisponibles: ['Financement PME & Artisans', 'Épargne Populaire', 'Transferts Nationaux & Internationaux', 'First Trust Online']
  },
  {
    idAgence: 6,
    nom: 'Agence Yaoundé Avenue Kennedy',
    adresse: 'Avenue Kennedy, Centre Commercial',
    ville: 'Yaoundé',
    quartier: 'Centre-Ville',
    telephone: '+237 222 23 88 40',
    email: 'kennedy@firsttrust.online',
    horaires: 'Lun - Ven: 07h30 - 17h00 | Sam: 08h30 - 13h00',
    responsable: 'M. Mbida Alexis',
    servicesDisponibles: ['Guichet Rapide Transferts', 'Épargne & DAT', 'Crédit aux Salariés', 'Ria & MoneyGram']
  },
  {
    idAgence: 7,
    nom: 'Agence Bafoussam Centre',
    adresse: 'Carrefour Total, Centre Commercial Marché A',
    ville: 'Bafoussam',
    quartier: 'Centre-Ville',
    telephone: '+237 233 44 22 11',
    email: 'bafoussam@firsttrust.online',
    horaires: 'Lun - Ven: 07h30 - 16h30 | Sam: 08h30 - 13h00',
    responsable: 'M. Tchoumtchoua Guy',
    servicesDisponibles: ['Crédit Campagne Agricole (Café/Cacao)', 'Microfinance & Épargne', 'Collecte de Marché', 'Transfert d’Argent']
  },
  {
    idAgence: 8,
    nom: 'Agence Bamenda Commercial',
    adresse: 'Commercial Avenue, Down Town',
    ville: 'Bamenda',
    quartier: 'Commercial Avenue',
    telephone: '+237 233 36 14 02',
    email: 'bamenda@firsttrust.online',
    horaires: 'Lun - Ven: 08h00 - 16h00 | Sam: 08h30 - 12h30',
    responsable: 'M. Ngu Peter',
    servicesDisponibles: ['Savings & Loans', 'Business Credits', 'Money Transfer (Western Union, Ria)', 'Mobile Money']
  },
  {
    idAgence: 9,
    nom: 'Agence Garoua Plateau',
    adresse: 'Avenue des Banques, Quartier Commercial',
    ville: 'Garoua',
    quartier: 'Plateau',
    telephone: '+237 222 27 10 05',
    email: 'garoua@firsttrust.online',
    horaires: 'Lun - Ven: 07h30 - 15h30',
    responsable: 'M. Abba Ousmanou',
    servicesDisponibles: ['Crédit Campagne Coton & Bétail', 'Compte Épargne Rémunéré', 'Transfert d’Argent International']
  }
];

export const INITIAL_FAQ = [
  {
    idFaq: 1,
    question: 'Comment ouvrir un compte d’épargne chez First Trust Savings & Loan ?',
    reponse: 'Pour ouvrir un compte d’épargne sur livret chez First Trust, présentez-vous dans l\'une de nos agences avec : 1) Votre CNI valide (ou passeport), 2) Deux photos 4x4 récentes, 3) Un plan de localisation certifié de votre domicile, 4) Un versement initial de 25 000 FCFA. Votre livret vous est délivré immédiatement avec accès à First Trust Online.',
    categorie: 'Épargne & Placements',
    motsCles: ['ouvrir', 'ouverture', 'compte', 'epargne', 'pieces', 'documents', 'depot initial', 'cni', 'conditions'],
    frequenceUtilisation: 198,
    derniereMiseAJour: '2026-08-25'
  },
  {
    idFaq: 2,
    question: 'Quels sont les taux de rémunération de l’épargne et des Dépôts à Terme (DAT) ?',
    reponse: 'Chez First Trust, votre compte sur livret est rémunéré à un taux attractif de 3,75% net par an (calculé par quinzaine et exonéré d\'impôt). Pour les Dépôts à Terme (DAT) et Bons de Caisse, les taux sont négociables de 5% à 8% l\'an selon le montant (dès 1 000 000 FCFA) et la durée (6 à 36 mois).',
    categorie: 'Épargne & Placements',
    motsCles: ['taux', 'epargne', 'remuneration', 'interet', 'dat', 'depot a terme', 'bon de caisse', 'placement', 'cobac'],
    frequenceUtilisation: 175,
    derniereMiseAJour: '2026-08-25'
  },
  {
    idFaq: 3,
    question: 'Comment fonctionne le service de Collecte Journalière d\'épargne ?',
    reponse: 'La Collecte Journalière First Trust est conçue pour les commerçants, artisans et revendeurs des marchés. Un agent collecteur assermenté et muni d\'un terminal sécurisé passe chaque jour sur votre lieu de travail pour collecter vos versements d\'épargne et les créditer en temps réel sur votre compte.',
    categorie: 'Épargne & Placements',
    motsCles: ['collecte journaliere', 'ramassage epargne', 'tontine', 'marche', 'commercants', 'agent collecteur', 'epargne quotidienne'],
    frequenceUtilisation: 130,
    derniereMiseAJour: '2026-08-25'
  },
  {
    idFaq: 4,
    question: 'Quels sont les types de crédits et financements accordés par First Trust ?',
    reponse: 'First Trust propose : le Crédit Scolaire & Rentrée Académique, l\'Avance sur Salaire (déblocage en 24h), le Prêt à la Consommation & Équipement, le Crédit de Campagne Agricole (Cacao, Café, Coton), le Crédit Fonds de Roulement pour PME, et les Cautions de Marchés Publics.',
    categorie: 'Crédits & Financements',
    motsCles: ['credit', 'pret', 'emprunt', 'financement', 'credit scolaire', 'avance sur salaire', 'pret consommation', 'campagne agricole', 'credit pme', 'caution'],
    frequenceUtilisation: 215,
    derniereMiseAJour: '2026-08-25'
  },
  {
    idFaq: 5,
    question: 'Quelles sont les pièces et conditions requises pour obtenir un crédit ?',
    reponse: 'Conditions : Avoir un compte actif chez First Trust depuis au moins 3 mois, fournir vos 3 derniers bulletins de paie et attestation de virement irrévocable (pour les salariés) ou états financiers/registre de commerce (pour les entreprises), une copie de CNI et une garantie (caution solidaire, nantissement ou hypothèque selon montant).',
    categorie: 'Crédits & Financements',
    motsCles: ['conditions credit', 'pieces pret', 'dossier pret', 'bulletin de paie', 'garantie credit', 'caution pret', 'avoir un credit'],
    frequenceUtilisation: 160,
    derniereMiseAJour: '2026-08-25'
  },
  {
    idFaq: 6,
    question: 'Quels sont les services de transfert d\'argent disponibles aux guichets First Trust ?',
    reponse: 'First Trust est partenaire des plus grands réseaux mondiaux et nationaux : Western Union, MoneyGram, Ria Financial, WorldRemit, First Transfert National, ainsi que les dépôts et retraits Orange Money et MTN Mobile Money disponibles dans toutes nos agences 6j/7.',
    categorie: 'Transferts d\'argent',
    motsCles: ['transfert d argent', 'western union', 'moneygram', 'ria', 'worldremit', 'orange money', 'mtn momo', 'envoi argent', 'retrait'],
    frequenceUtilisation: 185,
    derniereMiseAJour: '2026-08-25'
  },
  {
    idFaq: 7,
    question: 'Comment accéder à mes comptes sur First Trust Online et l\'application mobile ?',
    reponse: 'Rendez-vous sur www.firsttrust.online ou téléchargez l\'application First Trust Mobile. Connectez-vous avec votre identifiant client et votre mot de passe secret pour consulter vos soldes, télécharger vos RIB et relevés, et effectuer des virements compte à compte 24h/24.',
    categorie: 'Services Digitaux',
    motsCles: ['first trust online', 'application mobile', 'mobile banking', 'consulter solde', 'rib', 'virement en ligne', 'releve bancaire'],
    frequenceUtilisation: 145,
    derniereMiseAJour: '2026-08-25'
  },
  {
    idFaq: 8,
    question: 'Où se trouvent les agences First Trust et quels sont leurs horaires d\'ouverture ?',
    reponse: 'Agences First Trust : Douala (Akwa Siège, Bonanjo, Ndokoti, Bonamoussadi), Yaoundé (Bastos, Avenue Kennedy, Mokolo), Bafoussam, Bamenda, Garoua. Horaires : Lundi au Vendredi de 07h30 à 17h00 et Samedi de 08h30 à 13h00.',
    categorie: 'Agences & Horaires',
    motsCles: ['agences', 'horaires agence', 'adresse agence', 'douala', 'yaounde', 'bafoussam', 'bamenda', 'akwa', 'bastos', 'samedi', 'ouverture'],
    frequenceUtilisation: 190,
    derniereMiseAJour: '2026-08-25'
  }
];

export const INITIAL_DEMANDES = [
  {
    idDemande: 'TK-FTSL-2024-001',
    matriculeClt: 'CLT-2024-001',
    clientNom: 'Alain Kamdem',
    clientTelephone: '+237 699 12 34 56',
    clientEmail: 'alain.kamdem@email.com',
    serviceSouhaite: 'Crédits & Financements',
    objet: 'Demande de crédit d’équipement 5 000 000 FCFA',
    description: 'Besoin d’un financement pour achat d’un nouveau camion de livraison pour mon commerce à Akwa.',
    statut: 'En cours',
    priorite: 'Haute',
    dateDepot: '2026-08-25 08:48',
    idAgence: 1,
    nomAgence: 'Agence Siège Social Akwa',
    traitePar: 'Chantal Njoya (MKT)',
    notesInternes: 'Client éligible, justificatifs d’activité commerciale et 3 derniers relevés de compte reçus.'
  },
  {
    idDemande: 'TK-FTSL-2024-002',
    matriculeClt: 'CLT-2024-002',
    clientNom: 'Marie-Louise Ngo Bakang',
    clientTelephone: '+237 677 88 99 00',
    clientEmail: 'ml.ngobakang@email.com',
    serviceSouhaite: 'Services Digitaux',
    objet: 'Réinitialisation mot de passe First Trust Online',
    description: 'Mon accès à l\'application First Trust Online est verrouillé suite à 3 tentatives de mot de passe erroné.',
    statut: 'Transféré DSI',
    priorite: 'Normale',
    dateDepot: '2026-08-25 09:10',
    idAgence: 2,
    nomAgence: 'Agence Yaoundé Bastos',
    traitePar: 'Christian Talla (DSI)',
    notesInternes: 'Identité vérifiée par CNI. Lien de réinitialisation sécurisé envoyé par SMS et email.'
  },
  {
    idDemande: 'TK-FTSL-2024-003',
    matriculeClt: 'CLT-2024-003',
    clientNom: 'Ibrahim Aboubakar',
    clientTelephone: '+237 690 45 67 89',
    clientEmail: 'i.aboubakar@email.com',
    serviceSouhaite: 'Épargne & Placements',
    objet: 'Ouverture compte Dépôt à Terme (DAT) 10 000 000 FCFA',
    description: 'Demande de rendez-vous avec un conseiller pour souscription d\'un placement DAT sur 18 mois.',
    statut: 'Nouveau',
    priorite: 'Haute',
    dateDepot: '2026-08-25 09:45',
    idAgence: 1,
    nomAgence: 'Agence Siège Social Akwa',
    traitePar: null,
    notesInternes: 'Nouveau dossier DAT à assigner à un conseiller commercial.'
  }
];

export const INITIAL_AUDIT_LOGS = [
  {
    idLog: 'log-101',
    horodatage: '2026-08-25 08:30:15',
    auteurMatricule: 'DSI-DIR-001',
    auteurNom: 'Dr. Mbarga Jean-Luc',
    roleAuteur: 'super_admin_dsi',
    action: 'Attribution de rôle',
    details: 'Attribution du rôle "agent_mkt" pour Paul Manga (MKT-4412)',
    type: 'role_change'
  },
  {
    idLog: 'log-102',
    horodatage: '2026-08-25 09:12:40',
    auteurMatricule: 'DSI-2024-08',
    auteurNom: 'Christian Talla',
    roleAuteur: 'super_admin_dsi',
    action: 'Supervision First Trust Online',
    details: 'Vérification de sécurité et synchronisation du serveur First Trust Online : 100% opérationnel',
    type: 'system'
  },
  {
    idLog: 'log-103',
    horodatage: '2026-08-25 10:15:02',
    auteurMatricule: 'MKT-7809',
    auteurNom: 'Chantal Njoya',
    roleAuteur: 'agent_mkt',
    action: 'Prise en charge Client',
    details: 'Prise en charge de la session SES-901 (Alain Kamdem - Demande Crédit PME)',
    type: 'session_takeover'
  }
];

export const INITIAL_SESSIONS = [
  {
    idSession: 'SES-901',
    clientNom: 'Alain Kamdem',
    clientTelephone: '+237 699 12 34 56',
    matriculeClt: 'CLT-2024-001',
    horodatageDebut: '10:45',
    statut: 'prise_en_charge',
    agentEnCharge: 'Chantal Njoya',
    derniereActivite: 'Il y a 2 min',
    derniereIntention: 'DemandeCredit'
  },
  {
    idSession: 'SES-902',
    clientNom: 'Marie-Louise Ngo Bakang',
    clientTelephone: '+237 677 88 99 00',
    matriculeClt: 'CLT-2024-002',
    horodatageDebut: '11:15',
    statut: 'en_attente_agent',
    agentEnCharge: null,
    derniereActivite: 'Il y a 5 min',
    derniereIntention: 'SupportDigital'
  },
  {
    idSession: 'SES-903',
    clientNom: 'Fadimatou Abdou',
    clientTelephone: '+237 699 12 34 56',
    matriculeClt: 'CLT-2024-003',
    horodatageDebut: '08:15',
    statut: 'active',
    agentEnCharge: null,
    derniereActivite: 'À l’instant',
    derniereIntention: 'InfoOuvertureCompte'
  }
];

export const INITIAL_SESSION_MESSAGES = {
  'SES-901': [
    {
      idMessage: 'm-1',
      idSession: 'SES-901',
      contenu: 'Bonjour, bienvenue sur le service client First Trust Savings & Loan. En quoi puis-je vous orienter aujourd’hui ?',
      horodatage: '10:45',
      emetteur: 'bot',
      nomEmetteur: 'Assistant FTSL'
    },
    {
      idMessage: 'm-2',
      idSession: 'SES-901',
      contenu: 'Bonjour, je souhaite contracter un crédit d\'équipement de 5 millions FCFA pour renouveler le matériel de mon commerce à Akwa.',
      horodatage: '10:46',
      emetteur: 'client',
      nomEmetteur: 'Alain Kamdem'
    },
    {
      idMessage: 'm-3',
      idSession: 'SES-901',
      contenu: 'Pour un crédit d’équipement PME de 5 000 000 FCFA, nos conseillers vous accompagnent avec des taux compétitifs. Je vous mets en relation avec Mme Chantal Njoya de notre département Relation Clientèle.',
      horodatage: '10:46',
      emetteur: 'bot',
      nomEmetteur: 'Assistant FTSL'
    },
    {
      idMessage: 'm-4',
      idSession: 'SES-901',
      contenu: 'Bonjour M. Kamdem, je suis Chantal Njoya, conseillère clientèle. J’ai bien reçu votre demande et ouvert le ticket TK-FTSL-2024-001 pour étude de votre dossier.',
      horodatage: '10:48',
      emetteur: 'employe',
      nomEmetteur: 'Chantal Njoya (MKT)'
    }
  ],
  'SES-902': [
    {
      idMessage: 'm-201',
      idSession: 'SES-902',
      contenu: 'Bonjour, bienvenue sur l’assistance First Trust.',
      horodatage: '11:15',
      emetteur: 'bot',
      nomEmetteur: 'Assistant FTSL'
    },
    {
      idMessage: 'm-202',
      idSession: 'SES-902',
      contenu: 'Mon application First Trust Online refuse mon mot de passe.',
      horodatage: '11:16',
      emetteur: 'client',
      nomEmetteur: 'Marie-Louise Ngo Bakang'
    },
    {
      idMessage: 'm-203',
      idSession: 'SES-902',
      contenu: 'Demande technique détectée. Un ticket a été ouvert pour le service DSI afin de réinitialiser vos identifiants.',
      horodatage: '11:16',
      emetteur: 'bot',
      nomEmetteur: 'Assistant FTSL'
    }
  ],
  'SES-903': [
    {
      idMessage: 'm-301',
      idSession: 'SES-903',
      contenu: 'Bonjour ! Je suis l\'assistant virtuel officiel de First Trust Savings & Loan. Comment puis-je vous orienter aujourd\'hui ?',
      horodatage: '08:15',
      emetteur: 'bot',
      nomEmetteur: 'Assistant Virtuel FTSL'
    },
    {
      idMessage: 'm-302',
      idSession: 'SES-903',
      contenu: 'Bonjour, comment ouvrir un compte d\'épargne et les pièces nécessaires ?',
      horodatage: '08:16',
      emetteur: 'client',
      nomEmetteur: 'Fadimatou Abdou'
    },
    {
      idMessage: 'm-303',
      idSession: 'SES-903',
      contenu: 'Pour ouvrir un compte d’épargne First Trust, présentez-vous dans l\'agence la plus proche muni de : votre CNI valide, 2 photos 4x4, un plan de localisation et un versement initial de 25 000 FCFA.',
      horodatage: '08:16',
      emetteur: 'bot',
      nomEmetteur: 'Assistant Virtuel FTSL'
    }
  ]
};

// Catégories et suggestions de questions pour le client (Sans carte ni GAB)
export const CLIENT_SUGGESTION_TOPICS = [
  {
    id: 'epargne',
    titre: 'Comptes & Épargne',
    icone: 'landmark',
    couleur: 'var(--primary)',
    questions: [
      'Comment ouvrir un compte d’épargne chez First Trust ?',
      'Quels sont les taux de rémunération de l’épargne et des DAT ?',
      'Comment fonctionne la collecte journalière d\'épargne ?',
      'Quel est le montant minimum du versement initial ?'
    ]
  },
  {
    id: 'credit',
    titre: 'Prêts & Crédits',
    icone: 'bar-chart-3',
    couleur: 'var(--accent-dark)',
    questions: [
      'Quels sont les types de crédits et prêts proposés ?',
      'Quelles sont les pièces et conditions pour un crédit ?',
      'Comment fonctionne l\'avance sur salaire en 24h ?',
      'Proposez-vous du crédit scolaire ou de campagne agricole ?'
    ]
  },
  {
    id: 'transferts',
    titre: 'Transferts d\'Argent',
    icone: 'send',
    couleur: '#15803d',
    questions: [
      'Quels sont les services de transfert d\'argent disponibles ?',
      'Puis-je effectuer des dépôts et retraits Orange Money & MTN MoMo ?',
      'Quels sont les frais de transfert Western Union ou Ria ?'
    ]
  },
  {
    id: 'digital',
    titre: 'First Trust Online',
    icone: 'smartphone',
    couleur: 'var(--purple-700)',
    questions: [
      'Comment accéder à mes comptes sur First Trust Online ?',
      'Mot de passe oublié sur mon application mobile banking',
      'Comment télécharger mon relevé bancaire ou mon RIB en ligne ?'
    ]
  },
  {
    id: 'agences',
    titre: 'Agences & Horaires',
    icone: 'map-pin',
    couleur: '#0284c7',
    questions: [
      'Où se trouvent les agences First Trust et quels sont leurs horaires ?',
      'Quelles sont les agences ouvertes le samedi matin ?',
      'Quelle est l\'adresse du Siège Social à Douala ?'
    ]
  }
];

export const INITIAL_INTERSERVICE_MESSAGES = [
  {
    idInterMsg: 'int-001',
    idDemande: 'TK-FTSL-2024-002',
    idSession: 'SES-902',
    clientNom: 'Marie-Louise Ngo Bakang',
    emetteurService: 'DSI',
    auteurMatricule: 'DSI-2024-08',
    auteurNom: 'Christian Talla (Ingénieur DSI)',
    horodatage: '11:25',
    contenu: 'Diagnostic First Trust Online : Le compte de la cliente a été déverrouillé et un code de sécurité temporaire transmis par SMS.',
    consigneMkt: 'Informer la cliente qu’elle peut se reconnecter et personnaliser son mot de passe.',
    statutDsi: 'Solution Validée DSI',
    statutRetourClient: 'Transmis au client',
    dateTransmissionClient: '11:30'
  }
];
