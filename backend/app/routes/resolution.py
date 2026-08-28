"""
========================================================================================
FIRST TRUST SAVINGS & LOAN S.A. - GESTION DES TICKETS ET SERVICES (resolution.py)
========================================================================================
Ce fichier gère le cycle de vie des demandes, réclamations, agences et liaisons interservices :
- GET/POST /api/demandes : Consultation et dépôt de dossiers
- PUT      /api/demandes/<id>/statut : Mise à jour du statut d'un ticket
- GET      /api/agences : Répertoire des agences physiques
- GET      /api/faq : Base de connaissances
- GET/POST /api/interservice : Échanges techniques DSI ⇄ Marketing
"""

from datetime import datetime
from flask import Blueprint, request, jsonify
try:
    from ..models import db, Demande, Agence, BaseDeConnaissances, Interservice
except ImportError:
    from backend.app.models import db, Demande, Agence, BaseDeConnaissances, Interservice

# Définition du Blueprint
resolution_bp = Blueprint('resolution', __name__)


@resolution_bp.route('/api/demandes', methods=['GET'])
def lister_demandes():
    """Récupère la liste de toutes les demandes et réclamations."""
    statut_filtre = request.args.get('statut')
    service_filtre = request.args.get('service')

    requete = Demande.query
    if statut_filtre:
        requete = requete.filter_by(statut=statut_filtre)
    if service_filtre:
        requete = requete.filter_by(serviceSouhaite=service_filtre)

    toutes_demandes = requete.order_by(Demande.dateDepot.desc()).all()
    return jsonify([d.to_dict() for d in toutes_demandes])


@resolution_bp.route('/api/demandes', methods=['POST'])
def creer_nouvelle_demande():
    """Enregistre un nouveau dossier ou ticket déposé par un client."""
    donnees = request.get_json() or {}
    id_ticket = f"TK-FTSL-{datetime.utcnow().strftime('%Y%m%d%H%M%S')[-6:]}"

    nouvelle_demande = Demande(
        idDemande=id_ticket,
        matriculeClt=donnees.get('matriculeClt'),
        clientNom=donnees.get('clientNom', 'Client First Trust'),
        clientTelephone=donnees.get('clientTelephone', '+237 6XX XX XX XX'),
        clientEmail=donnees.get('clientEmail', ''),
        serviceSouhaite=donnees.get('serviceSouhaite', 'Épargne & Placements'),
        objet=donnees.get('objet', 'Demande de renseignement'),
        description=donnees.get('description', ''),
        statut='Nouveau',
        priorite=donnees.get('priorite', 'Normale'),
        idAgence=donnees.get('idAgence', 1)
    )

    db.session.add(nouvelle_demande)
    db.session.commit()

    return jsonify({
        'status': 'success',
        'demande': nouvelle_demande.to_dict()
    }), 201


@resolution_bp.route('/api/demandes/<id_demande>/statut', methods=['PUT'])
def modifier_statut_demande(id_demande):
    """Met à jour le statut, le conseiller en charge ou les notes d'un ticket."""
    donnees = request.get_json() or {}
    demande = Demande.query.get(id_demande)

    if not demande:
        return jsonify({'error': 'Demande introuvable'}), 404

    if 'statut' in donnees:
        demande.statut = donnees['statut']
    if 'traitePar' in donnees:
        demande.traitePar = donnees['traitePar']
    if 'note' in donnees:
        ancienne_note = demande.notesInternes or ""
        date_str = datetime.utcnow().strftime('%d/%m %H:%M')
        demande.notesInternes = f"{ancienne_note}\n- [{date_str}] {donnees['note']}".strip()

    db.session.commit()
    return jsonify({
        'status': 'success',
        'idDemande': id_demande,
        'statut': demande.statut,
        'demande': demande.to_dict()
    })


# ======================================================================================
# 2. RÉPERTOIRE DES AGENCES & BASE DE CONNAISSANCES FAQ
# ======================================================================================
@resolution_bp.route('/api/agences', methods=['GET'])
def lister_agences():
    """Renvoie la liste officielle des agences First Trust."""
    agences = Agence.query.all()
    return jsonify([a.to_dict() for a in agences])


@resolution_bp.route('/api/faq', methods=['GET'])
def lister_faq():
    """Renvoie toutes les questions et réponses de la base de connaissances."""
    faqs = BaseDeConnaissances.query.order_by(BaseDeConnaissances.frequenceUtilisation.desc()).all()
    return jsonify([f.to_dict() for f in faqs])


# ======================================================================================
# 3. LIAISONS INTERSERVICES (DSI ⇄ DIRECTION MARKETING)
# ======================================================================================
@resolution_bp.route('/api/interservice', methods=['GET', 'POST'])
def gerer_interservice():
    """Consulte ou enregistre des consignes techniques entre la DSI et le Marketing."""
    if request.method == 'POST':
        donnees = request.get_json() or {}
        id_inter = f"INT-{datetime.utcnow().strftime('%Y%m%d%H%M%S')[-6:]}"

        nouvel_echange = Interservice(
            idInterservice=id_inter,
            idDemande=donnees.get('idDemande', 'TK-FTSL-001'),
            clientNom=donnees.get('clientNom', 'Client First Trust'),
            emetteurService='DSI',
            auteurNom=donnees.get('auteurNom', 'Christian Talla (DSI)'),
            contenu=donnees.get('contenu', ''),
            consigneMkt=donnees.get('consigneMkt', ''),
            statutDsi='Solution Validée DSI',
            statutRetourClient='Non transmis'
        )
        db.session.add(nouvel_echange)
        db.session.commit()

        return jsonify({
            'status': 'success',
            'interservice': nouvel_echange.to_dict()
        }), 201

    echanges = Interservice.query.order_by(Interservice.horodatage.desc()).all()
    return jsonify([e.to_dict() for e in echanges])
