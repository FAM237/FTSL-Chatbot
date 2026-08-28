"""
========================================================================================
FIRST TRUST SAVINGS & LOAN S.A. - AUTHENTIFICATION ET GESTION DES RÔLES (auth.py)
========================================================================================
Ce fichier gère :
- POST /api/auth/login : Connexion des agents, directeurs, ingénieurs DSI et auditeurs
- GET /api/users : Liste de tous les utilisateurs et collaborateurs
- POST /api/users : Création d'un collaborateur et attribution de rôle
- PUT /api/users/<matricule>/role : Modification du rôle ou du statut
- DELETE /api/users/<matricule> : Suppression d'un utilisateur
- GET/POST /api/audit-logs : Journalisation des actions critiques (Conformité COBAC)
========================================================================================
"""

from datetime import datetime
from flask import Blueprint, request, jsonify
try:
    from ..models import db, Utilisateur, EmployeMKT, ServiceDSI, AuditLog
except ImportError:
    from backend.app.models import db, Utilisateur, EmployeMKT, ServiceDSI, AuditLog

# Définition du Blueprint
auth_bp = Blueprint('auth', __name__)


@auth_bp.route('/api/auth/login', methods=['POST'])
def connexion_utilisateur():
    """
    Vérifie le matricule/email et renvoie le profil utilisateur avec la page de redirection adaptée :
    - DSI-XXX ou Super Admin -> dsi.html    (Console DSI & Supervision Globale)
    - DIR-XXX ou Directeur   -> adminD.html (Dashboard Direction Marketing)
    - MKT-XXX ou Agent       -> admin.html  (Espace Conseiller Live Chat)
    - AUDIT-XXX ou Auditeur  -> adminD.html (Console Conformité & Pilotage)
    - CLT-XXX ou Client      -> index.html  (Guichet Numérique Client)
    """
    donnees = request.get_json() or {}
    matricule_cherche = donnees.get('matricule', '').strip()
    clean_upper = matricule_cherche.upper()

    # 1. Recherche dans la base de données relationnelle
    user_db = Utilisateur.query.filter(
        (db.func.upper(Utilisateur.matricule) == clean_upper) |
        (db.func.upper(Utilisateur.email) == clean_upper)
    ).first()

    if user_db:
        role = user_db.role
        if role in ['super_admin_dsi', 'admin_dsi', 'employe_dsi']:
            page_redirection = 'dsi.html'
        elif role == 'directeur_mkt':
            page_redirection = 'adminD.html'
        elif role in ['agent_mkt', 'employe_mkt']:
            page_redirection = 'admin.html'
        elif role == 'auditeur_cobac':
            page_redirection = 'adminD.html'
        else:
            page_redirection = 'index.html'

        # Journal d'audit de connexion
        try:
            log = AuditLog(
                idLog=f"LOG-{datetime.utcnow().strftime('%Y%m%d%H%M%S%f')[-8:]}",
                auteurMatricule=user_db.matricule,
                auteurNom=f"{user_db.prenom} {user_db.nom}",
                roleAuteur=user_db.role,
                action='CONNEXION_UTILISATEUR',
                details=f"Connexion réussie au portail ({user_db.fonction})",
                typeLog='auth'
            )
            db.session.add(log)
            db.session.commit()
        except Exception:
            pass

        return jsonify({
            'status': 'success',
            'user': user_db.to_dict(),
            'redirectUrl': page_redirection
        })

    # 2. Repli par convention de préfixe pour les accès rapides
    if clean_upper.startswith('DIR-') or 'DIRECTEUR' in clean_upper:
        utilisateur = {
            'idUtilisateur': 'usr-dir',
            'matricule': matricule_cherche or 'DIR-MKT-01',
            'nom': 'Eboumbou',
            'prenom': 'Roger',
            'role': 'directeur_mkt',
            'departement': 'Direction Marketing & Développement',
            'fonction': 'Directeur Marketing & Développement Commercial',
            'agenceRattachement': 'Direction Générale FTSL',
            'statut': 'Actif'
        }
        page_redirection = 'adminD.html'

    elif clean_upper.startswith('DSI-') or clean_upper in ['ADMIN', 'SUPERADMIN', 'ROOT']:
        utilisateur = {
            'idUtilisateur': 'usr-dsi',
            'matricule': matricule_cherche or 'DSI-2024-08',
            'nom': 'Talla',
            'prenom': 'Christian',
            'role': 'super_admin_dsi',
            'departement': 'DSI & Sécurité des Systèmes',
            'fonction': 'Ingénieur Systèmes d\'Information, Monétique & Sécurité',
            'agenceRattachement': 'Direction DSI',
            'statut': 'Actif'
        }
        page_redirection = 'dsi.html'

    elif clean_upper.startswith('AUDIT-'):
        utilisateur = {
            'idUtilisateur': 'usr-audit',
            'matricule': matricule_cherche or 'AUDIT-2024-01',
            'nom': 'Fotso',
            'prenom': 'Dieudonné',
            'role': 'auditeur_cobac',
            'departement': 'Audit Interne & Conformité',
            'fonction': 'Auditeur Interne & Contrôleur Conformité',
            'agenceRattachement': 'Direction Générale FTSL',
            'statut': 'Actif'
        }
        page_redirection = 'adminD.html'

    else:
        utilisateur = {
            'idUtilisateur': 'usr-mkt',
            'matricule': matricule_cherche or 'MKT-7809',
            'nom': 'Njoya',
            'prenom': 'Chantal',
            'role': 'agent_mkt',
            'departement': 'Relation Clientèle',
            'fonction': 'Conseillère Relation Client & Traitement Tickets',
            'agenceRattachement': 'Agence Siège Social Akwa',
            'statut': 'Actif'
        }
        page_redirection = 'admin.html'

    return jsonify({
        'status': 'success',
        'user': utilisateur,
        'redirectUrl': page_redirection
    })


