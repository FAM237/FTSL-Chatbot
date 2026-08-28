"""
========================================================================================
FIRST TRUST SAVINGS & LOAN S.A. - INITIALISATION DE L'APPLICATION FLASK (__init__.py)
========================================================================================
Ce fichier crée et configure l'application Flask via le modèle "Application Factory".
Il initialise la base de données relationnelle (PostgreSQL avec secours SQLite local),
enregistre tous les Blueprints de routes, et remplit la base avec les données réelles.
"""

import os
from flask import Flask, app, jsonify, request, send_file
from flask_cors import CORS
try:
    from .config import Config
    from .models import db, Utilisateur, BaseDeConnaissances, Agence, SessionConversation, Message, Demande, AuditLog
except ImportError:
    from backend.app.config import Config
    from backend.app.models import db, Utilisateur, BaseDeConnaissances, Agence, SessionConversation, Message, Demande, AuditLog


def initialiser_donnees_premiere_fois():
    """
    Remplit automatiquement la base de données avec les informations officielles
    de First Trust Savings & Loan si la table FAQ ou Utilisateurs est encore vide.
    """
    # 0. Initialisation des Utilisateurs & Rôles
    if Utilisateur.query.count() == 0:
        print("[*] Initialisation des comptes collaborateurs et rôles First Trust...")
        utilisateurs_initiaux = [
            Utilisateur(
                idUtilisateur='usr-1',
                matricule='DSI-DIR-001',
                nom='Mbarga',
                prenom='Jean-Luc (Dr.)',
                email='jl.mbarga@firsttrust-sa.com',
                telephone='+237 699 00 11 22',
                role='super_admin_dsi',
                departement='DSI & Sécurité',
                fonction='Directeur des Systèmes d’Information & RSSI',
                agenceRattachement='Direction Générale & Centre Serveur',
                statut='Actif',
                creePar='SYSTEM'
            ),
            Utilisateur(
                idUtilisateur='usr-2',
                matricule='DSI-2024-08',
                nom='Talla',
                prenom='Christian',
                email='christian.talla@firsttrust-sa.com',
                telephone='+237 671 22 33 44',
                role='super_admin_dsi',
                departement='DSI & Sécurité',
                fonction='Ingénieur Systèmes, Plateforme Online & Sécurité',
                agenceRattachement='Direction DSI',
                statut='Actif',
                creePar='SYSTEM'
            ),
            Utilisateur(
                idUtilisateur='usr-3',
                matricule='DIR-MKT-01',
                nom='Eboumbou',
                prenom='Roger',
                email='roger.eboumbou@firsttrust-sa.com',
                telephone='+237 699 88 77 66',
                role='directeur_mkt',
                departement='Direction Marketing & Développement',
                fonction='Directeur Marketing & Développement Commercial',
                agenceRattachement='Direction Générale FTSL',
                statut='Actif',
                creePar='SYSTEM'
            ),
            Utilisateur(
                idUtilisateur='usr-4',
                matricule='MKT-7809',
                nom='Njoya',
                prenom='Chantal',
                email='chantal.njoya@firsttrust-sa.com',
                telephone='+237 670 11 22 33',
                role='agent_mkt',
                departement='Relation Clientèle',
                fonction='Conseillère Relation Client & Traitement Tickets',
                agenceRattachement='Agence Siège Social Akwa',
                statut='Actif',
                creePar='DIR-MKT-01'
            ),
            Utilisateur(
                idUtilisateur='usr-5',
                matricule='MKT-4412',
                nom='Manga',
                prenom='Paul',
                email='paul.manga@firsttrust-sa.com',
                telephone='+237 691 44 55 66',
                role='agent_mkt',
                departement='Relation Clientèle',
                fonction='Conseiller Commercial & Support Digital',
                agenceRattachement='Agence Yaoundé Bastos',
                statut='Actif',
                creePar='DIR-MKT-01'
            ),
            Utilisateur(
                idUtilisateur='usr-6',
                matricule='AUDIT-2024-01',
                nom='Fotso',
                prenom='Dieudonné',
                email='d.fotso@firsttrust-sa.com',
                telephone='+237 699 33 22 11',
                role='auditeur_cobac',
                departement='Audit Interne & Conformité',
                fonction='Auditeur Interne & Contrôleur Conformité Réglementaire',
                agenceRattachement='Direction Générale FTSL',
                statut='Actif',
                creePar='DSI-DIR-001'
            )
        ]
        for u in utilisateurs_initiaux:
            db.session.add(u)

    if BaseDeConnaissances.query.count() == 0:
        print("[*] Peuplement initial de la base de connaissances First Trust...")

        # 1. Base FAQ réelle First Trust Savings & Loan
        faqs_officielles = [
            (
                "Comment ouvrir un compte d’épargne chez First Trust Savings & Loan ?",
                "Pour ouvrir un compte d’épargne sur livret chez First Trust, présentez-vous dans l'une de nos agences muni de : votre CNI valide (ou passeport), 2 demi-photos 4x4, un plan de localisation de votre domicile, et un versement initial de 25 000 FCFA. Votre livret d’épargne vous est délivré sur place avec accès à First Trust Online.",
                "Épargne & Placements",
                "ouvrir compte epargne, ouverture compte, pieces compte, depot initial, livret epargne, cni, versement initial"
            ),
            (
                "Quels sont les taux de rémunération de l’épargne et des Dépôts à Terme (DAT) ?",
                "Chez First Trust, votre livret d’épargne est rémunéré à un taux attractif de 3,75% net par an (calculé par quinzaine et exonéré d'impôt). Pour les Dépôts à Terme (DAT) et Bons de Caisse, les taux d'intérêt sont négociables de 5% à 8% par an selon le montant (dès 1 000 000 FCFA) et la durée (6 à 36 mois).",
                "Épargne & Placements",
                "taux epargne, remuneration epargne, interet epargne, dat, depot a terme, bon de caisse, placement, taux dat"
            ),
            (
                "Comment fonctionne la collecte journalière d'épargne de First Trust ?",
                "La Collecte Journalière First Trust permet aux commerçants, artisans et revendeurs de constituer une épargne quotidienne sans se déplacer. Nos agents collecteurs assermentés passent chaque jour sur votre lieu de commerce pour sécuriser vos recettes et les verser sur votre compte.",
                "Épargne & Placements",
                "collecte journaliere, ramassage epargne, collecteur, tontine, commercants, marche, epargne quotidienne"
            ),
            (
                "Quels sont les types de crédits et prêts accordés par First Trust ?",
                "First Trust propose une gamme complète de financements adaptés : le Crédit Scolaire (pour la rentrée des classes), l'Avance sur Salaire (déblocage en 24h), le Crédit à la Consommation & Équipement, le Crédit Campagne Agricole (Cacao, Café, Coton), le Crédit Fonds de Roulement pour PME, et les Cautions & Garanties de Marchés Publics.",
                "Crédits & Financements",
                "types de credit, pret, emprunt, credit scolaire, avance sur salaire, pret consommation, campagne agricole, credit pme"
            ),
            (
                "Quelles sont les conditions et pièces requises pour obtenir un crédit ?",
                "Pour obtenir un crédit First Trust : être titulaire d'un compte actif depuis au moins 3 mois, fournir vos 3 derniers bulletins de paie et attestation de virement irrévocable (pour salariés) ou vos états financiers/registre de commerce (pour entrepreneurs), une copie de votre CNI et une garantie (caution solidaire, nantissement ou hypothèque).",
                "Crédits & Financements",
                "conditions credit, dossier pret, pieces pret, bulletin de paie, garantie pret, obtenir un pret"
            ),
            (
                "Quels sont les services de transfert d'argent disponibles chez First Trust ?",
                "First Trust est partenaire des plus grands réseaux mondiaux et nationaux : Western Union, MoneyGram, Ria Financial, WorldRemit, First Transfert, ainsi que les dépôts et retraits Orange Money et MTN Mobile Money disponibles à tous nos guichets 6 jours sur 7.",
                "Transferts d’argent",
                "transfert d argent, western union, ria, moneygram, worldremit, orange money, mtn momo, envoi argent, retrait transfert"
            ),
            (
                "Comment accéder et utiliser la banque en ligne First Trust Online ?",
                "First Trust Online (accessible sur www.firsttrust.online ou application mobile) vous permet de consulter vos soldes en temps réel, télécharger vos relevés de compte et RIB, initier des virements compte à compte et recharger vos comptes Mobile Money 24h/24 en toute sécurité.",
                "Services Digitaux",
                "first trust online, application mobile, banque en ligne, consulter solde, rib, virement en ligne, releve bancaire"
            ),
            (
                "Où sont situées les agences First Trust et quels sont leurs horaires ?",
                "Nos agences vous accueillent à Douala (Akwa Siège, Bonanjo, Ndokoti, Bonamoussadi), Yaoundé (Bastos, Kennedy, Mokolo), Bafoussam, Bamenda, Garoua, Kribi, Bertoua. Horaires : Lundi au Vendredi de 07h30 à 17h00, et le Samedi de 08h30 à 13h00.",
                "Agences & Horaires",
                "agences, adresses agences, horaires first trust, douala, yaounde, bafoussam, bamenda, garoua, kribi"
            )
        ]

        for q, r, cat, kw in faqs_officielles:
            db.session.add(BaseDeConnaissances(
                question=q,
                reponse=r,
                categorie=cat,
                motsCles=kw,
                frequenceUtilisation=50
            ))

        # 2. Agences réelles
        agences = [
            ("Agence Siège Social Akwa", "Boulevard de la Liberté / Rue Pau, Akwa", "Douala", "+237 233 42 15 80", "M. Kamga Jean"),
            ("Agence Yaoundé Bastos", "Face Ambassade du Nigéria, Bastos", "Yaoundé", "+237 222 20 45 12", "Mme Ngo Bisseck"),
            ("Agence Douala Bonanjo", "Rue des Banques, Quartier Administratif", "Douala", "+237 233 43 10 20", "M. Ewane Patrick"),
            ("Agence Douala Bonamoussadi", "Carrefour Bonamoussadi, face marché", "Douala", "+237 233 47 18 90", "M. Foko Martin"),
            ("Agence Douala Ndokoti", "Carrefour Ndokoti, Immeuble First Trust", "Douala", "+237 233 40 55 12", "Mme Tagne Viviane"),
            ("Agence Yaoundé Avenue Kennedy", "Avenue Kennedy, Centre Commercial", "Yaoundé", "+237 222 23 88 40", "M. Mbida Alexis"),
            ("Agence Yaoundé Mokolo", "Face Marché Mokolo, Yaoundé 2ème", "Yaoundé", "+237 222 21 09 60", "Mme Kouam Suzanne"),
            ("Agence Bafoussam Centre", "Carrefour Total, Centre Commercial", "Bafoussam", "+237 233 44 22 11", "M. Tchoumtchoua Guy"),
            ("Agence Bamenda Commercial", "Commercial Avenue, Down Town", "Bamenda", "+237 233 36 14 02", "M. Ngu Peter"),
            ("Agence Garoua Plateau", "Avenue des Banques, Quartier Commercial", "Garoua", "+237 222 27 10 05", "M. Abba Ousmanou")
        ]

        for nom, adr, ville, tel, resp in agences:
            db.session.add(Agence(nom=nom, adresse=adr, ville=ville, telephone=tel, responsable=resp))

        # 3. Session initiale de test
        db.session.add(SessionConversation(
            idSession='SES-901',
            clientNom='Fadimatou Abdou',
            clientTelephone='+237 699 12 34 56',
            statut='active'
        ))

        db.session.add(Message(
            idSession='SES-901',
            contenu="Bonjour ! Je suis l'Assistant Virtuel officiel de First Trust Savings & Loan. En quoi puis-je vous accompagner aujourd'hui ?",
            emetteur='bot',
            nomEmetteur='Assistant Virtuel FTSL'
        ))

        # 4. Demandes de démonstration
        db.session.add(Demande(
            idDemande='TK-FTSL-2024-001',
            clientNom='M. Armand Belinga',
            clientTelephone='+237 699 11 22 33',
            clientEmail='armand.belinga@yahoo.fr',
            serviceSouhaite='Crédits & Financements',
            objet='Demande de simulation Crédit Scolaire',
            description='Demande de financement pour la rentrée académique de 1 500 000 FCFA sur 10 mois.',
            statut='Nouveau',
            priorite='Normale'
        ))

        db.session.add(Demande(
            idDemande='TK-FTSL-2024-002',
            clientNom='Mme Sophie Ngo',
            clientTelephone='+237 677 44 55 66',
            clientEmail='sophie.ngo@gmail.com',
            serviceSouhaite='Épargne & Placements',
            objet='Ouverture Dépôt à Terme (DAT)',
            description='Placement de 5 000 000 FCFA sur 12 mois pour projet commercial.',
            statut='En cours',
            priorite='Haute',
            traitePar='Chantal Njoya'
        ))

        # 5. Log d'audit
        db.session.add(AuditLog(
            idLog='LOG-INIT-001',
            auteurMatricule='SYS-ADMIN',
            auteurNom='Système Central FTSL',
            roleAuteur='super_admin_dsi',
            action='INITIALISATION_BDD',
            details='Base de données relationnelle First Trust initialisée avec succès.',
            typeLog='system'
        ))

        db.session.commit()
        print("[+] Initialisation des données First Trust terminée avec succès.")


