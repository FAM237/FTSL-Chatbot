import os
from dotenv import load_dotenv

# Chargement automatique des variables d'environnement si un fichier .env existe
load_dotenv()


class Config:
    """Classe de configuration principale de l'application First Trust."""

    # 1. Clé secrète pour sécuriser les sessions et les cookies
    SECRET_KEY = os.environ.get('SECRET_KEY', 'ftsl-cle-secrete-cobac-microfinance-2026')

    # 2. URL de connexion à la base de données PostgreSQL locale ou distante
    # Exemple local : postgresql://postgres:1234567890@localhost:5432/chatbot
    URL_POSTGRES_DEFAUT = 'postgresql://postgres:1234567890@localhost:5432/chatbot'
    DATABASE_URL = os.environ.get('DATABASE_URL', URL_POSTGRES_DEFAUT)

    # Si aucune URL PostgreSQL valide n'est fournie ou accessible, on utilise SQLite local
    SQLALCHEMY_DATABASE_URI = DATABASE_URL
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # Options de performance pour la base de données
    SQLALCHEMY_ENGINE_OPTIONS = {
        'pool_pre_ping': True,      # Vérifie que la connexion est vivante avant chaque requête
        'pool_recycle': 300,        # Renouvelle les connexions toutes les 5 minutes
    }

    # 3. Paramètres du Chatbot & Intelligence Artificielle
    NOM_ETABLISSEMENT = "First Trust Savings & Loan S.A."
    SEUIL_CONFIANCE_NLP = 0.35      # Score minimal (35%) pour accepter une réponse FAQ
    PORT_SERVEUR = int(os.environ.get('PORT', 3000))
