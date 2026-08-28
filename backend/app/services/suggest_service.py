"""
========================================================================================
FIRST TRUST SAVINGS & LOAN S.A. - MOTEUR DE SUGGESTIONS (suggest_service.py)
========================================================================================
Ce service fournit des questions et raccourcis pertinents sous forme de boutons (chips)
pour aider l'utilisateur à découvrir les produits et services bancaires First Trust.
"""


class SuggestService:
    """Service de génération de suggestions contextuelles."""

    # Suggestions par défaut si aucune catégorie n'est spécifiée
    SUGGESTIONS_PAR_DEFAUT = [
        "Comment ouvrir un compte d’épargne ?",
        "Quels sont les taux de rémunération de l'épargne ?",
        "Quels sont vos types de crédits et prêts ?",
        "Comment fonctionne la collecte journalière ?",
        "Parler à un conseiller humain"
    ]

    # Suggestions ciblées par produit bancaire
    SUGGESTIONS_PAR_CATEGORIE = {
        'Épargne & Placements': [
            "Quels sont les taux des Dépôts à Terme (DAT) ?",
            "Comment fonctionne la collecte journalière ?",
            "Quelles sont les pièces pour ouvrir un compte ?"
        ],
        'Crédits & Financements': [
            "Quelles sont les conditions pour un crédit scolaire ?",
            "Comment obtenir une avance sur salaire en 24h ?",
            "Quels sont les financements pour PME & commerçants ?"
        ],
        'Transferts d’argent': [
            "Quels sont les opérateurs disponibles (Western Union, Ria, MoneyGram) ?",
            "Puis-je recharger mon compte via Orange Money / MTN MoMo ?",
            "Quels sont les horaires des guichets de transfert ?"
        ],
        'Services Digitaux': [
            "Comment réinitialiser mon mot de passe First Trust Online ?",
            "Comment télécharger mon relevé bancaire et RIB ?",
            "Signaler un incident sur l'application mobile"
        ],
        'Agences & Horaires': [
            "Où se trouve le Siège Social à Akwa Douala ?",
            "Quelles sont les agences à Yaoundé et Bafoussam ?",
            "Quels sont les horaires d'ouverture le samedi ?"
        ]
    }

    @staticmethod
    def obtenir_suggestions(nom_categorie: str = None) -> list:
        """
        Retourne une liste de 3 suggestions adaptées à la catégorie bancaire.
        """
        if nom_categorie:
            for cat, suggestions in SuggestService.SUGGESTIONS_PAR_CATEGORIE.items():
                if nom_categorie.lower() in cat.lower() or cat.lower() in nom_categorie.lower():
                    return suggestions

        return SuggestService.SUGGESTIONS_PAR_DEFAUT[:4]
