"""
========================================================================================
FIRST TRUST SAVINGS & LOAN S.A. - FICHIER PRINCIPAL FLASK (app.py)
Niveau : Débutant (Uniquement du code Flask de base, sans modules complexes)
========================================================================================
"""

import os
import sys

# Configuration des chemins d'importation
root_dir = os.path.dirname(os.path.abspath(__file__))
if root_dir not in sys.path:
    sys.path.insert(0, root_dir)

try:
    from backend.app import create_app
except ImportError:
    backend_dir = os.path.join(root_dir, 'backend')
    if backend_dir not in sys.path:
        sys.path.insert(0, backend_dir)
    from app import create_app

# Initialisation de l'application
app = create_app()

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 3000))
    print(f"Serveur First Trust en ligne sur http://localhost:{port}")
    app.run(host='0.0.0.0', port=port, debug=False)
