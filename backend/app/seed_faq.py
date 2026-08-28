"""
==========================================================================
FIRST TRUST SAVINGS & LOAN S.A.
Module de Seeding & Aide à la Base de Connaissances (FAQ & Mots-Clés NLP)
Données issues et adaptées du portail officiel : https://www.firsttrust.online/
==========================================================================
Ce script permet de peupler la table `base_de_connaissances` (modèle SQLAlchemy BaseDeConnaissances)
avec l'ensemble des questions types, mots-clés pondérés, réponses institutionnelles,
et règles NLP pour les services bancaires First Trust :
- Épargne & Dépôts à Terme (COBAC)
- Comptes Courants Particuliers & Entreprises
- Crédits & Financements (Campagnes, Scolaire, PME, Équipement)
- Monétique & Cartes GIMAC First Trust (GAB 24h/24)
- Digital Banking (First Trust Online, Mobile Banking)
- Réseau d'agences physiques & Transferts d'argent internationaux
- Gestion des incidents techniques & Assistance DSI
"""

import json
from datetime import datetime

# Données officielles de la Base de Connaissances First Trust S.A.
FIRST_TRUST_KNOWLEDGE_BASE = [
    # -------------------------------------------------------------
    # 1. ÉPARGNE & PLACEMENTS
    # -------------------------------------------------------------
    {
        "idFaq": 1,
        "categorie": "Épargne & Placements",
        "question": "Comment ouvrir un compte d’épargne chez First Trust Savings & Loan ?",
        "reponse": "Pour ouvrir un compte d’épargne First Trust, présentez-vous dans l'agence la plus proche muni de : votre CNI valide (ou passeport/titre de séjour), 2 demi-photos d’identité couleur 4x4, un plan de localisation de domicile certifié, et un premier versement initial minimum de 25 000 FCFA. Votre livret d’épargne et vos accès digitaux vous sont délivrés immédiatement.",
        "motsCles": [
            "ouvrir compte epargne", "ouverture compte", "pieces ouverture", 
            "documents ouvrir compte", "versement initial", "livret epargne", 
            "cni", "condition ouverture", "premier depot", "compte particulier"
        ],
        "frequenceUtilisation": 245
    },
    {
        "idFaq": 2,
        "categorie": "Épargne & Placements",
        "question": "Quels sont les taux d’intérêt et la rémunération de l’épargne chez First Trust ?",
        "reponse": "Chez First Trust, votre compte sur livret est rémunéré à un taux attractif conforme à la réglementation COBAC (3,5% net annuel, calculé par quinzaine et crédité semestriellement). Pour les Dépôts à Terme (DAT) et Bons de Caisse, les taux sont négociables et peuvent atteindre 5% à 7% l'an selon le montant et la durée du blocage (dès 1 000 000 FCFA sur 6 à 24 mois).",
        "motsCles": [
            "taux epargne", "remuneration epargne", "interet epargne", "taux interet", 
            "dat", "depot a terme", "bon de caisse", "rentabilite", "placement", "cobac"
        ],
        "frequenceUtilisation": 180
    },
    {
        "idFaq": 3,
        "categorie": "Épargne & Placements",
        "question": "Quels sont les frais de tenue de compte et commissions sur l’épargne ?",
        "reponse": "Le compte d’épargne First Trust bénéficie de la gratuité totale des frais de tenue de compte mensuels (0 FCFA). Les retraits en agence sur présentation du livret sont sans frais. Seules les opérations exceptionnelles ou attestations spécifiques font l'objet d'une tarification transparente disponible sur notre grille tarifaire officielle.",
        "motsCles": [
            "frais tenue compte", "agios", "frais mensuels", "cout compte", 
            "frais epargne", "combien coute", "commission retrait", "gratuit", "tarif"
        ],
        "frequenceUtilisation": 160
    },

    # -------------------------------------------------------------
    # 2. CRÉDITS & FINANCEMENTS
    # -------------------------------------------------------------
    {
        "idFaq": 4,
        "categorie": "Crédits & Financements",
        "question": "Quels sont les types de crédits et prêts proposés par First Trust ?",
        "reponse": "First Trust propose une gamme complète de financements adaptés : le Crédit Scolaire & Rentrée académique, le Prêt à la Consommation & Équipement ménager, l'Avance sur Salaire, le Crédit de Campagne Agricole (Cacao, Café, Coton), le Crédit Fonds de Roulement & Trésorerie pour PME/TPE, et le Financement des Marchés Publics (Cautions & Avances sur décomptes).",
        "motsCles": [
            "credit", "pret", "emprunt", "financement", "pret scolaire", 
            "credit consommation", "avance salaire", "campagne agricole", "credit pme", "caution"
        ],
        "frequenceUtilisation": 290
    },
    {
        "idFaq": 5,
        "categorie": "Crédits & Financements",
        "question": "Quelles sont les conditions et pièces requises pour obtenir un crédit ?",
        "reponse": "Pour souscrire un prêt : être titulaire d'un compte actif chez First Trust depuis au moins 3 mois, justifier d'un revenu régulier (3 derniers bulletins de paie et attestation de virement irrévocable pour les salariés, ou états financiers et registre de commerce pour les commerçants/entreprises), une pièce d’identité valide et une garantie conforme (caution solidaire, nantissement ou hypothèque selon le montant).",
        "motsCles": [
            "conditions credit", "pieces pret", "dossier pret", "bulletin paie", 
            "garantie credit", "caution pret", "avoir un credit", "demande pret", "duree remboursement"
        ],
        "frequenceUtilisation": 210
    },
    {
        "idFaq": 6,
        "categorie": "Crédits & Financements",
        "question": "Quel est le délai de traitement et d’accord d’un prêt chez First Trust ?",
        "reponse": "Dès dépôt du dossier complet auprès de votre gestionnaire de compte en agence, le comité de crédit statue sous un délai moyen de 48 heures à 5 jours ouvrés. Les fonds sont débloqués et crédités directement sur votre compte dès signature de la convention de prêt et inscription des garanties.",
        "motsCles": [
            "delai credit", "combien de temps pret", "reponse credit", "deblocage fonds", 
            "duree accord pret", "rapidite credit", "comite credit"
        ],
        "frequenceUtilisation": 140
    },

    # -------------------------------------------------------------
    # 3. MONÉTIQUE & CARTES GIMAC FIRST TRUST
    # -------------------------------------------------------------
    {
        "idFaq": 7,
        "categorie": "Monétique & Cartes GIMAC",
        "question": "Ma carte bancaire est avalée ou bloquée par un distributeur GAB, que dois-je faire ?",
        "reponse": "Pas d'inquiétude : en cas de carte avalée sur un distributeur First Trust ou confrère GIMAC, la carte est conservée sous scellé sécurisé dans le coffre du GAB. Si l'incident a eu lieu dans une agence First Trust, présentez-vous au guichet avec votre CNI pour restitution après vérification d'identité. Pour bloquer immédiatement votre carte et éviter toute utilisation frauduleuse, demandez une mise en opposition d'urgence auprès de notre assistance ou en agence.",
        "motsCles": [
            "carte avalee", "carte bloquee", "carte capturee", "gab avale carte", 
            "distributeur a garde ma carte", "carte coincee", "recuperer ma carte", "probleme gab"
        ],
        "frequenceUtilisation": 320
    },
    {
        "idFaq": 8,
        "categorie": "Monétique & Cartes GIMAC",
        "question": "Comment obtenir une carte bancaire GIMAC First Trust et quels sont ses avantages ?",
        "reponse": "La carte GIMAC First Trust vous permet de retirer des espèces 24h/24 et 7j/7 sur tous les distributeurs automatiques (GAB) du réseau First Trust et de toutes les banques de la zone CEMAC (Cameroun, Gabon, Congo, Tchad, RCA, Guinée Équatoriale). Elle permet également le paiement chez les commerçants équipés de TPE. Pour la commander, rendez-vous dans votre agence.",
        "motsCles": [
            "carte gimac", "commander carte", "carte bancaire", "carte de retrait", 
            "tpe", "zone cemac", "retrait gab", "carte magnetique", "carte a puce"
        ],
        "frequenceUtilisation": 195
    },
    {
        "idFaq": 9,
        "categorie": "Monétique & Cartes GIMAC",
        "question": "Comment faire opposition d’urgence sur ma carte bancaire (perte, vol ou fraude) ?",
        "reponse": "En cas de perte, vol ou suspicion de fraude, faites immédiatement opposition : contactez sans délai le service client First Trust via le formulaire en ligne, composez le numéro d'urgence de votre agence ou présentez-vous à l'agence la plus proche. La carte est instantanément désactivée sur tout le réseau interbancaire GIMAC.",
        "motsCles": [
            "faire opposition", "bloquer carte", "carte perdue", "carte volee", 
            "fraude carte", "vol carte bancaire", "stop carte", "urgence carte", "opposition"
        ],
        "frequenceUtilisation": 175
    },

    # -------------------------------------------------------------
    # 4. SERVICES DIGITAUX & TRANSFERTS D'ARGENT
    # -------------------------------------------------------------
    {
        "idFaq": 10,
        "categorie": "Services Digitaux & Transferts",
        "question": "Comment fonctionne l’application First Trust Online & Mobile Banking ?",
        "reponse": "Le service First Trust Online vous permet de consulter vos soldes en temps réel, télécharger vos relevés d’identité bancaire (RIB), initier des virements de compte à compte, recharger vos portefeuilles Mobile Money (Orange Money / MTN MoMo) et suivre vos échéances de prêt 24h/24 en toute sécurité. Vos identifiants sécurisés vous sont attribués lors de votre souscription en agence.",
        "motsCles": [
            "first trust online", "application mobile", "mobile banking", "consulter solde", 
            "rib", "virement en ligne", "internet banking", "app first trust", "orange money", "mtn momo"
        ],
        "frequenceUtilisation": 230
    },
    {
        "idFaq": 11,
        "categorie": "Services Digitaux & Transferts",
        "question": "Quels sont les services de transferts d’argent disponibles chez First Trust ?",
        "reponse": "First Trust est partenaire des leaders mondiaux et régionaux du transfert d'argent : Western Union, MoneyGram, Ria Financial, WorldRemit, Express Union et Small World. Vous pouvez envoyer ou recevoir de l'argent instantanément au guichet de toutes nos agences à travers le pays.",
        "motsCles": [
            "transfert argent", "western union", "moneygram", "ria", 
            "worldremit", "express union", "recevoir argent", "envoi argent international"
        ],
        "frequenceUtilisation": 185
    },
    {
        "idFaq": 12,
        "categorie": "Services Digitaux & Transferts",
        "question": "J’ai oublié mon mot de passe ou mon compte en ligne est verrouillé, que faire ?",
        "reponse": "Pour réinitialiser votre mot de passe First Trust Online : cliquez sur 'Mot de passe oublié' sur la page de connexion pour recevoir un code OTP de réinitialisation par SMS sur votre numéro sécurisé. En cas de blocage persistant, contactez le support DSI & Technique qui procédera au déverrouillage sécurisé après confirmation de votre identité.",
        "motsCles": [
            "mot de passe oublie", "compte bloque", "reinitialiser mot de passe", 
            "code otp", "sms verification", "deblocage compte", "login impossible"
        ],
        "frequenceUtilisation": 260
    },

    # -------------------------------------------------------------
    # 5. RÉSEAU D'AGENCES, GAB & CONTACTS
    # -------------------------------------------------------------
    {
        "idFaq": 13,
        "categorie": "Agences & Horaires",
        "question": "Où se trouvent les agences First Trust et quels sont leurs horaires d’ouverture ?",
        "reponse": "First Trust dispose d'un réseau dense d'agences : Douala (Akwa Boulevard de la Liberté, Bonanjo, Ndokoti, Bonamoussadi, Marché Central), Yaoundé (Bastos, Avenue Kennedy, Mokolo, Mvan), Bafoussam (Centre Commercial), Bamenda (Commercial Avenue), Kribi, Garoua et Bertoua. Nos guichets sont ouverts du Lundi au Vendredi de 07h30 à 17h00 et le Samedi de 08h30 à 13h00. Nos GABs fonctionnent 24h/24 et 7j/7.",
        "motsCles": [
            "agences", "horaires agence", "adresse agence", "douala", "yaounde", 
            "bafoussam", "bamenda", "akwa", "bastos", "samedi", "fermeture", "ouverture"
        ],
        "frequenceUtilisation": 310
    },
    {
        "idFaq": 14,
        "categorie": "Support Technique & DSI",
        "question": "Mon compte a été débité mais le distributeur GAB n’a pas délivré de billets, comment être remboursé ?",
        "reponse": "Il s'agit d'un incident de switch monétique ou d'anomalie mécanique de distribution. Remplissez immédiatement une réclamation auprès de notre service client (via notre formulaire web ou au guichet de l'agence la plus proche) en précisant la date, l'heure, le montant et le GAB concerné. Notre Service DSI & Monétique effectue le contrôle des journaux de bande d'audit (EJ logs) sous 24 à 48 heures et le recrédit de votre compte est opéré sans frais.",
        "motsCles": [
            "pas de billet", "argent non delivre", "debite sans argent", "gab sans sous", 
            "erreur distributeur", "remboursement gab", "reclamation monétique", "incident dsi"
        ],
        "frequenceUtilisation": 275
    }
]