# ======================================================================================
# 2. GESTION DES UTILISATEURS & ATTRIBUTION DES RÔLES (ADMIN & SUPER ADMIN)
# ======================================================================================
@auth_bp.route('/api/users', methods=['GET'])
def lister_utilisateurs():
    """Renvoie la liste complète des utilisateurs avec leurs rôles et statuts."""
    users = Utilisateur.query.order_by(Utilisateur.dateCreation.desc()).all()
    return jsonify([u.to_dict() for u in users])


@auth_bp.route('/api/users', methods=['POST'])
def creer_utilisateur():
    """
    Permet à un administrateur ou super administrateur de créer un nouvel utilisateur
    et de lui attribuer un rôle spécifique (RBAC).
    """
    donnees = request.get_json() or {}
    nom = donnees.get('nom', '').strip()
    prenom = donnees.get('prenom', '').strip()
    role = donnees.get('role', 'agent_mkt').strip()
    matricule = donnees.get('matricule', '').strip().upper()
    email = donnees.get('email', '').strip().lower()
    telephone = donnees.get('telephone', '').strip()
    departement = donnees.get('departement', 'Relation Clientèle').strip()
    fonction = donnees.get('fonction', 'Conseiller Relation Client').strip()
    agence = donnees.get('agenceRattachement', 'Agence Siège Social Akwa').strip()
    cree_par = donnees.get('creePar', 'ADMIN')

    if not nom or not prenom:
        return jsonify({'error': 'Le nom et le prénom sont obligatoires'}), 400

    # Auto-génération du matricule si non fourni
    if not matricule:
        prefixe = 'MKT'
        if role in ['super_admin_dsi', 'admin_dsi', 'employe_dsi']:
            prefixe = 'DSI'
        elif role == 'directeur_mkt':
            prefixe = 'DIR-MKT'
        elif role == 'auditeur_cobac':
            prefixe = 'AUDIT'
        elif role == 'client':
            prefixe = 'CLT'
        matricule = f"{prefixe}-{datetime.utcnow().strftime('%y%m%d%H%M')[-6:]}"

    # Auto-génération de l'email si non fourni
    if not email:
        email = f"{prenom.lower().replace(' ', '')}.{nom.lower().replace(' ', '')}@firsttrust-sa.com"

    # Vérification d'unicité du matricule ou de l'email
    existant = Utilisateur.query.filter(
        (Utilisateur.matricule == matricule) | (Utilisateur.email == email)
    ).first()

    if existant:
        return jsonify({'error': f"Un collaborateur avec le matricule '{matricule}' ou l'email '{email}' existe déjà."}), 409

    nouvel_id = f"usr-{datetime.utcnow().strftime('%Y%m%d%H%M%S%f')[-8:]}"
    user = Utilisateur(
        idUtilisateur=nouvel_id,
        matricule=matricule,
        nom=nom,
        prenom=prenom,
        email=email,
        telephone=telephone or '+237 699 00 00 00',
        role=role,
        departement=departement,
        fonction=fonction,
        agenceRattachement=agence,
        statut='Actif',
        creePar=cree_par
    )
    db.session.add(user)

    # Synchronisation vers la table EMPLOYEMKT (si rôle conseiller ou marketing)
    if role in ['agent_mkt', 'directeur_mkt', 'employe_mkt'] or 'marketing' in departement.lower() or 'relation' in departement.lower():
        employe_mkt = EmployeMKT.query.filter_by(matriculeEmkt=matricule).first()
        if not employe_mkt:
            employe_mkt = EmployeMKT(
                matriculeEmkt=matricule,
                nom=nom,
                prenom=prenom,
                telephone=telephone or '+237 699 00 00 00',
                email=email,
                disponibilite=True,
                role=role,
                domicile=agence,
                departement=departement,
                fonction=fonction,
                agenceRattachement=agence,
                statut='Actif'
            )
            db.session.add(employe_mkt)
        else:
            employe_mkt.nom = nom
            employe_mkt.prenom = prenom
            employe_mkt.telephone = telephone or employe_mkt.telephone
            employe_mkt.email = email
            employe_mkt.role = role
            employe_mkt.domicile = agence
            employe_mkt.departement = departement
            employe_mkt.fonction = fonction
            employe_mkt.agenceRattachement = agence

    # Synchronisation vers la table SERVICE_DSI (si rôle DSI ou informatique)
    if role in ['super_admin_dsi', 'admin_dsi', 'employe_dsi'] or 'dsi' in departement.lower() or 'system' in departement.lower() or 'tech' in departement.lower():
        agent_dsi = ServiceDSI.query.filter_by(matriculeDsi=matricule).first()
        if not agent_dsi:
            agent_dsi = ServiceDSI(
                matriculeDsi=matricule,
                nom=fonction or 'Service DSI & Supervision',
                specialite=departement or 'Systèmes & Réseaux',
                capacite=10,
                nomChef='Dr. Jean-Luc Mbarga',
                contactChef='+237 699 00 11 22',
                nomAgent=nom,
                prenomAgent=prenom,
                telephone=telephone or '+237 671 22 33 44',
                email=email,
                role=role,
                statut='Actif',
                agenceRattachement=agence
            )
            db.session.add(agent_dsi)
        else:
            agent_dsi.nomAgent = nom
            agent_dsi.prenomAgent = prenom
            agent_dsi.telephone = telephone or agent_dsi.telephone
            agent_dsi.email = email
            agent_dsi.role = role
            agent_dsi.statut = 'Actif'
            agent_dsi.agenceRattachement = agence

    # Enregistrement dans le journal d'audit COBAC
    log = AuditLog(
        idLog=f"LOG-{datetime.utcnow().strftime('%Y%m%d%H%M%S%f')[-8:]}",
        auteurMatricule=cree_par,
        auteurNom=f"Admin ({cree_par})",
        roleAuteur='admin',
        action='CREATION_UTILISATEUR_ROLE',
        details=f"Création de l'utilisateur {prenom} {nom} ({matricule}) avec le rôle '{role}' (synchronisé BDD PostgreSQL)",
        typeLog='admin'
    )
    db.session.add(log)
    db.session.commit()

    return jsonify({
        'status': 'success',
        'message': f"L'utilisateur {prenom} {nom} a été créé avec succès et enregistré dans la base PostgreSQL (table employes_mkt / service_dsi / utilisateurs).",
        'user': user.to_dict()
    }), 201