import mimetypes
mimetypes.init()
mimetypes.add_type('text/css', '.css')
mimetypes.add_type('application/javascript', '.js')
mimetypes.add_type('image/svg+xml', '.svg')
mimetypes.add_type('text/html', '.html')
mimetypes.add_type('application/json', '.json')

def create_app(config_class=Config):
    """
    Crée et initialise l'instance de l'application Flask :
    1. Détermine la racine du projet frontend (index.html, src, etc.)
    2. Active CORS pour toutes les requêtes
    3. Initialise SQLAlchemy (Postgres / SQLite)
    4. Enregistre les Blueprints (Conversation, Résolution, Auth)
    5. Sert les fichiers frontend (HTML, CSS, JS, SVG) avec types MIME stricts
    """
    # Détection dynamique du dossier racine du projet
    current_module_dir = os.path.dirname(os.path.abspath(__file__)) # .../backend/app
    backend_folder = os.path.abspath(os.path.join(current_module_dir, '..')) # .../backend
    root_folder = os.path.abspath(os.path.join(backend_folder, '..')) # .../Chatbot_App

    candidate_roots = [
        root_folder,
        os.path.abspath('.'),
        backend_folder,
        os.path.abspath(os.path.join(os.path.abspath('.'), '..')),
        os.path.abspath(os.path.join(os.path.abspath('.'), '..', '..'))
    ]

    for cdir in candidate_roots:
        if cdir and os.path.exists(cdir) and os.path.isfile(os.path.join(cdir, 'index.html')):
            root_folder = cdir
            break

    app = Flask(__name__, static_folder=root_folder, static_url_path='', template_folder=root_folder)
    app.config.from_object(config_class)

    # Activation de CORS
    CORS(app, resources={r"/*": {"origins": "*"}})

    # Forcer les en-têtes MIME et désactiver le cache pour éviter le blocage des CSS
    @app.after_request
    def force_static_headers(response):
        path = request.path.lower()
        if path.endswith('.css'):
            response.headers['Content-Type'] = 'text/css; charset=utf-8'
        elif path.endswith('.js'):
            response.headers['Content-Type'] = 'application/javascript; charset=utf-8'
        elif path.endswith('.svg'):
            response.headers['Content-Type'] = 'image/svg+xml'
        elif path.endswith('.html'):
            response.headers['Content-Type'] = 'text/html; charset=utf-8'
        
        response.headers['Access-Control-Allow-Origin'] = '*'
        response.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate'
        return response

    # Connexion à la base de données avec sécurité
    try:
        db.init_app(app)
        with app.app_context():
            db.create_all()
        
    except Exception as err:
        print(f"[!] Info : Basculement sur SQLite local en raison de : {err}")
        db.init_app(app)
        
        with app.app_context():
            db.create_all()


    # Enregistrement des Blueprints
    try:
        from .routes.conversation import conversation_bp
        from .routes.resolution import resolution_bp
        from .routes.auth import auth_bp
    except ImportError:
        from backend.app.routes.conversation import conversation_bp
        from backend.app.routes.resolution import resolution_bp
        from backend.app.routes.auth import auth_bp

    app.register_blueprint(conversation_bp)
    app.register_blueprint(resolution_bp)
    app.register_blueprint(auth_bp)

    # Route de santé système
    @app.route('/api/health', methods=['GET'])
    @app.route('/health', methods=['GET'])
    @app.route('/v1/health', methods=['GET'])
    def verifier_sante():
        return jsonify({
            'statut': 'en_ligne',
            'status': 'healthy',
            'institution': 'First Trust Savings & Loan S.A.',
            'agrement': 'Agrément COBAC / EMF 2ème Catégorie'
        })

    # Serveur de fichiers statiques (HTML, CSS, JS, SVG, Images)
    from flask import send_file

    def _trouver_fichier_absolu(relpath):
        clean_rel = relpath.lstrip('/\\').replace('/', os.sep).replace('\\', os.sep)
        for cdir in candidate_roots:
            if not cdir or not os.path.exists(cdir):
                continue
            # 1. Recherche directe
            full_path = os.path.abspath(os.path.join(cdir, clean_rel))
            if os.path.isfile(full_path):
                return full_path
            # 2. Si le chemin commence par src, vérifier aussi dans cdir
            if not clean_rel.startswith('src' + os.sep):
                src_path = os.path.abspath(os.path.join(cdir, 'src', clean_rel))
                if os.path.isfile(src_path):
                    return src_path
        return None

    def _get_mimetype(filepath):
        lower_name = filepath.lower()
        if lower_name.endswith('.css'):
            return 'text/css; charset=utf-8'
        elif lower_name.endswith('.js'):
            return 'application/javascript; charset=utf-8'
        elif lower_name.endswith('.html') or lower_name.endswith('.htm'):
            return 'text/html; charset=utf-8'
        elif lower_name.endswith('.json'):
            return 'application/json; charset=utf-8'
        elif lower_name.endswith('.svg'):
            return 'image/svg+xml'
        elif lower_name.endswith('.png'):
            return 'image/png'
        elif lower_name.endswith('.jpg') or lower_name.endswith('.jpeg'):
            return 'image/jpeg'
        elif lower_name.endswith('.ico'):
            return 'image/x-icon'
        elif lower_name.endswith('.woff2'):
            return 'font/woff2'
        elif lower_name.endswith('.woff'):
            return 'font/woff'
        elif lower_name.endswith('.ttf'):
            return 'font/ttf'
        return None

    # Route dédiée pour le dossier /src/ (style.css, chatbot.css, dashboard.css, etc.)
    @app.route('/src/<path:filename>')
    def servir_dossier_src(filename):
        full_path = _trouver_fichier_absolu(os.path.join('src', filename))
        if full_path:
            return send_file(full_path, mimetype=_get_mimetype(full_path))
        return jsonify({'error': f'Fichier source introuvable : src/{filename}'}), 404

    @app.route('/')
    def accueil():
        full_path = _trouver_fichier_absolu('index.html')
        if full_path:
            return send_file(full_path, mimetype='text/html; charset=utf-8')
        return jsonify({'message': 'First Trust Backend API is running', 'status': 'ok'})

    @app.route('/<path:filename>')
    def servir_fichier_statique(filename):
        # Ne pas intercepter les routes API
        if filename.startswith('api/') or filename.startswith('v1/'):
            return jsonify({'error': f'Route API introuvable : /{filename}'}), 404

        full_path = _trouver_fichier_absolu(filename)
        if full_path:
            mimetype = _get_mimetype(full_path)
            return send_file(full_path, mimetype=mimetype)
        return jsonify({'error': f'Fichier introuvable : {filename}'}), 404

    # Initialisation des données
    with app.app_context():
        initialiser_donnees_premiere_fois()

    return app
