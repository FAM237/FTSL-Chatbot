"""
========================================================================================
FIRST TRUST SAVINGS & LOAN S.A. - MODÈLES DE BASE DE DONNÉES (models.py)
========================================================================================
Ce fichier définit la structure de toutes les tables de la base de données relationnelle.
Il utilise SQLAlchemy (ORM) pour permettre une lecture facile et un typage strict.
Chaque modèle possède une méthode `to_dict()` pour renvoyer des données JSON propres.
"""

from datetime import datetime
from flask_sqlalchemy import SQLAlchemy

# Instance globale de SQLAlchemy
db = SQLAlchemy()


# ======================================================================================
# 0. MODÈLE UTILISATEUR & GESTION DES RÔLES (RBAC BDD)
# ======================================================================================
class Utilisateur(db.Model):
    """Table centrale des utilisateurs, administrateurs et collaborateurs avec attribution de rôles."""
    __tablename__ = 'utilisateurs'

    idUtilisateur = db.Column(db.String(50), primary_key=True)
    matricule = db.Column(db.String(50), unique=True, nullable=False)  # Ex: DSI-2024-08, DIR-MKT-01, MKT-7809
    nom = db.Column(db.String(100), nullable=False)
    prenom = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    telephone = db.Column(db.String(30), nullable=False)
    role = db.Column(db.String(50), nullable=False, default='agent_mkt') # 'super_admin_dsi', 'admin_dsi', 'directeur_mkt', 'agent_mkt', 'auditeur_cobac', 'client'
    departement = db.Column(db.String(100), default='Relation Clientèle')
    fonction = db.Column(db.String(150), default='Conseiller Relation Client')
    agenceRattachement = db.Column(db.String(150), default='Agence Siège Social Akwa')
    statut = db.Column(db.String(30), default='Actif')                  # 'Actif', 'Inactif', 'Suspendu'
    dateCreation = db.Column(db.DateTime, default=datetime.utcnow)
    creePar = db.Column(db.String(100), default='SYSTEM')

    def to_dict(self):
        """Convertit l'utilisateur en dictionnaire JSON."""
        return {
            'idUtilisateur': self.idUtilisateur,
            'matricule': self.matricule,
            'nom': self.nom,
            'prenom': self.prenom,
            'email': self.email,
            'telephone': self.telephone,
            'role': self.role,
            'departement': self.departement,
            'fonction': self.fonction,
            'agenceRattachement': self.agenceRattachement,
            'statut': self.statut,
            'dateCreation': self.dateCreation.strftime('%Y-%m-%d %H:%M') if self.dateCreation else '',
            'creePar': self.creePar
        }


# ======================================================================================
# 1. MODÈLE CLIENT (Titulaires de comptes bancaires First Trust)
# ======================================================================================
class Client(db.Model):
    """Table des clients titulaires d'un compte d'épargne ou courant."""
    __tablename__ = 'clients'

    matriculeClt = db.Column(db.String(50), primary_key=True)   # Ex: CLT-2024-8890
    nom = db.Column(db.String(100), nullable=False)
    prenom = db.Column(db.String(100), nullable=False)
    telephone = db.Column(db.String(30), nullable=False)
    email = db.Column(db.String(120), nullable=True)
    sexe = db.Column(db.String(10), default='M')
    profession = db.Column(db.String(100), default='Commerçant')
    domicile = db.Column(db.String(150), default='Douala, Cameroun')
    statut = db.Column(db.String(50), default='Actif')
    dateInscription = db.Column(db.DateTime, default=datetime.utcnow)

    # Relations avec les autres tables
    demandes = db.relationship('Demande', backref='client', lazy=True)
    sessions = db.relationship('SessionConversation', backref='client', lazy=True)

    def to_dict(self):
        """Convertit l'objet Client en dictionnaire Python / JSON."""
        return {
            'matriculeClt': self.matriculeClt,
            'nom': self.nom,
            'prenom': self.prenom,
            'telephone': self.telephone,
            'email': self.email,
            'sexe': self.sexe,
            'profession': self.profession,
            'domicile': self.domicile,
            'statut': self.statut,
            'dateInscription': self.dateInscription.strftime('%Y-%m-%d') if self.dateInscription else ''
        }