@auth_bp.route('/api/users/<matricule>/role', methods=['PUT'])
def modifier_role_utilisateur(matricule):
    """Permet aux admins et super admins de changer le rôle ou le statut d'un utilisateur."""
    user = Utilisateur.query.filter(db.func.upper(Utilisateur.matricule) == matricule.strip().upper()).first()
    if not user:
        return jsonify({'error': f"Utilisateur avec le matricule '{matricule}' introuvable."}), 404

    donnees = request.get_json() or {}
    ancien_role = user.role
    nouveau_role = donnees.get('role', user.role)
    nouveau_statut = donnees.get('statut', user.statut)
    nouveau_dep = donnees.get('departement', user.departement)
    nouvelle_fonction = donnees.get('fonction', user.fonction)
    modifie_par = donnees.get('modifiePar', 'ADMIN')

    user.role = nouveau_role
    user.statut = nouveau_statut
    user.departement = nouveau_dep
    user.fonction = nouvelle_fonction

    # Log d'audit
    log = AuditLog(
        idLog=f"LOG-{datetime.utcnow().strftime('%Y%m%d%H%M%S%f')[-8:]}",
        auteurMatricule=modifie_par,
        auteurNom=f"Admin ({modifie_par})",
        roleAuteur='admin',
        action='MODIFICATION_ROLE_UTILISATEUR',
        details=f"Changement de rôle pour {user.prenom} {user.nom} ({matricule}) : '{ancien_role}' -> '{nouveau_role}', Statut: '{nouveau_statut}'",
        typeLog='admin'
    )
    db.session.add(log)
    db.session.commit()

    return jsonify({
        'status': 'success',
        'message': f"Rôle et profil de {user.prenom} {user.nom} mis à jour avec succès.",
        'user': user.to_dict()
    })


