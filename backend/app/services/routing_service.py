"""
========================================================================================
FIRST TRUST SAVINGS & LOAN S.A. - SERVICE DE ROUTAGE ET ESCALADE (routing_service.py)
========================================================================================
Ce service gère l'aiguillage des demandes :
- Transfert vers un conseiller humain (Direction Marketing)
- Création automatique de ticket d'incident pour la DSI
- Recherche de l'agence First Trust la plus proche
"""

from datetime import datetime
try:
    from ..models import db, Demande, SessionConversation, Agence
except ImportError:
    from backend.app.models import db, Demande, SessionConversation, Agence


class RoutingService:
    """Service d'aiguillage des demandes et création d'incidents."""

    @staticmethod
    def transferer_vers_conseiller_mkt(id_session: str) -> dict:
        """
        Passe le statut de la conversation à 'en_attente_agent' pour que les conseillers
        de la Direction Marketing puissent prendre la main dans leur tableau de bord.
        """
        session = SessionConversation.query.get(id_session)
        if session:
            session.statut = 'en_attente_agent'
            db.session.commit()
            return {
                'statut': 'transfere_mkt',
                'message': 'Votre conversation a été transférée à notre Direction Marketing.'
            }
        return {'statut': 'erreur', 'message': 'Session non trouvée'}

    @staticmethod
    def creer_ticket_incident_dsi(donnees_ticket: dict) -> dict:
        """
        Crée un ticket d'incident technique orienté directement vers la DSI.
        """
        id_nouveau_ticket = f"TK-DSI-{datetime.utcnow().strftime('%Y%m%d%H%M%S')[-6:]}"
        demande = Demande(
            idDemande=id_nouveau_ticket,
            matriculeClt=donnees_ticket.get('matriculeClt'),
            clientNom=donnees_ticket.get('clientNom', 'Client First Trust'),
            clientTelephone=donnees_ticket.get('clientTelephone', '+237 6XX XX XX XX'),
            clientEmail=donnees_ticket.get('clientEmail'),
            serviceSouhaite='Incident Technique DSI / Monétique',
            objet=donnees_ticket.get('objet', 'Incident technique signalé via Chatbot'),
            description=donnees_ticket.get('description', ''),
            statut='Transféré DSI',
            priorite='Haute',
            idAgence=donnees_ticket.get('idAgence', 1),
            notesInternes="[DSI] Alerte générée automatiquement par le Chatbot NLP First Trust."
        )
        db.session.add(demande)
        db.session.commit()
        return demande.to_dict()

    @staticmethod
    def trouver_agence_proche(nom_ville: str) -> dict:
        """
        Recherche une agence First Trust dans la ville demandée.
        """
        if not nom_ville:
            premiere = Agence.query.first()
            return premiere.to_dict() if premiere else {}

        ville_nettoyee = nom_ville.strip().lower()
        agences = Agence.query.all()
        for a in agences:
            if ville_nettoyee in a.ville.lower() or ville_nettoyee in a.nom.lower():
                return a.to_dict()

        premiere = Agence.query.first()
        return premiere.to_dict() if premiere else {}