# ======================================================================================
# 2. MODÈLE EMPLOYE MKT (Conseillers Relation Clientèle & Marketing - table employes_mkt / employemkt)
# ======================================================================================
class EmployeMKT(db.Model):
    """Table des employés de la Direction Marketing et Relation Client."""
    __tablename__ = 'employes_mkt'

    matriculeEmkt = db.Column(db.String(50), primary_key=True)  # Ex: MKT-7809
    nom = db.Column(db.String(100), nullable=False)
    prenom = db.Column(db.String(100), nullable=False)
    telephone = db.Column(db.String(30), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    disponibilite = db.Column(db.Boolean, default=True)
    role = db.Column(db.String(50), default='agent_mkt')         # 'agent_mkt' ou 'directeur_mkt'
    domicile = db.Column(db.String(150), default='Douala')
    departement = db.Column(db.String(100), default='Relation Clientèle')
    fonction = db.Column(db.String(150), default='Conseiller Commercial & Relation Client')
    agenceRattachement = db.Column(db.String(150), default='Agence Siège Social Akwa')
    statut = db.Column(db.String(30), default='Actif')

    def to_dict(self):
        """Convertit l'employé en dictionnaire JSON."""
        return {
            'matriculeEmkt': self.matriculeEmkt,
            'matricule': self.matriculeEmkt,
            'nom': self.nom,
            'prenom': self.prenom,
            'telephone': self.telephone,
            'email': self.email,
            'disponibilite': self.disponibilite,
            'role': self.role,
            'domicile': self.domicile,
            'departement': self.departement,
            'fonction': self.fonction,
            'agenceRattachement': self.agenceRattachement,
            'statut': self.statut
        }


# ======================================================================================
# 3. MODÈLE SERVICE DSI (Équipe Technique, Monétique & Sécurité - table service_dsi)
# ======================================================================================
class ServiceDSI(db.Model):
    """Table des spécialistes de la Direction des Systèmes d'Information."""
    __tablename__ = 'service_dsi'

    idService = db.Column(db.Integer, primary_key=True, autoincrement=True)
    nom = db.Column(db.String(100), nullable=False, default='Service DSI & Supervision') # Ex: Support Monétique & GAB
    specialite = db.Column(db.String(150), default='Systèmes, Monétique & Sécurité')    # Ex: Cartes GIMAC, Réseau, Core Banking
    capacite = db.Column(db.Integer, default=10)
    nomChef = db.Column(db.String(100), nullable=False, default='Dr. Jean-Luc Mbarga')
    contactChef = db.Column(db.String(50), nullable=False, default='+237 699 00 11 22')
    matriculeDsi = db.Column(db.String(50), unique=True)         # Ex: DSI-2024-08
    nomAgent = db.Column(db.String(100), nullable=False)
    prenomAgent = db.Column(db.String(100), nullable=False)
    telephone = db.Column(db.String(30), default='+237 671 22 33 44')
    email = db.Column(db.String(120), default='')
    role = db.Column(db.String(50), default='super_admin_dsi')   # 'super_admin_dsi', 'admin_dsi', 'employe_dsi'
    statut = db.Column(db.String(30), default='Actif')
    agenceRattachement = db.Column(db.String(150), default='Direction DSI & Centre Serveur')

    def to_dict(self):
        """Convertit l'agent DSI en dictionnaire JSON."""
        return {
            'idService': self.idService,
            'nom': self.nom,
            'specialite': self.specialite,
            'capacite': self.capacite,
            'nomChef': self.nomChef,
            'contactChef': self.contactChef,
            'matriculeDsi': self.matriculeDsi,
            'matricule': self.matriculeDsi,
            'nomAgent': self.nomAgent,
            'prenomAgent': self.prenomAgent,
            'nom': self.nomAgent,
            'prenom': self.prenomAgent,
            'telephone': self.telephone,
            'email': self.email,
            'role': self.role,
            'statut': self.statut,
            'agenceRattachement': self.agenceRattachement
        }


# ======================================================================================
# 4. MODÈLE AGENCE (Points de vente et guichets First Trust au Cameroun)
# ======================================================================================
class Agence(db.Model):
    """Table des agences physiques réparties sur le territoire national."""
    __tablename__ = 'agences'

    idAgence = db.Column(db.Integer, primary_key=True, autoincrement=True)
    nom = db.Column(db.String(150), nullable=False)
    adresse = db.Column(db.String(255), nullable=False)
    ville = db.Column(db.String(100), nullable=False)
    telephone = db.Column(db.String(50))
    responsable = db.Column(db.String(100))
    services = db.Column(db.String(250), default='Épargne, Crédits, Western Union, Ria, MoneyGram, OM/MoMo')
    horaires = db.Column(db.String(100), default='Lun - Ven: 07h30 - 17h00 | Sam: 08h30 - 13h00')

    def to_dict(self):
        """Convertit l'agence en dictionnaire JSON."""
        return {
            'idAgence': self.idAgence,
            'nom': self.nom,
            'adresse': self.adresse,
            'ville': self.ville,
            'telephone': self.telephone,
            'responsable': self.responsable,
            'servicesDispos': self.services,
            'horaires': self.horaires
        }


# ======================================================================================
# 5. MODÈLE BASE DE CONNAISSANCES (FAQ & Mots-clés NLP)
# ======================================================================================
class BaseDeConnaissances(db.Model):
    """Table de la base de connaissances FAQ utilisée par le Chatbot NLP."""
    __tablename__ = 'base_de_connaissances'

    idFaq = db.Column(db.Integer, primary_key=True, autoincrement=True)
    question = db.Column(db.String(255), nullable=False)
    reponse = db.Column(db.Text, nullable=False)
    categorie = db.Column(db.String(100), nullable=False)
    motsCles = db.Column(db.String(500), nullable=False)         # Mots-clés séparés par des virgules
    frequenceUtilisation = db.Column(db.Integer, default=0)
    derniereMiseAJour = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        """Convertit une question FAQ en dictionnaire JSON."""
        return {
            'idFaq': self.idFaq,
            'question': self.question,
            'reponse': self.reponse,
            'categorie': self.categorie,
            'motsCles': [k.strip() for k in self.motsCles.split(',')] if self.motsCles else [],
            'frequenceUtilisation': self.frequenceUtilisation
        }


# ======================================================================================
# 6. MODÈLE SESSION DE CONVERSATION ET MESSAGES
# ======================================================================================
class SessionConversation(db.Model):
    """Table des sessions de discussion entre un client et l'Assistant ou un conseiller."""
    __tablename__ = 'sessions_conversation'

    idSession = db.Column(db.String(50), primary_key=True)      # Ex: SES-901
    matriculeClt = db.Column(db.String(50), db.ForeignKey('clients.matriculeClt'), nullable=True)
    clientNom = db.Column(db.String(100), default='Visiteur')
    clientTelephone = db.Column(db.String(30), default='+237 699 12 34 56')
    horodatageDebut = db.Column(db.DateTime, default=datetime.utcnow)
    statut = db.Column(db.String(50), default='active')          # 'active', 'en_attente_agent', 'prise_en_charge'
    agentEnCharge = db.Column(db.String(100), nullable=True)

    # Relation avec les messages de cette session (suppression en cascade)
    messages = db.relationship('Message', backref='session', lazy=True, cascade="all, delete-orphan")

    def to_dict(self):
        """Convertit la session en dictionnaire JSON."""
        return {
            'idSession': self.idSession,
            'matriculeClt': self.matriculeClt,
            'clientNom': self.clientNom,
            'clientTelephone': self.clientTelephone,
            'horodatageDebut': self.horodatageDebut.strftime('%H:%M') if self.horodatageDebut else '',
            'statut': self.statut,
            'agentEnCharge': self.agentEnCharge
        }


class Message(db.Model):
    """Table des messages échangés au sein d'une session de chat."""
    __tablename__ = 'messages'

    idMessage = db.Column(db.Integer, primary_key=True, autoincrement=True)
    idSession = db.Column(db.String(50), db.ForeignKey('sessions_conversation.idSession'), nullable=False)
    contenu = db.Column(db.Text, nullable=False)
    horodatage = db.Column(db.DateTime, default=datetime.utcnow)
    emetteur = db.Column(db.String(20), nullable=False)          # 'client', 'bot', 'employe', 'dsi'
    nomEmetteur = db.Column(db.String(100), nullable=True)

    def to_dict(self):
        """Convertit le message en dictionnaire JSON."""
        return {
            'idMessage': self.idMessage,
            'idSession': self.idSession,
            'contenu': self.contenu,
            'horodatage': self.horodatage.strftime('%H:%M') if self.horodatage else '',
            'emetteur': self.emetteur,
            'nomEmetteur': self.nomEmetteur
        }


# ======================================================================================
# 7. MODÈLE DEMANDE / TICKET DE RÉCLAMATION OU FINANCEMENT
# ======================================================================================
class Demande(db.Model):
    """Table des dossiers et tickets déposés par les clients."""
    __tablename__ = 'demandes'

    idDemande = db.Column(db.String(50), primary_key=True)      # Ex: TK-FTSL-2024-001
    matriculeClt = db.Column(db.String(50), db.ForeignKey('clients.matriculeClt'), nullable=True)
    clientNom = db.Column(db.String(100), nullable=False)
    clientTelephone = db.Column(db.String(30), nullable=False)
    clientEmail = db.Column(db.String(120), nullable=True)
    serviceSouhaite = db.Column(db.String(100), nullable=False) # Ex: 'Épargne & Placements', 'Crédits & Financements'
    objet = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text, nullable=False)
    statut = db.Column(db.String(50), default='Nouveau')         # 'Nouveau', 'En cours', 'Résolu', 'Transféré DSI'
    priorite = db.Column(db.String(30), default='Normale')       # 'Basse', 'Normale', 'Haute', 'Urgente'
    dateDepot = db.Column(db.DateTime, default=datetime.utcnow)
    idAgence = db.Column(db.Integer, db.ForeignKey('agences.idAgence'), nullable=True)
    traitePar = db.Column(db.String(100), nullable=True)
    notesInternes = db.Column(db.Text, nullable=True)

    def to_dict(self):
        """Convertit la demande en dictionnaire JSON."""
        return {
            'idDemande': self.idDemande,
            'matriculeClt': self.matriculeClt,
            'clientNom': self.clientNom,
            'clientTelephone': self.clientTelephone,
            'clientEmail': self.clientEmail,
            'serviceSouhaite': self.serviceSouhaite,
            'objet': self.objet,
            'description': self.description,
            'statut': self.statut,
            'priorite': self.priorite,
            'dateDepot': self.dateDepot.strftime('%Y-%m-%d %H:%M') if self.dateDepot else '',
            'idAgence': self.idAgence,
            'traitePar': self.traitePar,
            'notesInternes': self.notesInternes
        }