@auth_bp.route('/api/users/<matricule>', methods=['DELETE'])
def supprimer_utilisateur(matricule):
    """Supprime un utilisateur ou désactive son compte."""
    user = Utilisateur.query.filter(db.func.upper(Utilisateur.matricule) == matricule.strip().upper()).first()
    if not user:
        return jsonify({'error': f"Utilisateur avec le matricule '{matricule}' introuvable."}), 404

    nom_complet = f"{user.prenom} {user.nom}"
    matricule_val = user.matricule
    db.session.delete(user)

    # Log d'audit
    log = AuditLog(
        idLog=f"LOG-{datetime.utcnow().strftime('%Y%m%d%H%M%S%f')[-8:]}",
        auteurMatricule='ADMIN',
        auteurNom='Administrateur',
        roleAuteur='admin',
        action='SUPPRESSION_UTILISATEUR',
        details=f"Suppression du compte de {nom_complet} ({matricule_val})",
        typeLog='admin'
    )
    db.session.add(log)
    db.session.commit()

    return jsonify({
        'status': 'success',
        'message': f"Le compte de {nom_complet} a été supprimé avec succès."
    })


# ======================================================================================
# 3. JOURNAL D'AUDIT ET TRAÇABILITÉ (CONFORMITÉ COBAC)
# ======================================================================================
@auth_bp.route('/api/audit-logs', methods=['GET', 'POST'])
def gerer_journal_audit():
    """Enregistre ou consulte les événements de sécurité et d'administration."""
    if request.method == 'POST':
        donnees = request.get_json() or {}
        id_log = f"LOG-{datetime.utcnow().strftime('%Y%m%d%H%M%S%f')[-8:]}"

        log = AuditLog(
            idLog=id_log,
            auteurMatricule=donnees.get('auteurMatricule', 'SYS-ADMIN'),
            auteurNom=donnees.get('auteurNom', 'Système'),
            roleAuteur=donnees.get('roleAuteur', 'system'),
            action=donnees.get('action', 'ACTION_SYSTEME'),
            details=donnees.get('details', ''),
            typeLog=donnees.get('type', 'system')
        )
        db.session.add(log)
        db.session.commit()

        return jsonify({
            'status': 'success',
            'log': log.to_dict()
        }), 201

    logs = AuditLog.query.order_by(AuditLog.horodatage.desc()).limit(50).all()
    return jsonify([l.to_dict() for l in logs])


