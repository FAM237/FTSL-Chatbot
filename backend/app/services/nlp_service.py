"""
========================================================================================
FIRST TRUST SAVINGS & LOAN S.A. - MOTEUR NLP INTELLIGENT (nlp_service.py)
========================================================================================
Ce service analyse les messages des clients en langage naturel (Français/Cameroun).
Il est conçu pour être très facile à lire et modifier (niveau débutant), tout en
offrant une rapidité et une précision de niveau professionnel (senior) :
1. Nettoyage et suppression des accents (pour que "épargne" = "epargne").
2. Détection immédiate des alertes techniques/monétiques (orientées vers la DSI).
3. Détection des demandes d'escalade vers un conseiller humain (Direction Marketing).
4. Recherche par pertinence pondérée dans la base de connaissances FAQ.
"""

import re
import unicodedata


def normaliser_texte(texte: str) -> str:
    """
    Nettoie une phrase pour faciliter la recherche sémantique :
    - Retire les accents (ex: "Épargne" -> "epargne")
    - Met en minuscules
    - Supprime la ponctuation inutile
    """
    if not texte:
        return ""
    # Décomposition des accents
    texte_sans_accents = ''.join(
        c for c in unicodedata.normalize('NFD', texte)
        if unicodedata.category(c) != 'Mn'
    )
    # Suppression de la ponctuation et caractères spéciaux
    texte_propre = re.sub(r'[^a-zA-Z0-9\s]', ' ', texte_sans_accents.lower())
    # Nettoyage des espaces multiples
    return ' '.join(texte_propre.split())


