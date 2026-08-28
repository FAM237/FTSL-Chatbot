"""
========================================================================================
FIRST TRUST SAVINGS & LOAN S.A. - ROUTES DU CHATBOT & LIVE CHAT (conversation.py)
========================================================================================
Ce fichier regroupe toutes les routes d'API liées au dialogue :
- POST /api/chat : Envoi d'un message client, analyse NLP et réponse du Bot
- GET  /api/sessions : Liste des conversations actives ou en attente
- GET  /api/sessions/<id>/messages : Historique des messages d'une session
- POST /api/sessions/<id>/repondre : Réponse en direct d'un conseiller humain
"""

from datetime import datetime
from flask import Blueprint, request, jsonify
try:
    from ..models import db, Message, SessionConversation, BaseDeConnaissances, AnalyseNLP
    from ..services.nlp_service import NLPService
    from ..services.suggest_service import SuggestService
    from ..services.faq_service import FAQService
except ImportError:
    from backend.app.models import db, Message, SessionConversation, BaseDeConnaissances, AnalyseNLP
    from backend.app.services.nlp_service import NLPService
    from backend.app.services.suggest_service import SuggestService
    from backend.app.services.faq_service import FAQService

# Définition du Blueprint pour les routes de conversation
conversation_bp = Blueprint('conversation', __name__)


# ======================================================================================
# 1. ROUTE PRINCIPALE DU CHATBOT (/api/chat)
# ======================================================================================
@conversation_bp.route('/api/chat', methods=['POST'])
def discuter_avec_le_chatbot():
    """
    Reçoit le message d'un client, l'enregistre en base, analyse l'intention avec le NLP,
    sauvegarde la réponse générée et la renvoie en format JSON.
    """
    donnees = request.get_json() or {}
    message_texte = donnees.get('message', '').strip()
    id_session = donnees.get('idSession', 'SES-901')
    client_nom = donnees.get('clientNom', 'Visiteur')
    client_tel = donnees.get('clientTelephone', '+237 699 12 34 56')
    matricule_clt = donnees.get('matriculeClt')

    # Validation d'entrée
    if not message_texte:
        return jsonify({'error': 'Le message ne peut pas être vide.'}), 400

    # 1. Recherche ou création de la session de discussion
    session = SessionConversation.query.get(id_session)
    if not session:
        session = SessionConversation(
            idSession=id_session,
            matriculeClt=matricule_clt,
            clientNom=client_nom,
            clientTelephone=client_tel,
            statut='active'
        )
        db.session.add(session)
        db.session.commit()
    else:
        # Mise à jour des coordonnées du client si fournies
        session.clientNom = client_nom
        session.clientTelephone = client_tel

    # 2. Sauvegarde du message envoyé par le client
    message_client = Message(
        idSession=id_session,
        contenu=message_texte,
        emetteur='client',
        nomEmetteur=client_nom
    )
    db.session.add(message_client)

    # 3. Si un conseiller humain est déjà en cours de discussion
    if session.statut == 'prise_en_charge':
        db.session.commit()
        return jsonify({
            'status': 'en_cours_humain',
            'reponse': 'Votre message a été transmis directement à votre conseiller First Trust.',
            'emetteur': 'systeme',
            'idSession': id_session
        })

    # 4. Récupération des FAQs et exécution de l'analyse NLP
    toutes_faqs = [f.to_dict() for f in BaseDeConnaissances.query.all()]
    resultat_nlp = NLPService.analyser_message(message_texte, toutes_faqs)

    # Enregistrement de l'analyse pour les statistiques de précision
    id_analyse = f"NLP-{datetime.utcnow().strftime('%Y%m%d%H%M%S%f')[-8:]}"
    trace_nlp = AnalyseNLP(
        idAnalyse=id_analyse,
        texteUtilisateur=message_texte,
        intention=resultat_nlp['intention'],
        confiance=resultat_nlp['confiance'],
        traiteAvecSucces=(resultat_nlp['action'] != 'clarification')
    )
    db.session.add(trace_nlp)

    # 5. Application de l'action décidée par le NLP
    action = resultat_nlp['action']
    reponse_bot = resultat_nlp['reponse']
    suggestions = resultat_nlp['suggestions']

    if action == 'repondre_faq':
        faq_match = resultat_nlp.get('faq_match')
        if faq_match and 'idFaq' in faq_match:
            FAQService.incrementer_utilisation(faq_match['idFaq'])

    elif action in ['transfert_dsi', 'transfert_mkt']:
        # Le bot met la session en attente d'un agent
        session.statut = 'en_attente_agent'

    # 6. Sauvegarde de la réponse du Bot dans l'historique
    message_bot = Message(
        idSession=id_session,
        contenu=reponse_bot,
        emetteur='bot',
        nomEmetteur='Assistant Virtuel FTSL'
    )
    db.session.add(message_bot)
    db.session.commit()

    # 7. Retour propre au frontend
    return jsonify({
        'status': 'success',
        'reponse': reponse_bot,
        'emetteur': 'bot',
        'nomEmetteur': 'Assistant Virtuel FTSL',
        'intention': resultat_nlp['intention'],
        'confiance': resultat_nlp['confiance'],
        'action': resultat_nlp['action'],
        'suggestions': suggestions,
        'idSession': id_session
    })


# ======================================================================================
# 2. GESTION DES SESSIONS DE DISCUSSION (/api/sessions)
# ======================================================================================
@conversation_bp.route('/api/sessions', methods=['GET'])
def lister_toutes_les_sessions():
    """Renvoie la liste des sessions de conversation avec leur statut."""
    sessions = SessionConversation.query.order_by(SessionConversation.horodatageDebut.desc()).all()
    return jsonify([s.to_dict() for s in sessions])


@conversation_bp.route('/api/sessions/<id_session>/messages', methods=['GET'])
def recuperer_messages_session(id_session):
    """Renvoie tous les messages d'une session donnée."""
    messages = Message.query.filter_by(idSession=id_session).order_by(Message.idMessage.asc()).all()
    return jsonify([m.to_dict() for m in messages])


# ======================================================================================
# 3. PRISE EN CHARGE ET RÉPONSE PAR UN CONSEILLER HUMAIN (/api/sessions/<id>/repondre)
# ======================================================================================
@conversation_bp.route('/api/sessions/<id_session>/repondre', methods=['POST'])
def repondre_comme_agent(id_session):
    """Permet à un conseiller marketing ou support de répondre en direct au client."""
    donnees = request.get_json() or {}
    contenu = donnees.get('contenu', '').strip()
    nom_agent = donnees.get('nomAgent', 'Chantal Njoya (Conseillère Marketing)')

    if not contenu:
        return jsonify({'error': 'Le texte de la réponse ne peut pas être vide.'}), 400

    session = SessionConversation.query.get(id_session)
    if not session:
        return jsonify({'error': 'Session introuvable'}), 404

    # Passage du statut en cours d'intervention humaine
    session.statut = 'prise_en_charge'
    session.agentEnCharge = nom_agent

    # Ajout du message
    nouveau_message = Message(
        idSession=id_session,
        contenu=contenu,
        emetteur='employe',
        nomEmetteur=nom_agent
    )
    db.session.add(nouveau_message)
    db.session.commit()

    return jsonify({
        'status': 'success',
        'message': nouveau_message.to_dict()
    })