# ======================================================================================
# 4. GESTION DES EMPLOYÉS MARKETING & CONSEILLERS (Table employes_mkt / employemkt)
# ======================================================================================
@auth_bp.route('/api/employes-mkt', methods=['GET', 'POST'])
@auth_bp.route('/api/employemkt', methods=['GET', 'POST'])
@auth_bp.route('/api/employes_mkt', methods=['GET', 'POST'])
def gerer_employes_mkt():
    """Consulte ou enregistre des conseillers directement dans la table employes_mkt."""
    if request.method == 'POST':
        donnees = request.get_json() or {}
        nom = donnees.get('nom', '').strip()
        prenom = donnees.get('prenom', '').strip()
        email = donnees.get('email', '').strip().lower()
        telephone = donnees.get('telephone', '').strip()
        role = donnees.get('role', 'agent_mkt')
        domicile = donnees.get('domicile', donnees.get('agenceRattachement', 'Douala'))
        departement = donnees.get('departement', 'Relation Clientèle')
        fonction = donnees.get('fonction', 'Conseiller Commercial & Relation Client')
        agence = donnees.get('agenceRattachement', 'Agence Siège Social Akwa')
        matricule = donnees.get('matricule', donnees.get('matriculeEmkt', '')).strip().upper()

        if not nom or not prenom:
            return jsonify({'error': 'Nom et prénom requis.'}), 400

        if not matricule:
            matricule = f"MKT-{datetime.utcnow().strftime('%y%m%d%H%M')[-6:]}"
        if not email:
            email = f"{prenom.lower().replace(' ', '')}.{nom.lower().replace(' ', '')}@firsttrust-sa.com"

        # 1. Sauvegarde dans employes_mkt
        emp = EmployeMKT.query.filter_by(matriculeEmkt=matricule).first()
        if not emp:
            emp = EmployeMKT(
                matriculeEmkt=matricule,
                nom=nom,
                prenom=prenom,
                telephone=telephone or '+237 699 00 00 00',
                email=email,
                disponibilite=True,
                role=role,
                domicile=domicile,
                departement=departement,
                fonction=fonction,
                agenceRattachement=agence,
                statut='Actif'
            )
            db.session.add(emp)
        else:
            emp.nom = nom
            emp.prenom = prenom
            emp.telephone = telephone or emp.telephone
            emp.email = email
            emp.role = role

        # 2. Sauvegarde dans utilisateurs
        usr = Utilisateur.query.filter_by(matricule=matricule).first()
        if not usr:
            usr = Utilisateur(
                idUtilisateur=f"usr-{datetime.utcnow().strftime('%Y%m%d%H%M%S%f')[-8:]}",
                matricule=matricule,
                nom=nom,
                prenom=prenom,
                email=email,
                telephone=telephone or '+237 699 00 00 00',
                role=role,
                departement=departement,
                fonction=fonction,
                agenceRattachement=agence,
                statut='Actif',
                creePar='DIRECTEUR_MKT'
            )
            db.session.add(usr)

        db.session.commit()
        return jsonify({
            'status': 'success',
            'message': f"Conseiller {prenom} {nom} ({matricule}) enregistré dans la table employes_mkt de PostgreSQL.",
            'employe': emp.to_dict()
        }), 201

    employes = EmployeMKT.query.all()
    return jsonify([e.to_dict() for e in employes])