# ======================================================================================
# 8. MODÈLE INTERSERVICE (Liaisons techniques DSI ⇄ Direction Marketing)
# ======================================================================================
class Interservice(db.Model):
    """Table des consignes et retours techniques entre la DSI et la Relation Clientèle."""
    __tablename__ = 'interservice'

    idInterservice = db.Column(db.String(50), primary_key=True)
    idDemande = db.Column(db.String(50), nullable=False)
    clientNom = db.Column(db.String(100), default='Client First Trust')
    emetteurService = db.Column(db.String(50), default='DSI')
    auteurNom = db.Column(db.String(100), default='Ingénieur DSI')
    horodatage = db.Column(db.DateTime, default=datetime.utcnow)
    contenu = db.Column(db.Text, nullable=False)
    consigneMkt = db.Column(db.Text, nullable=False)
    statutDsi = db.Column(db.String(50), default='Solution Validée DSI')
    statutRetourClient = db.Column(db.String(50), default='Non transmis')

    def to_dict(self):
        """Convertit l'échange interservice en dictionnaire JSON."""
        return {
            'idInterMsg': self.idInterservice,
            'idDemande': self.idDemande,
            'clientNom': self.clientNom,
            'emetteurService': self.emetteurService,
            'auteurNom': self.auteurNom,
            'horodatage': self.horodatage.strftime('%H:%M') if self.horodatage else '',
            'contenu': self.contenu,
            'consigneMkt': self.consigneMkt,
            'statutDsi': self.statutDsi,
            'statutRetourClient': self.statutRetourClient
        }


