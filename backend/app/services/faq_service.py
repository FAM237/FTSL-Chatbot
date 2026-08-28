"""
========================================================================================
FIRST TRUST SAVINGS & LOAN S.A. - SERVICE BASE DE CONNAISSANCES (faq_service.py)
========================================================================================
Ce service permet de lire, rechercher, ajouter et mettre à jour les questions/réponses
de la base de connaissances officielle de First Trust.
"""

try:
    from ..models import db, BaseDeConnaissances
except ImportError:
    from backend.app.models import db, BaseDeConnaissances


class FAQService:
    """Service de gestion des questions fréquentes et réponses institutionnelles."""

    @staticmethod
    def lister_toutes_les_faqs() -> list:
        """Récupère l'ensemble des questions FAQ triées par popularité."""
        faqs = BaseDeConnaissances.query.order_by(BaseDeConnaissances.frequenceUtilisation.desc()).all()
        return [f.to_dict() for f in faqs]

    @staticmethod
    def trouver_faq_par_id(id_faq: int) -> dict:
        """Trouve une question précise par son identifiant unique."""
        faq = BaseDeConnaissances.query.get(id_faq)
        return faq.to_dict() if faq else None

    @staticmethod
    def ajouter_faq(question: str, reponse: str, categorie: str, mots_cles: list) -> dict:
        """Ajoute une nouvelle question/réponse à la base de connaissances."""
        mots_cles_str = ','.join(mots_cles) if isinstance(mots_cles, list) else str(mots_cles)
        nouvelle_faq = BaseDeConnaissances(
            question=question.strip(),
            reponse=reponse.strip(),
            categorie=categorie.strip(),
            motsCles=mots_cles_str
        )
        db.session.add(nouvelle_faq)
        db.session.commit()
        return nouvelle_faq.to_dict()

    @staticmethod
    def incrementer_utilisation(id_faq: int):
        """Incrémente le compteur de consultation d'une question pour les statistiques."""
        faq = BaseDeConnaissances.query.get(id_faq)
        if faq:
            faq.frequenceUtilisation += 1
            db.session.commit()