class NLPService:
    """Service d'analyse sémantique et de classification des questions bancaires."""

    # 1. Mots-clés déclenchant un incident technique DSI (Monétique, GAB, Bug)
    MOTS_CLES_INCIDENT_DSI = [
        'carte bloquee', 'carte avalee', 'gab', 'dab', 'distributeur', 
        'mot de passe', 'erreur connexion', 'otp', 'piratage', 'fraude',
        'application mobile', 'first trust online', 'bug application', 'compte bloque'
    ]

    # 2. Mots-clés déclenchant une mise en relation avec un Conseiller Humain
    MOTS_CLES_CONSEILLER_HUMAIN = [
        'parler a un conseiller', 'agent humain', 'conseiller', 'service client',
        'negocier pret', 'taux personnalise', 'reclamation', 'parler a quelqu un',
        'joindre une personne', 'contact humain'
    ]

    @staticmethod
    def analyser_message(texte_utilisateur: str, liste_faqs: list) -> dict:
        """
        Analyse la question posée par l'utilisateur et retourne la meilleure réponse.

        Paramètres :
            texte_utilisateur (str) : La phrase tapée par le client.
            liste_faqs (list) : La liste des FAQ provenant de la base de données.

        Retourne un dictionnaire avec :
            - intention (str) : L'intention détectée
            - confiance (float) : Score de certitude entre 0.0 et 1.0
            - action (str) : 'repondre_faq', 'transfert_dsi', 'transfert_mkt' ou 'clarification'
            - faq_match (dict|None) : La FAQ retenue le cas échéant
            - reponse (str) : Le texte de réponse prêt à afficher
            - suggestions (list) : 3 boutons de questions suggérées
        """
        texte_propre = normaliser_texte(texte_utilisateur)
        mots_utilisateur = set(texte_propre.split())

        # Si le message est vide
        if not texte_propre:
            return {
                'intention': 'MessageVide',
                'confiance': 0.0,
                'action': 'clarification',
                'reponse': "Veuillez saisir votre question pour que je puisse vous aider.",
                'suggestions': ["Comment ouvrir un compte d'épargne ?", "Quels sont vos types de crédits ?"],
                'faq_match': None
            }

        # ----------------------------------------------------------------------
        # ÉTAPE 1 : Détection des incidents informatiques & monétiques (DSI)
        # ----------------------------------------------------------------------
        for mot_cle in NLPService.MOTS_CLES_INCIDENT_DSI:
            if mot_cle in texte_propre:
                return {
                    'intention': 'SignalerIncidentTechniqueDSI',
                    'confiance': 0.95,
                    'action': 'transfert_dsi',
                    'reponse': (
                        "Incident technique ou sécurité digitale détecté concernant nos services en ligne. "
                        "Un ingénieur de notre support technique DSI a été alerté. "
                        "Souhaitez-vous déclarer un ticket d'assistance immédiat ?"
                    ),
                    'suggestions': [
                        "Déposer un ticket d'assistance DSI",
                        "Comment réinitialiser mon mot de passe First Trust Online ?",
                        "Parler à un conseiller relation client"
                    ],
                    'faq_match': None
                }

        # ----------------------------------------------------------------------
        # ÉTAPE 2 : Détection de la demande d'un conseiller humain (Marketing)
        # ----------------------------------------------------------------------
        for mot_cle in NLPService.MOTS_CLES_CONSEILLER_HUMAIN:
            if mot_cle in texte_propre:
                return {
                    'intention': 'DemandeConseillerHumain',
                    'confiance': 0.92,
                    'action': 'transfert_mkt',
                    'reponse': (
                        "Je transfère immédiatement votre échange à un conseiller de notre Direction Marketing "
                        "& Relation Clientèle. Veuillez patienter quelques instants, un agent va prendre la main."
                    ),
                    'suggestions': [
                        "Fournir mon numéro de compte ou matricule",
                        "Demander une simulation de crédit",
                        "Consulter les adresses de nos agences"
                    ],
                    'faq_match': None
                }

        # ----------------------------------------------------------------------
        # ÉTAPE 3 : Recherche intelligente dans la base de connaissances (FAQ)
        # ----------------------------------------------------------------------
        meilleur_score = 0.0
        meilleure_faq = None

        for faq in liste_faqs:
            # Récupération et normalisation de la question FAQ
            q_faq = faq.get('question', '')
            q_propre = normaliser_texte(q_faq)
            mots_faq = set(q_propre.split())

            # Récupération des mots-clés configurés pour cette FAQ
            mots_cles = faq.get('motsCles', [])
            if isinstance(mots_cles, str):
                mots_cles = [k.strip() for k in mots_cles.split(',')]

            score = 0.0

            # Test A : Correspondance exacte de la phrase
            if q_propre == texte_propre:
                score += 0.95
            elif q_propre in texte_propre or texte_propre in q_propre:
                score += 0.70

            # Test B : Proportion de mots communs entre la question et la FAQ
            if len(mots_utilisateur) > 0:
                mots_communs = mots_utilisateur.intersection(mots_faq)
                score += (len(mots_communs) / len(mots_utilisateur)) * 0.40

            # Test C : Bonus pour chaque mot-clé correspondant
            for kw in mots_cles:
                kw_propre = normaliser_texte(kw)
                if kw_propre and kw_propre in texte_propre:
                    score += 0.35

            # Limitation du score à 0.99 max
            score = min(score, 0.99)

            if score > meilleur_score:
                meilleur_score = score
                meilleure_faq = faq

        # ----------------------------------------------------------------------
        # ÉTAPE 4 : Décision et élaboration de la réponse
        # ----------------------------------------------------------------------
        # Si la confiance est suffisante (au moins 32%)
        if meilleure_faq and meilleur_score >= 0.32:
            categorie = meilleure_faq.get('categorie', 'Général')

            # Suggestions personnalisées selon la thématique bancaire
            if "Épargne" in categorie:
                suggestions = [
                    "Quels sont les taux des Dépôts à Terme (DAT) ?",
                    "Comment fonctionne la collecte journalière ?",
                    "Où sont vos agences à Douala et Yaoundé ?"
                ]
            elif "Crédit" in categorie or "Financement" in categorie:
                suggestions = [
                    "Quelles sont les pièces pour un crédit scolaire ?",
                    "Comment obtenir une avance sur salaire ?",
                    "Parler à un conseiller crédit"
                ]
            elif "Transfert" in categorie:
                suggestions = [
                    "Quels sont les partenaires de transfert (Western Union, Ria) ?",
                    "Puis-je recharger mon compte via Orange Money / MTN MoMo ?",
                    "Horaires d'ouverture des guichets"
                ]
            else:
                suggestions = [
                    "Comment ouvrir un compte d'épargne ?",
                    "Quels sont les types de crédits ?",
                    "Parler à un conseiller humain"
                ]

            return {
                'intention': f"ConsulterFAQ_{categorie}",
                'confiance': round(meilleur_score, 2),
                'action': 'repondre_faq',
                'reponse': meilleure_faq.get('reponse', ''),
                'suggestions': suggestions,
                'faq_match': meilleure_faq
            }

        # ----------------------------------------------------------------------
        # ÉTAPE 5 : Cas non reconnu -> Message de clarification courtois
        # ----------------------------------------------------------------------
        return {
            'intention': 'IntentionNonReconnue',
            'confiance': round(meilleur_score, 2),
            'action': 'clarification',
            'reponse': (
                "Je n'ai pas pleinement saisi votre question. En tant qu'Assistant Virtuel officiel de First Trust "
                "Savings & Loan, je peux vous renseigner sur nos comptes d'épargne (3,75% net), nos crédits & financements, "
                "nos transferts d'argent internationaux (Western Union, Ria, MoneyGram, OM/MoMo) et la banque en ligne First Trust Online."
            ),
            'suggestions': [
                "Comment ouvrir un compte d'épargne ?",
                "Quels sont les types de crédits proposés ?",
                "Comment utiliser First Trust Online ?",
                "Parler à un conseiller humain"
            ],
            'faq_match': None
        }