# ======================================================================================
# 9. MODÈLE ANALYSE NLP & AUDIT LOGS
# ======================================================================================
class AnalyseNLP(db.Model):
    """Table de traçabilité des analyses sémantiques effectuées par le moteur NLP."""
    __tablename__ = 'analyses_nlp'

    idAnalyse = db.Column(db.String(50), primary_key=True)
    texteUtilisateur = db.Column(db.Text, nullable=False)
    intention = db.Column(db.String(100), nullable=False)
    confiance = db.Column(db.Float, nullable=False)
    horodatage = db.Column(db.DateTime, default=datetime.utcnow)
    traiteAvecSucces = db.Column(db.Boolean, default=True)

    def to_dict(self):
        return {
            'idAnalyse': self.idAnalyse,
            'texteUtilisateur': self.texteUtilisateur,
            'intention': self.intention,
            'confiance': self.confiance,
            'horodatage': self.horodatage.strftime('%Y-%m-%d %H:%M:%S') if self.horodatage else '',
            'traiteAvecSucces': self.traiteAvecSucces
        }


class AuditLog(db.Model):
    """Journal d'audit et de traçabilité pour la sécurité bancaire et la conformité COBAC."""
    __tablename__ = 'audit_logs'

    idLog = db.Column(db.String(50), primary_key=True)
    horodatage = db.Column(db.DateTime, default=datetime.utcnow)
    auteurMatricule = db.Column(db.String(50), default='SYS-ADMIN')
    auteurNom = db.Column(db.String(100), default='Système')
    roleAuteur = db.Column(db.String(50), default='system')
    action = db.Column(db.String(100), nullable=False)
    details = db.Column(db.Text, nullable=True)
    typeLog = db.Column(db.String(50), default='system')

    def to_dict(self):
        return {
            'idLog': self.idLog,
            'horodatage': self.horodatage.strftime('%Y-%m-%d %H:%M:%S') if self.horodatage else '',
            'auteurMatricule': self.auteurMatricule,
            'auteurNom': self.auteurNom,
            'roleAuteur': self.roleAuteur,
            'action': self.action,
            'details': self.details,
            'type': self.typeLog
        }