# ======================================================================================
# 5. GESTION DES COLLABORATEURS DSI (Table service_dsi)
# ======================================================================================
@auth_bp.route('/api/service-dsi', methods=['GET', 'POST'])
@auth_bp.route('/api/servicedsi', methods=['GET', 'POST'])
@auth_bp.route('/api/service_dsi', methods=['GET', 'POST'])
def gerer_service_dsi():
    """Consulte ou enregistre des collaborateurs techniques dans la table service_dsi."""
    if request.method == 'POST':
        donnees = request.get_json() or {}
        nom = donnees.get('nom', donnees.get('nomAgent', '')).strip()
        prenom = donnees.get('prenom', donnees.get('prenomAgent', '')).strip()
        email = donnees.get('email', '').strip().lower()
        telephone = donnees.get('telephone', '').strip()
        role = donnees.get('role', 'super_admin_dsi')
        specialite = donnees.get('specialite', donnees.get('departement', 'Systèmes & Réseaux'))
        nom_service = donnees.get('nomService', donnees.get('fonction', 'Service DSI & Supervision'))
        agence = donnees.get('agenceRattachement', 'Direction DSI & Centre Serveur')
        matricule = donnees.get('matricule', donnees.get('matriculeDsi', '')).strip().upper()

        if not nom or not prenom:
            return jsonify({'error': 'Nom et prénom requis.'}), 400

        if not matricule:
            matricule = f"DSI-{datetime.utcnow().strftime('%y%m%d%H%M')[-6:]}"
        if not email:
            email = f"{prenom.lower().replace(' ', '')}.{nom.lower().replace(' ', '')}@firsttrust-sa.com"

        # 1. Sauvegarde dans service_dsi
        agent = ServiceDSI.query.filter_by(matriculeDsi=matricule).first()
        if not agent:
            agent = ServiceDSI(
                matriculeDsi=matricule,
                nom=nom_service,
                specialite=specialite,
                capacite=10,
                nomChef='Dr. Jean-Luc Mbarga',
                contactChef='+237 699 00 11 22',
                nomAgent=nom,
                prenomAgent=prenom,
                telephone=telephone or '+237 671 22 33 44',
                email=email,
                role=role,
                statut='Actif',
                agenceRattachement=agence
            )
            db.session.add(agent)
        else:
            agent.nomAgent = nom
            agent.prenomAgent = prenom
            agent.telephone = telephone or agent.telephone
            agent.email = email
            agent.role = role

        # 2. Sauvegarde dans utilisateurs
        usr = Utilisateur.query.filter_by(matricule=matricule).first()
        if not usr:
            usr = Utilisateur(
                idUtilisateur=f"usr-{datetime.utcnow().strftime('%Y%m%d%H%M%S%f')[-8:]}",
                matricule=matricule,
                nom=nom,
                prenom=prenom,
                email=email,
                telephone=telephone or '+237 671 22 33 44',
                role=role,
                departement=specialite,
                fonction=nom_service,
                agenceRattachement=agence,
                statut='Actif',
                creePar='SUPER_ADMIN_DSI'
            )
            db.session.add(usr)

        db.session.commit()
        return jsonify({
            'status': 'success',
            'message': f"Collaborateur {prenom} {nom} ({matricule}) enregistré dans la table service_dsi de PostgreSQL.",
            'agent': agent.to_dict()
        }), 201

    agents = ServiceDSI.query.all()
    return jsonify([a.to_dict() for a in agents])