def seed_knowledge_base():
    """
    Fonction utilitaire pour insérer ou mettre à jour la base de connaissances 
    dans la base de données SQLite/PostgreSQL de l'application Flask.
    """
    try:
        from app.models import db, BaseDeConnaissances
        
        print("[SEEDING FAQ] Début de l'injection des données First Trust S.A....")
        nb_ajouts = 0
        nb_maj = 0

        for item in FIRST_TRUST_KNOWLEDGE_BASE:
            faq_existante = BaseDeConnaissances.query.filter_by(question=item["question"]).first()
            mots_cles_str = ", ".join(item["motsCles"])

            if faq_existante:
                faq_existante.reponse = item["reponse"]
                faq_existante.categorie = item["categorie"]
                faq_existante.motsCles = mots_cles_str
                faq_existante.frequenceUtilisation = item["frequenceUtilisation"]
                faq_existante.derniereMiseAJour = datetime.utcnow()
                nb_maj += 1
            else:
                nouvelle_faq = BaseDeConnaissances(
                    question=item["question"],
                    reponse=item["reponse"],
                    categorie=item["categorie"],
                    motsCles=mots_cles_str,
                    frequenceUtilisation=item["frequenceUtilisation"],
                    derniereMiseAJour=datetime.utcnow()
                )
                db.session.add(nouvelle_faq)
                nb_ajouts += 1

        db.session.commit()
        print(f"✅ [SEEDING FAQ SUCCÈS] {nb_ajouts} entrées ajoutées, {nb_maj} entrées mises à jour.")
        return True
    except Exception as e:
        print(f"⚠️ [SEEDING FAQ ERREUR] Impossible d'injecter dans la base : {e}")
        return False


def get_faq_for_nlp():
    """
    Retourne la liste formatée des FAQ avec les mots-clés sous forme de listes
    pour alimenter le moteur NLP ou l'exporter au format JSON.
    """
    return FIRST_TRUST_KNOWLEDGE_BASE


if __name__ == "__main__":
    print("=" * 70)
    print("FIRST TRUST SAVINGS & LOAN S.A. - BASE DE CONNAISSANCES OFFICIELLE")
    print("=" * 70)
    print(f"Nombre total de rubriques FAQ : {len(FIRST_TRUST_KNOWLEDGE_BASE)}")
    print("\nExemple de rubrique :")
    print(json.dumps(FIRST_TRUST_KNOWLEDGE_BASE[0], indent=2, ensure_ascii=False))
    print("=" * 70)
