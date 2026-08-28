// ==========================================================================
// FIRST TRUST SAVINGS & LOAN S.A. (FTSL) - MOTEUR NLP CLIENT
// Analyse d'intentions et similarité sémantique pour le chatbot bancaire
// ==========================================================================

export function normaliserTexte(texte) {
  if (!texte) return '';
  return texte
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?'"’]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const DSI_INCIDENT_KEYWORDS = [
  'mot de passe oublie', 'erreur connexion', 'compte bloque', 'application bug',
  'first trust online', 'mobile banking', 'err net', 'serveur indisponible',
  'piratage', 'fraude', 'virement bloque', 'otp non recu'
];

const MKT_HUMAN_KEYWORDS = [
  'parler a un conseiller', 'agent humain', 'conseiller', 'service client direct',
  'negociation', 'taux personnalise', 'reclamation complexe', 'litige', 'directeur',
  'derogation', 'parler a quelqu un'
];

export function analyserMessage(texteBrut, faqList = [], agencesList = []) {
  const texteNorm = normaliserTexte(texteBrut);
  const motsUtilisateur = texteNorm.split(' ').filter(m => m.length > 2);

  // 1. Détection d'entités (Lieu / Montant)
  const entites = {};
  for (const agence of agencesList) {
    if (texteNorm.includes(agence.ville.toLowerCase()) || texteNorm.includes(agence.nom.toLowerCase().replace('agence ', ''))) {
      entites.lieu = agence.ville;
      entites.agence = agence.nom;
    }
  }

  const montantMatch = texteBrut.match(/(\d+[\s\d]*)\s*(fcfa|cfa|frs|millions?|k)?/i);
  if (montantMatch) {
    entites.montant = montantMatch[0];
  }

  // 2. Détection d'incident DSI urgent (First Trust Online, Accès digital, Sécurité)
  const isDsiIncident = DSI_INCIDENT_KEYWORDS.some(kw => texteNorm.includes(kw));
  if (isDsiIncident) {
    return {
      intention: 'SignalerIncidentTechniqueDSI',
      confiance: 0.95,
      typeAction: 'transfert_dsi',
      reponseTexte: "Incident technique ou sécurité digitale détecté concernant l'application First Trust Online. Votre requête est transmise au support technique DSI pour vérification et réinitialisation d'accès.",
      suggestions: [
        'Déposer un ticket d’assistance DSI',
        'Contacter le support d’urgence (+237 233 42 15 80)',
        'Localiser l’agence la plus proche'
      ],
      entites
    };
  }

  // 3. Demande de parler à un conseiller
  const isHumanRequest = MKT_HUMAN_KEYWORDS.some(kw => texteNorm.includes(kw));
  if (isHumanRequest) {
    return {
      intention: 'DemandeConseillerHumain',
      confiance: 0.98,
      typeAction: 'transfert_mkt',
      reponseTexte: "Un conseiller de notre équipe Relation Clientèle prend la main sur cette session pour vous répondre directement. Veuillez patienter un instant...",
      suggestions: [
        'Transmettre mes coordonnées',
        'Demander une simulation de prêt',
        'Ouvrir un ticket de réclamation'
      ],
      entites
    };
  }

  // 4. Recherche dans la Base de Connaissances FAQ
  let meilleureFaq = null;
  let meilleurScore = 0;

  for (const faq of faqList) {
    let score = 0;
    const questionNorm = normaliserTexte(faq.question);
    const keywordsNorm = Array.isArray(faq.motsCles) 
      ? faq.motsCles.map(k => normaliserTexte(k))
      : (faq.motsCles || '').split(',').map(k => normaliserTexte(k.trim()));

    if (questionNorm.includes(texteNorm) || texteNorm.includes(questionNorm)) {
      score += 0.75;
    }

    for (const kw of keywordsNorm) {
      if (kw && texteNorm.includes(kw)) {
        score += 0.35;
      }
      for (const mot of motsUtilisateur) {
        if (kw && (kw.includes(mot) || mot.includes(kw))) {
          score += 0.15;
        }
      }
    }

    score = Math.min(score, 0.98);

    if (score > meilleurScore) {
      meilleurScore = score;
      meilleureFaq = faq;
    }
  }

  if (meilleureFaq && meilleurScore >= 0.35) {
    return {
      intention: `FAQ_${meilleureFaq.categorie}`,
      confiance: Math.round(meilleurScore * 100) / 100,
      typeAction: 'faq_reponse',
      reponseTexte: meilleureFaq.reponse,
      faqAssociee: meilleureFaq,
      suggestions: [
        'Comment ouvrir un compte d’épargne ?',
        'Quels sont les types de crédits ?',
        'Parler à un conseiller humain'
      ],
      entites
    };
  }

  // 5. Intention non reconnue -> fallback courtois
  return {
    intention: 'IntentionNonReconnue',
    confiance: 0.25,
    typeAction: 'clarification',
    reponseTexte: "En tant qu'Assistant Virtuel de First Trust Savings & Loan, je peux vous renseigner sur nos comptes d'épargne (rémunérés à 3,75%), nos Dépôts à Terme (DAT), nos solutions de crédit (scolaire, agricole, PME), nos services de transfert d'argent (Western Union, Ria, MoneyGram, OM/MoMo) et la banque en ligne First Trust Online.",
    suggestions: [
      'Comment ouvrir un compte d’épargne ?',
      'Quels sont les taux de crédit ?',
      'Comment fonctionne la collecte journalière ?',
      'Parler à un conseiller humain'
    ],
    entites
  };
}
