"""
==========================================================================
FIRST TRUST SAVINGS & LOAN (FTSL) - SERVEUR BACKEND PYTHON UNIFIÉ
Serveur REST API complet en Python natif (Standard Library) avec SQLite3.
Expose tous les endpoints nécessaires pour le Chatbot, Conseillers,
Direction Marketing, et Service DSI.
==========================================================================
"""

import http.server
import socketserver
import json
import sqlite3
import re
import os
import unicodedata
from datetime import datetime
from urllib.parse import urlparse, parse_qs

PORT = int(os.environ.get('PORT_PYTHON', 5000))
DB_PATH = os.path.join(os.path.dirname(__file__), 'ftsl_database.db')

def normaliser_chaine(texte: str) -> str:
    if not texte:
        return ""
    texte_sans_accents = ''.join(
        c for c in unicodedata.normalize('NFD', texte)
        if unicodedata.category(c) != 'Mn'
    )
    texte_propre = re.sub(r'[^a-zA-Z0-9\s]', ' ', texte_sans_accents.lower())
    return ' '.join(texte_propre.split())

def init_database():
    """Initialise le schéma de base de données SQLite3 et injecte les données de base"""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # Tables selon le diagramme UML et models.py
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS clients (
        matriculeClt TEXT PRIMARY KEY,
        nom TEXT NOT NULL,
        prenom TEXT NOT NULL,
        email TEXT,
        telephone TEXT NOT NULL,
        sexe TEXT,
        profession TEXT,
        domicile TEXT,
        statut TEXT DEFAULT 'Actif',
        dateInscription TEXT
    )""")

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS agences (
        idAgence INTEGER PRIMARY KEY AUTOINCREMENT,
        nom TEXT NOT NULL,
        adresse TEXT NOT NULL,
        ville TEXT NOT NULL,
        telephone TEXT,
        responsable TEXT,
        statutGab TEXT DEFAULT 'En service (24/7)'
    )""")

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS base_de_connaissances (
        idFaq INTEGER PRIMARY KEY AUTOINCREMENT,
        question TEXT NOT NULL,
        reponse TEXT NOT NULL,
        categorie TEXT NOT NULL,
        motsCles TEXT NOT NULL,
        frequenceUtilisation INTEGER DEFAULT 0,
        derniereMiseAJour TEXT
    )""")

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS sessions_conversation (
        idSession TEXT PRIMARY KEY,
        matriculeClt TEXT,
        clientNom TEXT DEFAULT 'Visiteur',
        clientTelephone TEXT DEFAULT '+237 699 12 34 56',
        horodatageDebut TEXT,
        statut TEXT DEFAULT 'active',
        agentEnCharge TEXT,
        canal TEXT DEFAULT 'Web'
    )""")

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS messages (
        idMessage INTEGER PRIMARY KEY AUTOINCREMENT,
        idSession TEXT NOT NULL,
        contenu TEXT NOT NULL,
        horodatage TEXT,
        emetteur TEXT NOT NULL,
        nomEmetteur TEXT,
        FOREIGN KEY (idSession) REFERENCES sessions_conversation(idSession)
    )""")

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS demandes (
        idDemande TEXT PRIMARY KEY,
        matriculeClt TEXT,
        clientNom TEXT NOT NULL,
        clientTelephone TEXT NOT NULL,
        clientEmail TEXT,
        serviceSouhaite TEXT NOT NULL,
        objet TEXT NOT NULL,
        description TEXT NOT NULL,
        statut TEXT DEFAULT 'Nouveau',
        priorite TEXT DEFAULT 'Normale',
        dateDepot TEXT,
        idAgence INTEGER,
        traitePar TEXT,
        notesInternes TEXT
    )""")

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS analyses_nlp (
        idAnalyse TEXT PRIMARY KEY,
        texteUtilisateur TEXT NOT NULL,
        intention TEXT NOT NULL,
        confiance REAL NOT NULL,
        horodatage TEXT,
        traiteAvecSucces INTEGER DEFAULT 1
    )""")

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS audit_logs (
        idLog TEXT PRIMARY KEY,
        horodatage TEXT,
        auteurMatricule TEXT,
        auteurNom TEXT,
        roleAuteur TEXT,
        action TEXT,
        details TEXT,
        type TEXT
    )""")

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS utilisateurs (
        idUtilisateur TEXT PRIMARY KEY,
        matricule TEXT UNIQUE NOT NULL,
        nom TEXT NOT NULL,
        prenom TEXT NOT NULL,
        email TEXT UNIQUE,
        telephone TEXT,
        role TEXT NOT NULL,
        departement TEXT,
        fonction TEXT,
        agenceRattachement TEXT,
        statut TEXT DEFAULT 'Actif',
        dateCreation TEXT,
        creePar TEXT
    )""")

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS employes_mkt (
        matriculeEmkt TEXT PRIMARY KEY,
        nom TEXT NOT NULL,
        prenom TEXT NOT NULL,
        telephone TEXT,
        email TEXT,
        disponibilite INTEGER DEFAULT 1,
        role TEXT DEFAULT 'agent_mkt',
        domicile TEXT,
        departement TEXT DEFAULT 'Relation Clientèle',
        fonction TEXT DEFAULT 'Conseiller Commercial',
        agenceRattachement TEXT DEFAULT 'Agence Siège Social Akwa',
        statut TEXT DEFAULT 'Actif'
    )""")

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS service_dsi (
        idService INTEGER PRIMARY KEY AUTOINCREMENT,
        matriculeDsi TEXT UNIQUE,
        nom TEXT NOT NULL,
        specialite TEXT,
        capacite INTEGER DEFAULT 10,
        nomChef TEXT DEFAULT 'Dr. Jean-Luc Mbarga',
        contactChef TEXT DEFAULT '+237 699 00 11 22',
        nomAgent TEXT NOT NULL,
        prenomAgent TEXT NOT NULL,
        telephone TEXT,
        email TEXT,
        role TEXT DEFAULT 'super_admin_dsi',
        statut TEXT DEFAULT 'Actif',
        agenceRattachement TEXT DEFAULT 'Direction DSI & Centre Serveur'
    )""")

    # Vérifier si la FAQ est déjà peuplée
    cursor.execute("SELECT COUNT(*) FROM base_de_connaissances")
    if cursor.fetchone()[0] == 0:
        seed_data(cursor)

    conn.commit()
    conn.close()

def seed_data(cursor):
    """Peuple la BDD avec les données initiales First Trust"""
    # 1. FAQ
    faqs = [
        ("Comment ouvrir un compte d’épargne chez First Trust Savings & Loan ?",
         "Pour ouvrir un compte d’épargne First Trust, présentez-vous dans l'agence la plus proche muni de : votre CNI valide (ou passeport), 2 demi-photos d’identité 4x4, un plan de localisation certifié, et un premier versement initial de 25 000 FCFA. Votre livret d’épargne et vos accès digitaux vous sont délivrés immédiatement.",
         "Épargne & Placements",
         "ouvrir compte epargne, ouverture compte, pieces ouverture, documents ouvrir compte, versement initial, livret epargne, cni, condition ouverture, premier depot", 245),
        ("Quels sont les taux d’intérêt et la rémunération de l’épargne chez First Trust ?",
         "Chez First Trust, votre compte sur livret est rémunéré à un taux attractif conforme à la réglementation COBAC (3,5% net annuel, calculé par quinzaine). Pour les Dépôts à Terme (DAT) et Bons de Caisse, les taux sont négociables de 5% à 7% l'an (dès 1 000 000 FCFA sur 6 à 24 mois).",
         "Épargne & Placements",
         "taux epargne, remuneration epargne, interet epargne, taux interet, dat, depot a terme, bon de caisse, placement, cobac", 180),
        ("Quels sont les types de crédits et prêts proposés par First Trust ?",
         "First Trust propose : le Crédit Scolaire, le Prêt à la Consommation & Équipement ménager, l'Avance sur Salaire, le Crédit de Campagne Agricole (Cacao, Café), le Crédit Fonds de Roulement pour PME, et le Financement des Marchés Publics (Cautions & Avances).",
         "Crédits & Financements",
         "credit, pret, emprunt, financement, pret scolaire, credit consommation, avance salaire, campagne agricole, credit pme, caution", 290),
        ("Quelles sont les conditions et pièces requises pour obtenir un crédit ?",
         "Conditions : compte actif depuis au moins 3 mois, 3 derniers bulletins de paie et attestation de virement irrévocable (salariés) ou états financiers (commerçants), pièce d'identité valide et garantie (caution solidaire, nantissement ou hypothèque selon montant).",
         "Crédits & Financements",
         "conditions credit, pieces pret, dossier pret, bulletin paie, garantie credit, caution pret, avoir un credit", 210),
        ("Ma carte bancaire est avalée ou bloquée par un distributeur GAB, que faire ?",
         "En cas de carte avalée sur un GAB First Trust ou confrère GIMAC, la carte est conservée sous scellé sécurisé dans le coffre du GAB. Présentez-vous à l'agence avec votre CNI pour restitution, ou demandez la mise en opposition d'urgence pour sécurité.",
         "Monétique & Cartes GIMAC",
         "carte avalee, carte bloquee, carte capturee, gab avale carte, distributeur a garde ma carte, carte coincee, probleme gab", 320),
        ("Comment obtenir une carte bancaire GIMAC First Trust et quels sont ses avantages ?",
         "La carte GIMAC First Trust permet de retirer 24h/24 et 7j/7 sur tous les GAB First Trust et zone CEMAC (Cameroun, Gabon, Congo, Tchad, RCA, Guinée Équatoriale) et de payer sur les TPE des commerçants partenaires.",
         "Monétique & Cartes GIMAC",
         "carte gimac, commander carte, carte bancaire, carte de retrait, tpe, zone cemac, retrait gab", 195),
        ("Comment fonctionne l’application First Trust Online & Mobile Banking ?",
         "First Trust Online permet de consulter vos soldes en temps réel, télécharger vos relevés RIB, initier des virements de compte à compte, recharger vos portefeuilles Mobile Money (Orange Money / MTN MoMo) 24h/24 en toute sécurité.",
         "Services Digitaux & Transferts",
         "first trust online, application mobile, mobile banking, consulter solde, rib, virement en ligne, orange money, mtn momo", 230),
        ("Où se trouvent les agences First Trust et quels sont leurs horaires d’ouverture ?",
         "Agences : Douala (Akwa, Bonanjo, Ndokoti, Bonamoussadi, Marché Central), Yaoundé (Bastos, Avenue Kennedy, Mokolo, Mvan), Bafoussam, Bamenda, Kribi, Garoua, Bertoua. Ouvert du Lundi au Vendredi de 07h30 à 17h00 et Samedi de 08h30 à 13h00. GABs 24h/24.",
         "Agences & Horaires",
         "agences, horaires agence, adresse agence, douala, yaounde, bafoussam, bamenda, akwa, bastos, samedi, ouverture", 310)
    ]
    for q, r, cat, kw, freq in faqs:
        cursor.execute("""
        INSERT INTO base_de_connaissances (question, reponse, categorie, motsCles, frequenceUtilisation, derniereMiseAJour)
        VALUES (?, ?, ?, ?, ?, ?)
        """, (q, r, cat, kw, freq, datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')))

    # 2. Agences
    agences = [
        ("Agence Siège Social Akwa", "Boulevard de la Liberté, Akwa", "Douala", "+237 233 42 15 80", "M. Kamga Jean"),
        ("Agence Yaoundé Bastos", "Face Ambassade du Nigéria, Bastos", "Yaoundé", "+237 222 20 45 12", "Mme Ngo Bisseck"),
        ("Agence Douala Bonamoussadi", "Carrefour Bonamoussadi, face marché", "Douala", "+237 233 47 18 90", "M. Foko Martin"),
        ("Agence Bafoussam Centre", "Carrefour Total, Centre Commercial", "Bafoussam", "+237 233 44 22 11", "M. Tchoumtchoua Guy"),
        ("Agence Garoua Plateau", "Avenue des Banques, Quartier Commercial", "Garoua", "+237 222 27 10 05", "M. Abba Ousmanou")
    ]
    for nom, adr, ville, tel, resp in agences:
        cursor.execute("""
        INSERT INTO agences (nom, adresse, ville, telephone, responsable, statutGab)
        VALUES (?, ?, ?, ?, ?, 'En service (24/7)')
        """, (nom, adr, ville, tel, resp))

    # 3. Sessions et Messages initiaux
    cursor.execute("""
    INSERT INTO sessions_conversation (idSession, matriculeClt, clientNom, clientTelephone, horodatageDebut, statut, agentEnCharge, canal)
    VALUES ('SES-901', 'CLT-5421', 'Fadimatou Abdou', '+237 699 12 34 56', '08:15', 'active', NULL, 'Web')
    """)

    cursor.execute("""
    INSERT INTO messages (idSession, contenu, horodatage, emetteur, nomEmetteur)
    VALUES 
    ('SES-901', 'Bonjour ! Je suis l''assistant virtuel officiel de First Trust Savings & Loan. Comment puis-je vous orienter aujourd''hui ?', '08:15', 'bot', 'Assistant Virtuel FTSL'),
    ('SES-901', 'Bonjour, j''aimerais savoir comment ouvrir un compte d''épargne et les pièces nécessaires.', '08:16', 'client', 'Fadimatou Abdou'),
    ('SES-901', 'Pour ouvrir un compte d’épargne First Trust, présentez-vous dans l''agence la plus proche muni de : votre CNI valide, 2 photos 4x4, un plan de localisation et un versement initial de 25 000 FCFA.', '08:16', 'bot', 'Assistant Virtuel FTSL')
    """)

    # 4. Demandes initiales
    cursor.execute("""
    INSERT INTO demandes (idDemande, matriculeClt, clientNom, clientTelephone, clientEmail, serviceSouhaite, objet, description, statut, priorite, dateDepot, idAgence, traitePar)
    VALUES
    ('TK-FTSL-2024-001', 'CLT-8821', 'Mme Nicole Mvogo', '+237 677 88 99 00', 'nicole.mvogo@gmail.com', 'Monétique & Cartes', 'Carte GIMAC avalée au distributeur Akwa', 'Ma carte a été avalée par le GAB de l''agence Akwa ce matin vers 08h30 sans délivrance du reçu.', 'En cours', 'Haute', '2026-08-24 08:30', 1, 'Chantal Njoya'),
    ('TK-FTSL-2024-002', 'CLT-4439', 'M. Armand Belinga', '+237 699 11 22 33', 'armand.belinga@yahoo.fr', 'Crédits & Financements', 'Simulation et dépôt dossier Crédit Scolaire', 'Demande de financement pour rentrée académique de 1 500 000 FCFA sur 10 mois.', 'Nouveau', 'Normale', '2026-08-24 09:15', 2, NULL)
    """)

    # 5. Audit Log initial
    cursor.execute("""
    INSERT INTO audit_logs (idLog, horodatage, auteurMatricule, auteurNom, roleAuteur, action, details, type)
    VALUES ('log-init-01', '2026-08-24 08:00:00', 'SYS-INIT', 'Système FTSL', 'super_admin_dsi', 'INITIALISATION_BDD', 'Base de données SQLite3 FTSL initialisée avec succès.', 'system')
    """)

def executer_nlp(message_texte, faqs):
    """Moteur NLP en Python pour calculer la similarité et l'intention"""
    texte_norm = normaliser_chaine(message_texte)
    mots_texte = set(texte_norm.split())

    # Mots clés spécifiques
    dsi_kw = ['carte bloquee', 'carte avalee', 'gab', 'distributeur', 'mot de passe oublie', 'erreur connexion', 'piratage', 'fraude']
    for kw in dsi_kw:
        if kw in texte_norm:
            return {
                'intention': 'SignalerIncidentTechniqueDSI',
                'confiance': 0.95,
                'action': 'transfert_dsi',
                'reponse': 'Alerte technique détectée. Ce dossier nécessite une vérification par notre Service DSI (Monétique & Réseaux). Souhaitez-vous créer un ticket d\'incident ?',
                'suggestions': ['Créer un ticket incident DSI', 'Contacter le standard FTSL', 'Trouver une agence proche']
            }

    mkt_kw = ['parler a un conseiller', 'agent humain', 'conseiller', 'service client', 'negociation pret', 'taux personnalise', 'reclamation']
    for kw in mkt_kw:
        if kw in texte_norm:
            return {
                'intention': 'DemandeConseillerHumain',
                'confiance': 0.92,
                'action': 'transfert_mkt',
                'reponse': 'Je transfère immédiatement votre demande à un conseiller Marketing & Relation Clientèle disponible. Veuillez patienter un instant...',
                'suggestions': ['Fournir mon numéro de compte', 'Déposer un dossier de crédit', 'Consulter les horaires d\'agence']
            }

    # Recherche FAQ
    meilleur_score = 0.0
    meilleure_faq = None

    for faq in faqs:
        id_f, question, reponse, cat, mots_cles_str, freq = faq
        question_norm = normaliser_chaine(question)
        mots_faq = set(question_norm.split())
        mots_cles = [normaliser_chaine(k.strip()) for k in mots_cles_str.split(',')]

        score = 0.0
        if question_norm in texte_norm or texte_norm in question_norm:
            score += 0.70

        mots_communs = mots_texte.intersection(mots_faq)
        if len(mots_texte) > 0:
            score += (len(mots_communs) / len(mots_texte)) * 0.40

        for kw in mots_cles:
            if kw and kw in texte_norm:
                score += 0.30

        score = min(score, 0.98)
        if score > meilleur_score:
            meilleur_score = score
            meilleure_faq = (question, reponse, cat, id_f)

    if meilleure_faq and meilleur_score >= 0.35:
        q, rep, cat, id_f = meilleure_faq
        # Suggestions connexes
        suggestions = [
            "Quels sont les taux de crédit ?",
            "Trouver une agence First Trust",
            "Parler à un conseiller humain"
        ]
        return {
            'intention': f"ConsulterFAQ_{cat}",
            'confiance': round(meilleur_score, 2),
            'action': 'repondre_faq',
            'reponse': rep,
            'suggestions': suggestions,
            'idFaq': id_f
        }

    return {
        'intention': 'IntentionNonReconnue',
        'confiance': round(meilleur_score, 2),
        'action': 'clarification',
        'reponse': "Je n'ai pas parfaitement compris votre question. Souhaitez-vous consulter l'une de nos rubriques ou être orienté vers un conseiller ?",
        'suggestions': [
            "Comment ouvrir un compte épargne ?",
            "Quels sont les taux de crédit ?",
            "Parler à un conseiller humain"
        ]
    }


class FTSLRequestHandler(http.server.BaseHTTPRequestHandler):
    """Gestionnaire HTTP pour l'API REST de First Trust"""

    def _set_cors_headers(self, status=200):
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With')
        self.end_headers()

    def do_OPTIONS(self):
        self._set_cors_headers(204)

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path
        query = parse_qs(parsed.query)

        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()

        try:
            # 1. Health check
            if path == '/api/health':
                self._set_cors_headers(200)
                self.wfile.write(json.dumps({
                    'status': 'online',
                    'service': 'First Trust Backend Python REST API',
                    'database': 'SQLite3',
                    'timestamp': datetime.utcnow().isoformat()
                }).encode('utf-8'))
                return

            # 2. Liste des sessions
            elif path == '/api/sessions':
                cursor.execute("SELECT idSession, matriculeClt, clientNom, clientTelephone, horodatageDebut, statut, agentEnCharge, canal FROM sessions_conversation ORDER BY horodatageDebut DESC")
                rows = cursor.fetchall()
                sessions = []
                for r in rows:
                    sessions.append({
                        'idSession': r[0],
                        'matriculeClt': r[1],
                        'clientNom': r[2],
                        'clientTelephone': r[3],
                        'horodatageDebut': r[4],
                        'statut': r[5],
                        'agentEnCharge': r[6],
                        'canal': r[7]
                    })
                self._set_cors_headers(200)
                self.wfile.write(json.dumps(sessions).encode('utf-8'))
                return

            # 3. Messages d'une session /api/sessions/<idSession>/messages
            elif path.startswith('/api/sessions/') and path.endswith('/messages'):
                parts = path.split('/')
                id_session = parts[3]
                cursor.execute("SELECT idMessage, idSession, contenu, horodatage, emetteur, nomEmetteur FROM messages WHERE idSession = ? ORDER BY idMessage ASC", (id_session,))
                messages = [{
                    'idMessage': r[0],
                    'idSession': r[1],
                    'contenu': r[2],
                    'horodatage': r[3],
                    'emetteur': r[4],
                    'nomEmetteur': r[5]
                } for r in cursor.fetchall()]
                self._set_cors_headers(200)
                self.wfile.write(json.dumps(messages).encode('utf-8'))
                return

            # 4. Liste des demandes / tickets
            elif path == '/api/demandes':
                cursor.execute("SELECT idDemande, matriculeClt, clientNom, clientTelephone, clientEmail, serviceSouhaite, objet, description, statut, priorite, dateDepot, idAgence, traitePar, notesInternes FROM demandes ORDER BY dateDepot DESC")
                demandes = [{
                    'idDemande': r[0],
                    'matriculeClt': r[1],
                    'clientNom': r[2],
                    'clientTelephone': r[3],
                    'clientEmail': r[4],
                    'serviceSouhaite': r[5],
                    'objet': r[6],
                    'description': r[7],
                    'statut': r[8],
                    'priorite': r[9],
                    'dateDepot': r[10],
                    'idAgence': r[11],
                    'traitePar': r[12],
                    'notesInternes': r[13]
                } for r in cursor.fetchall()]
                self._set_cors_headers(200)
                self.wfile.write(json.dumps(demandes).encode('utf-8'))
                return

            # 5. Liste des agences
            elif path == '/api/agences':
                cursor.execute("SELECT idAgence, nom, adresse, ville, telephone, responsable, statutGab FROM agences")
                agences = [{
                    'idAgence': r[0],
                    'nom': r[1],
                    'adresse': r[2],
                    'ville': r[3],
                    'telephone': r[4],
                    'responsable': r[5],
                    'statutGab': r[6]
                } for r in cursor.fetchall()]
                self._set_cors_headers(200)
                self.wfile.write(json.dumps(agences).encode('utf-8'))
                return

            # 6. Audit logs
            elif path == '/api/audit-logs':
                cursor.execute("SELECT idLog, horodatage, auteurMatricule, auteurNom, roleAuteur, action, details, type FROM audit_logs ORDER BY horodatage DESC LIMIT 50")
                logs = [{
                    'idLog': r[0],
                    'horodatage': r[1],
                    'auteurMatricule': r[2],
                    'auteurNom': r[3],
                    'roleAuteur': r[4],
                    'action': r[5],
                    'details': r[6],
                    'type': r[7]
                } for r in cursor.fetchall()]
                self._set_cors_headers(200)
                self.wfile.write(json.dumps(logs).encode('utf-8'))
                return

            # 7. Liste des Utilisateurs (RBAC)
            elif path == '/api/users':
                cursor.execute("SELECT idUtilisateur, matricule, nom, prenom, email, telephone, role, departement, fonction, agenceRattachement, statut, dateCreation, creePar FROM utilisateurs ORDER BY dateCreation DESC")
                users = [{
                    'idUtilisateur': r[0],
                    'matricule': r[1],
                    'nom': r[2],
                    'prenom': r[3],
                    'email': r[4],
                    'telephone': r[5],
                    'role': r[6],
                    'departement': r[7],
                    'fonction': r[8],
                    'agenceRattachement': r[9],
                    'statut': r[10],
                    'dateCreation': r[11],
                    'creePar': r[12]
                } for r in cursor.fetchall()]
                self._set_cors_headers(200)
                self.wfile.write(json.dumps(users).encode('utf-8'))
                return

            # 8. Liste Employes MKT
            elif path in ['/api/employes-mkt', '/api/employemkt', '/api/employes_mkt']:
                cursor.execute("SELECT matriculeEmkt, nom, prenom, telephone, email, disponibilite, role, domicile, departement, fonction, agenceRattachement, statut FROM employes_mkt")
                emps = [{
                    'matriculeEmkt': r[0],
                    'matricule': r[0],
                    'nom': r[1],
                    'prenom': r[2],
                    'telephone': r[3],
                    'email': r[4],
                    'disponibilite': bool(r[5]),
                    'role': r[6],
                    'domicile': r[7],
                    'departement': r[8],
                    'fonction': r[9],
                    'agenceRattachement': r[10],
                    'statut': r[11]
                } for r in cursor.fetchall()]
                self._set_cors_headers(200)
                self.wfile.write(json.dumps(emps).encode('utf-8'))
                return

            # 9. Liste Service DSI
            elif path in ['/api/service-dsi', '/api/servicedsi', '/api/service_dsi']:
                cursor.execute("SELECT idService, matriculeDsi, nom, specialite, capacite, nomChef, contactChef, nomAgent, prenomAgent, telephone, email, role, statut, agenceRattachement FROM service_dsi")
                agents = [{
                    'idService': r[0],
                    'matriculeDsi': r[1],
                    'matricule': r[1],
                    'nom': r[2],
                    'specialite': r[3],
                    'capacite': r[4],
                    'nomChef': r[5],
                    'contactChef': r[6],
                    'nomAgent': r[7],
                    'prenomAgent': r[8],
                    'telephone': r[9],
                    'email': r[10],
                    'role': r[11],
                    'statut': r[12],
                    'agenceRattachement': r[13]
                } for r in cursor.fetchall()]
                self._set_cors_headers(200)
                self.wfile.write(json.dumps(agents).encode('utf-8'))
                return

            # 7. Fichiers statiques frontend (HTML, CSS, JS, SVG)
            else:
                # Tentative de servir les fichiers statiques (ex: /admin.html, /src/style.css, etc.)
                rel_path = path.lstrip('/')
                if not rel_path:
                    rel_path = 'index.html'

                current_dir = os.path.dirname(os.path.abspath(__file__))
                root_dir = os.path.abspath(os.path.join(current_dir, '..'))
                candidate_paths = [
                    os.path.join(root_dir, rel_path),
                    os.path.join(current_dir, rel_path),
                    os.path.join(os.path.abspath('.'), rel_path)
                ]

                found_path = None
                for cp in candidate_paths:
                    if os.path.isfile(cp):
                        found_path = cp
                        break

                if found_path:
                    ext = os.path.splitext(found_path)[1].lower()
                    mime_types = {
                        '.html': 'text/html; charset=utf-8',
                        '.css': 'text/css; charset=utf-8',
                        '.js': 'application/javascript; charset=utf-8',
                        '.json': 'application/json; charset=utf-8',
                        '.svg': 'image/svg+xml',
                        '.png': 'image/png',
                        '.jpg': 'image/jpeg',
                        '.ico': 'image/x-icon'
                    }
                    content_type = mime_types.get(ext, 'application/octet-stream')

                    try:
                        with open(found_path, 'rb') as f:
                            content = f.read()
                        self.send_response(200)
                        self.send_header('Content-Type', content_type)
                        self.send_header('Content-Length', str(len(content)))
                        self.send_header('Access-Control-Allow-Origin', '*')
                        self.end_headers()
                        self.wfile.write(content)
                        return
                    except Exception as e:
                        self._set_cors_headers(500)
                        self.wfile.write(json.dumps({'error': str(e)}).encode('utf-8'))
                        return

                self._set_cors_headers(404)
                self.wfile.write(json.dumps({'error': f'Ressource introuvable : {path}'}).encode('utf-8'))

        finally:
            conn.close()

    def do_POST(self):
        parsed = urlparse(self.path)
        path = parsed.path

        content_length = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(content_length).decode('utf-8') if content_length > 0 else '{}'
        try:
            data = json.loads(body)
        except:
            data = {}

        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()

        try:
            # 1. Chatbot Endpoint /api/chat
            if path == '/api/chat':
                message_texte = data.get('message', '').strip()
                id_session = data.get('idSession', 'SES-901')
                client_nom = data.get('clientNom', 'Visiteur')
                client_tel = data.get('clientTelephone', '+237 699 12 34 56')
                current_time = datetime.utcnow().strftime('%H:%M')

                if not message_texte:
                    self._set_cors_headers(400)
                    self.wfile.write(json.dumps({'error': 'Message vide'}).encode('utf-8'))
                    return

                # Créer ou mettre à jour session
                cursor.execute("SELECT idSession, statut FROM sessions_conversation WHERE idSession = ?", (id_session,))
                session_row = cursor.fetchone()
                if not session_row:
                    cursor.execute("""
                    INSERT INTO sessions_conversation (idSession, clientNom, clientTelephone, horodatageDebut, statut, canal)
                    VALUES (?, ?, ?, ?, 'active', 'Web')
                    """, (id_session, client_nom, client_tel, current_time))
                else:
                    cursor.execute("""
                    UPDATE sessions_conversation SET clientNom = ?, clientTelephone = ? WHERE idSession = ?
                    """, (client_nom, client_tel, id_session))

                # Enregistrer le message client
                cursor.execute("""
                INSERT INTO messages (idSession, contenu, horodatage, emetteur, nomEmetteur)
                VALUES (?, ?, ?, 'client', ?)
                """, (id_session, message_texte, current_time, client_nom))

                # Si déjà pris en charge par un humain
                if session_row and session_row[1] == 'prise_en_charge':
                    conn.commit()
                    self._set_cors_headers(200)
                    self.wfile.write(json.dumps({
                        'status': 'en_cours_humain',
                        'reponse': 'Votre message a été transmis directement à votre conseiller en direct.',
                        'emetteur': 'systeme',
                        'idSession': id_session
                    }).encode('utf-8'))
                    return

                # Exécuter l'analyse NLP
                cursor.execute("SELECT idFaq, question, reponse, categorie, motsCles, frequenceUtilisation FROM base_de_connaissances")
                faqs = cursor.fetchall()
                resultat_nlp = executer_nlp(message_texte, faqs)

                reponse_bot = resultat_nlp['reponse']
                action = resultat_nlp['action']

                if action == 'transfert_dsi' or action == 'transfert_mkt':
                    cursor.execute("UPDATE sessions_conversation SET statut = 'en_attente_agent' WHERE idSession = ?", (id_session,))
                elif 'idFaq' in resultat_nlp:
                    cursor.execute("UPDATE base_de_connaissances SET frequenceUtilisation = frequenceUtilisation + 1 WHERE idFaq = ?", (resultat_nlp['idFaq'],))

                # Enregistrer la réponse du bot
                cursor.execute("""
                INSERT INTO messages (idSession, contenu, horodatage, emetteur, nomEmetteur)
                VALUES (?, ?, ?, 'bot', 'Assistant Virtuel FTSL')
                """, (id_session, reponse_bot, current_time))

                # Log NLP
                cursor.execute("""
                INSERT INTO analyses_nlp (idAnalyse, texteUtilisateur, intention, confiance, horodatage, traiteAvecSucces)
                VALUES (?, ?, ?, ?, ?, ?)
                """, (f"NLP-{int(datetime.utcnow().timestamp()*1000)}", message_texte, resultat_nlp['intention'], resultat_nlp['confiance'], datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S'), 1 if action != 'clarification' else 0))

                conn.commit()

                self._set_cors_headers(200)
                self.wfile.write(json.dumps({
                    'status': 'success',
                    'reponse': reponse_bot,
                    'emetteur': 'bot',
                    'nomEmetteur': 'Assistant Virtuel FTSL',
                    'intention': resultat_nlp['intention'],
                    'confiance': resultat_nlp['confiance'],
                    'action': action,
                    'suggestions': resultat_nlp['suggestions'],
                    'idSession': id_session
                }).encode('utf-8'))
                return

            # 2. Login Endpoint /api/auth/login
            elif path == '/api/auth/login':
                matricule = data.get('matricule', '').strip().upper()
                if matricule.startswith('DIR-') or 'DIRECTEUR' in matricule:
                    user = {
                        'matricule': matricule or 'DIR-MKT-01',
                        'nom': 'Eboumbou',
                        'prenom': 'Roger',
                        'role': 'directeur_mkt',
                        'departement': 'Direction Marketing',
                        'fonction': 'Directeur Marketing & Développement Commercial',
                        'statut': 'Actif'
                    }
                    redirect = 'adminD.html'
                elif matricule.startswith('DSI-') or matricule.lower() == 'admin':
                    user = {
                        'matricule': matricule or 'DSI-2024-08',
                        'nom': 'Talla',
                        'prenom': 'Christian',
                        'role': 'super_admin_dsi',
                        'departement': 'DSI & Sécurité',
                        'fonction': 'Ingénieur Monétique & Sécurité Réseau',
                        'statut': 'Actif'
                    }
                    redirect = 'dsi.html'
                else:
                    user = {
                        'matricule': matricule or 'MKT-7809',
                        'nom': 'Njoya',
                        'prenom': 'Chantal',
                        'role': 'agent_mkt',
                        'departement': 'Relation Clientèle',
                        'fonction': 'Conseillère Relation Client & Traitement Tickets',
                        'statut': 'Actif'
                    }
                    redirect = 'admin.html'

                self._set_cors_headers(200)
                self.wfile.write(json.dumps({'status': 'success', 'user': user, 'redirectUrl': redirect}).encode('utf-8'))
                return

            # 3. Création Demande / Ticket /api/demandes
            elif path == '/api/demandes':
                ticket_id = f"TK-FTSL-{datetime.utcnow().strftime('%Y%m%d%H%M%S')[-6:]}"
                client_nom = data.get('clientNom', 'Client First Trust')
                client_tel = data.get('clientTelephone', '')
                client_email = data.get('clientEmail', '')
                service = data.get('serviceSouhaite', 'Service Général')
                objet = data.get('objet', 'Demande client')
                description = data.get('description', '')
                priorite = data.get('priorite', 'Normale')
                date_depot = datetime.utcnow().strftime('%Y-%m-%d %H:%M')

                cursor.execute("""
                INSERT INTO demandes (idDemande, clientNom, clientTelephone, clientEmail, serviceSouhaite, objet, description, statut, priorite, dateDepot, idAgence)
                VALUES (?, ?, ?, ?, ?, ?, ?, 'Nouveau', ?, ?, 1)
                """, (ticket_id, client_nom, client_tel, client_email, service, objet, description, priorite, date_depot))
                conn.commit()

                self._set_cors_headers(201)
                self.wfile.write(json.dumps({
                    'status': 'success',
                    'demande': {
                        'idDemande': ticket_id,
                        'clientNom': client_nom,
                        'clientTelephone': client_tel,
                        'clientEmail': client_email,
                        'serviceSouhaite': service,
                        'objet': objet,
                        'description': description,
                        'statut': 'Nouveau',
                        'priorite': priorite,
                        'dateDepot': date_depot
                    }
                }).encode('utf-8'))
                return

            # 4. Répondre à une session par un agent /api/sessions/<idSession>/repondre
            elif path.startswith('/api/sessions/') and path.endswith('/repondre'):
                parts = path.split('/')
                id_session = parts[3]
                contenu = data.get('contenu', '').strip()
                nom_agent = data.get('nomAgent', 'Chantal Njoya (Conseillère)')
                current_time = datetime.utcnow().strftime('%H:%M')

                cursor.execute("""
                UPDATE sessions_conversation SET statut = 'prise_en_charge', agentEnCharge = ? WHERE idSession = ?
                """, (nom_agent, id_session))

                cursor.execute("""
                INSERT INTO messages (idSession, contenu, horodatage, emetteur, nomEmetteur)
                VALUES (?, ?, ?, 'employe', ?)
                """, (id_session, contenu, current_time, nom_agent))
                conn.commit()

                self._set_cors_headers(200)
                self.wfile.write(json.dumps({
                    'status': 'success',
                    'message': {
                        'idSession': id_session,
                        'contenu': contenu,
                        'horodatage': current_time,
                        'emetteur': 'employe',
                        'nomEmetteur': nom_agent
                    }
                }).encode('utf-8'))
                return

            # 5. Audit logs POST /api/audit-logs
            elif path == '/api/audit-logs':
                log_id = f"log-{int(datetime.utcnow().timestamp()*1000)}"
                cursor.execute("""
                INSERT INTO audit_logs (idLog, horodatage, auteurMatricule, auteurNom, roleAuteur, action, details, type)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """, (log_id, datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S'), data.get('auteurMatricule'), data.get('auteurNom'), data.get('roleAuteur'), data.get('action'), data.get('details'), data.get('type', 'system')))
                conn.commit()
                self._set_cors_headers(201)
                self.wfile.write(json.dumps({'status': 'success', 'idLog': log_id}).encode('utf-8'))
                return

            # 6. Création Utilisateur /api/users
            elif path == '/api/users':
                nom = data.get('nom', '').strip()
                prenom = data.get('prenom', '').strip()
                role = data.get('role', 'agent_mkt').strip()
                matricule = data.get('matricule', '').strip().upper()
                email = data.get('email', '').strip().lower()
                telephone = data.get('telephone', '').strip()
                departement = data.get('departement', 'Relation Clientèle').strip()
                fonction = data.get('fonction', 'Conseiller Relation Client').strip()
                agence = data.get('agenceRattachement', 'Agence Siège Social Akwa').strip()
                cree_par = data.get('creePar', 'ADMIN')

                if not nom or not prenom:
                    self._set_cors_headers(400)
                    self.wfile.write(json.dumps({'error': 'Nom et prénom requis'}).encode('utf-8'))
                    return

                if not matricule:
                    pfx = 'DSI' if 'dsi' in role else ('DIR-MKT' if role == 'directeur_mkt' else 'MKT')
                    matricule = f"{pfx}-{int(datetime.utcnow().timestamp())%100000:05d}"
                if not email:
                    email = f"{prenom.lower().replace(' ', '')}.{nom.lower().replace(' ', '')}@firsttrust-sa.com"

                user_id = f"usr-{int(datetime.utcnow().timestamp()*1000)}"
                now_str = datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')

                cursor.execute("""
                INSERT OR REPLACE INTO utilisateurs (idUtilisateur, matricule, nom, prenom, email, telephone, role, departement, fonction, agenceRattachement, statut, dateCreation, creePar)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Actif', ?, ?)
                """, (user_id, matricule, nom, prenom, email, telephone or '+237 699 00 00 00', role, departement, fonction, agence, now_str, cree_par))

                # Synchroniser employes_mkt
                if role in ['agent_mkt', 'directeur_mkt', 'employe_mkt'] or 'marketing' in departement.lower() or 'relation' in departement.lower():
                    cursor.execute("""
                    INSERT OR REPLACE INTO employes_mkt (matriculeEmkt, nom, prenom, telephone, email, disponibilite, role, domicile, departement, fonction, agenceRattachement, statut)
                    VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, 'Actif')
                    """, (matricule, nom, prenom, telephone, email, role, agence, departement, fonction, agence))

                # Synchroniser service_dsi
                if role in ['super_admin_dsi', 'admin_dsi', 'employe_dsi'] or 'dsi' in departement.lower() or 'tech' in departement.lower():
                    cursor.execute("""
                    INSERT OR REPLACE INTO service_dsi (matriculeDsi, nom, specialite, capacite, nomChef, contactChef, nomAgent, prenomAgent, telephone, email, role, statut, agenceRattachement)
                    VALUES (?, ?, ?, 10, 'Dr. Jean-Luc Mbarga', '+237 699 00 11 22', ?, ?, ?, ?, ?, 'Actif', ?)
                    """, (matricule, fonction, departement, nom, prenom, telephone, email, role, agence))

                conn.commit()
                self._set_cors_headers(201)
                self.wfile.write(json.dumps({
                    'status': 'success',
                    'message': f"Collaborateur {prenom} {nom} ({matricule}) enregistré avec succès.",
                    'user': {
                        'idUtilisateur': user_id,
                        'matricule': matricule,
                        'nom': nom,
                        'prenom': prenom,
                        'email': email,
                        'telephone': telephone,
                        'role': role,
                        'departement': departement,
                        'fonction': fonction,
                        'agenceRattachement': agence,
                        'statut': 'Actif'
                    }
                }).encode('utf-8'))
                return

            # 7. Création directe Employe MKT /api/employes-mkt
            elif path in ['/api/employes-mkt', '/api/employemkt', '/api/employes_mkt']:
                nom = data.get('nom', '').strip()
                prenom = data.get('prenom', '').strip()
                role = data.get('role', 'agent_mkt')
                matricule = data.get('matricule', data.get('matriculeEmkt', '')).strip().upper() or f"MKT-{int(datetime.utcnow().timestamp())%100000:05d}"
                email = data.get('email', f"{prenom.lower()}.{nom.lower()}@firsttrust-sa.com")
                telephone = data.get('telephone', '+237 699 00 00 00')
                agence = data.get('agenceRattachement', 'Agence Siège Social Akwa')
                departement = data.get('departement', 'Relation Clientèle')
                fonction = data.get('fonction', 'Conseiller Commercial')

                cursor.execute("""
                INSERT OR REPLACE INTO employes_mkt (matriculeEmkt, nom, prenom, telephone, email, disponibilite, role, domicile, departement, fonction, agenceRattachement, statut)
                VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, 'Actif')
                """, (matricule, nom, prenom, telephone, email, role, agence, departement, fonction, agence))

                cursor.execute("""
                INSERT OR REPLACE INTO utilisateurs (idUtilisateur, matricule, nom, prenom, email, telephone, role, departement, fonction, agenceRattachement, statut, dateCreation, creePar)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Actif', ?, 'DIRECTEUR_MKT')
                """, (f"usr-{int(datetime.utcnow().timestamp()*1000)}", matricule, nom, prenom, email, telephone, role, departement, fonction, agence, datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')))

                conn.commit()
                self._set_cors_headers(201)
                self.wfile.write(json.dumps({'status': 'success', 'matricule': matricule, 'message': 'Conseiller enregistré dans employes_mkt'}).encode('utf-8'))
                return

            # 8. Création directe Service DSI /api/service-dsi
            elif path in ['/api/service-dsi', '/api/servicedsi', '/api/service_dsi']:
                nom = data.get('nom', data.get('nomAgent', '')).strip()
                prenom = data.get('prenom', data.get('prenomAgent', '')).strip()
                role = data.get('role', 'super_admin_dsi')
                matricule = data.get('matricule', data.get('matriculeDsi', '')).strip().upper() or f"DSI-{int(datetime.utcnow().timestamp())%100000:05d}"
                email = data.get('email', f"{prenom.lower()}.{nom.lower()}@firsttrust-sa.com")
                telephone = data.get('telephone', '+237 671 22 33 44')
                agence = data.get('agenceRattachement', 'Direction DSI & Centre Serveur')
                departement = data.get('departement', data.get('specialite', 'Systèmes & Réseaux'))
                fonction = data.get('fonction', 'Service DSI & Supervision')

                cursor.execute("""
                INSERT OR REPLACE INTO service_dsi (matriculeDsi, nom, specialite, capacite, nomChef, contactChef, nomAgent, prenomAgent, telephone, email, role, statut, agenceRattachement)
                VALUES (?, ?, ?, 10, 'Dr. Jean-Luc Mbarga', '+237 699 00 11 22', ?, ?, ?, ?, ?, 'Actif', ?)
                """, (matricule, fonction, departement, nom, prenom, telephone, email, role, agence))

                cursor.execute("""
                INSERT OR REPLACE INTO utilisateurs (idUtilisateur, matricule, nom, prenom, email, telephone, role, departement, fonction, agenceRattachement, statut, dateCreation, creePar)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Actif', ?, 'SUPER_ADMIN_DSI')
                """, (f"usr-{int(datetime.utcnow().timestamp()*1000)}", matricule, nom, prenom, email, telephone, role, departement, fonction, agence, datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')))

                conn.commit()
                self._set_cors_headers(201)
                self.wfile.write(json.dumps({'status': 'success', 'matricule': matricule, 'message': 'Collaborateur enregistré dans service_dsi'}).encode('utf-8'))
                return

            else:
                self._set_cors_headers(404)
                self.wfile.write(json.dumps({'error': 'Route non trouvée'}).encode('utf-8'))

        finally:
            conn.close()

    def do_PUT(self):
        parsed = urlparse(self.path)
        path = parsed.path

        content_length = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(content_length).decode('utf-8') if content_length > 0 else '{}'
        try:
            data = json.loads(body)
        except:
            data = {}

        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()

        try:
            # Mise à jour statut ticket /api/demandes/<idDemande>/statut
            if path.startswith('/api/demandes/') and path.endswith('/statut'):
                id_demande = path.split('/')[3]
                statut = data.get('statut')
                traite_par = data.get('traitePar')
                note = data.get('note')

                cursor.execute("SELECT notesInternes FROM demandes WHERE idDemande = ?", (id_demande,))
                row = cursor.fetchone()
                notes_actuelles = row[0] if row and row[0] else ""
                if note:
                    notes_actuelles = f"{notes_actuelles}\n- [{datetime.utcnow().strftime('%d/%m %H:%M')}] {note}".strip()

                cursor.execute("""
                UPDATE demandes SET statut = COALESCE(?, statut), traitePar = COALESCE(?, traitePar), notesInternes = ? WHERE idDemande = ?
                """, (statut, traite_par, notes_actuelles, id_demande))
                conn.commit()

                self._set_cors_headers(200)
                self.wfile.write(json.dumps({'status': 'success', 'idDemande': id_demande, 'statut': statut}).encode('utf-8'))
                return

            # Mise à jour rôle utilisateur /api/users/<matricule>/role
            elif path.startswith('/api/users/') and path.endswith('/role'):
                matricule = path.split('/')[3].upper()
                nouveau_role = data.get('role')
                nouveau_statut = data.get('statut', 'Actif')

                cursor.execute("""
                UPDATE utilisateurs SET role = COALESCE(?, role), statut = COALESCE(?, statut) WHERE UPPER(matricule) = ?
                """, (nouveau_role, nouveau_statut, matricule))

                # Mise à jour synchronisée
                cursor.execute("UPDATE employes_mkt SET role = COALESCE(?, role), statut = COALESCE(?, statut) WHERE UPPER(matriculeEmkt) = ?", (nouveau_role, nouveau_statut, matricule))
                cursor.execute("UPDATE service_dsi SET role = COALESCE(?, role), statut = COALESCE(?, statut) WHERE UPPER(matriculeDsi) = ?", (nouveau_role, nouveau_statut, matricule))

                conn.commit()
                self._set_cors_headers(200)
                self.wfile.write(json.dumps({'status': 'success', 'matricule': matricule, 'role': nouveau_role, 'statut': nouveau_statut}).encode('utf-8'))
                return

            else:
                self._set_cors_headers(404)
                self.wfile.write(json.dumps({'error': 'Route non trouvée'}).encode('utf-8'))
        finally:
            conn.close()

    def do_DELETE(self):
        parsed = urlparse(self.path)
        path = parsed.path

        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()

        try:
            # Suppression utilisateur /api/users/<matricule>
            if path.startswith('/api/users/'):
                matricule = path.split('/')[3].upper()
                cursor.execute("DELETE FROM utilisateurs WHERE UPPER(matricule) = ?", (matricule,))
                cursor.execute("DELETE FROM employes_mkt WHERE UPPER(matriculeEmkt) = ?", (matricule,))
                cursor.execute("DELETE FROM service_dsi WHERE UPPER(matriculeDsi) = ?", (matricule,))
                conn.commit()
                self._set_cors_headers(200)
                self.wfile.write(json.dumps({'status': 'success', 'matricule': matricule, 'message': 'Utilisateur supprimé'}).encode('utf-8'))
                return
            else:
                self._set_cors_headers(404)
                self.wfile.write(json.dumps({'error': 'Route non trouvée'}).encode('utf-8'))
        finally:
            conn.close()


def run_server():
    init_database()
    print("==================================================")
    print(f"  First Trust Savings & Loan (FTSL) - Backend Python")
    print(f"  Base de données SQLite : {DB_PATH}")
    print(f"  Serveur REST API démarré sur http://127.0.0.1:{PORT}")
    print("==================================================")
    
    with socketserver.ThreadingTCPServer(("", PORT), FTSLRequestHandler) as httpd:
        httpd.allow_reuse_address = True
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nArrêt du serveur Python.")
            httpd.server_close()

if __name__ == '__main__':
    run_server()
