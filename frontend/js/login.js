// ==========================================================================
// FIRST TRUST SAVINGS & LOAN S.A.
// LOGIQUE DE CONNEXION & ROUTAGE RBAC (login.js)
// ==========================================================================

import { authenticate, DEMO_ACCOUNTS, ROLE_DESTINATIONS, renderHeaderAuthUI } from './auth.js';
import { showToast, store, getRoleLabel } from './config.js';
import { refreshIcons } from './icons.js';

// Exécution immédiate ou sur DOMContentLoaded
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initLoginPage);
} else {
  initLoginPage();
}

function initLoginPage() {
  renderHeaderAuthUI('header-user-info');
  refreshIcons();
  handleUrlParameters();
  setupDemoCardClicks();
  setupLoginForm();
}

/**
 * Gestion des messages d'avertissement issus de redirections
 */
function handleUrlParameters() {
  const params = new URLSearchParams(window.location.search);
  const reason = params.get('reason');
  const from = params.get('from');
  const redirect = params.get('redirect');
  const notifEl = document.getElementById('login-notification');
  const currentUser = store.getCurrentUser();

  if (!notifEl) return;

  if (reason === 'non_connecte') {
    notifEl.className = 'auth-alert error';
    notifEl.innerHTML = `
      <i data-lucide="alert-triangle" class="icon-sm"></i>
      <span>Veuillez vous authentifier pour accéder à l'espace <strong>${redirect || from || 'professionnel'}</strong>.</span>
    `;
    notifEl.style.display = 'flex';
  } else if (reason === 'acces_non_autorise') {
    notifEl.className = 'auth-alert error';
    notifEl.innerHTML = `
      <i data-lucide="shield-alert" class="icon-sm"></i>
      <span>Accès refusé : votre profil n'a pas les droits pour accéder à <strong>${from || 'cette page'}</strong>.</span>
    `;
    notifEl.style.display = 'flex';
  } else if (reason === 'deconnecte') {
    notifEl.className = 'auth-alert info';
    notifEl.innerHTML = `
      <i data-lucide="check-circle" class="icon-sm"></i>
      <span>Vous avez été déconnecté avec succès.</span>
    `;
    notifEl.style.display = 'flex';
  } else if (currentUser) {
    const targetUrl = redirect || ROLE_DESTINATIONS[currentUser.role] || 'index.html';
    notifEl.className = 'auth-alert info';
    notifEl.innerHTML = `
      <i data-lucide="info" class="icon-sm" style="color: var(--primary);"></i>
      <div style="flex: 1; display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;">
        <span>Session active : <strong>${currentUser.prenom} ${currentUser.nom}</strong> (${getRoleLabel(currentUser.role)}).</span>
        <a href="${targetUrl}" class="btn btn-sm btn-primary" style="padding: 4px 10px; font-size: 11px; text-decoration: none;">
          Accéder à mon espace &rarr;
        </a>
      </div>
    `;
    notifEl.style.display = 'flex';
  }

  refreshIcons();
}

/**
 * Clic sur les comptes de démonstration pour remplissage et connexion rapide
 */
function setupDemoCardClicks() {
  const demoCards = document.querySelectorAll('.demo-role-card');
  const matriculeInput = document.getElementById('login-matricule');

  demoCards.forEach(card => {
    card.style.cursor = 'pointer';
    card.addEventListener('click', (e) => {
      e.preventDefault();
      // Déselectionner les autres
      demoCards.forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');

      const mat = card.getAttribute('data-matricule');
      if (matriculeInput && mat) {
        matriculeInput.value = mat;
      }
      
      // Auto-connexion avec feedback et redirection
      tryLogin(mat, 'password123');
    });
  });
}

/**
 * Gestion du formulaire de connexion standard
 */
function setupLoginForm() {
  const form = document.getElementById('form-login');
  const matriculeInput = document.getElementById('login-matricule');
  const passwordInput = document.getElementById('login-password');

  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const matricule = matriculeInput ? matriculeInput.value.trim() : '';
      const password = passwordInput ? passwordInput.value : '';

      tryLogin(matricule, password);
    });
  }
}

/**
 * Exécution de l'authentification et redirection
 */
function tryLogin(matricule, password) {
  const notifEl = document.getElementById('login-notification');

  try {
    const authResult = authenticate(matricule, password);
    const { user, redirectUrl } = authResult;

    // Vérifier si une redirection spécifique était demandée dans l'URL
    const params = new URLSearchParams(window.location.search);
    const redirectParam = params.get('redirect');
    const targetUrl = redirectParam || redirectUrl;

    if (notifEl) {
      notifEl.className = 'auth-alert info';
      notifEl.style.display = 'flex';
      notifEl.innerHTML = `
        <div style="display: flex; align-items: center; justify-content: space-between; width: 100%; gap: 10px; flex-wrap: wrap;">
          <div style="display: flex; align-items: center; gap: 8px;">
            <i data-lucide="check-circle" class="icon-sm" style="color: #10b981;"></i>
            <span>Connexion réussie : <strong>${user.prenom} ${user.nom}</strong> (${user.matricule}). Redirection en cours...</span>
          </div>
          <a href="${targetUrl}" class="btn btn-sm btn-primary" style="text-decoration: none; padding: 4px 10px; font-size: 11px;">
            Accéder immédiatement &rarr;
          </a>
        </div>
      `;
      refreshIcons();
    }

    showToast(`Bienvenue ${user.prenom} ${user.nom} (${user.matricule}) ! Redirection...`, 'success');

    // Redirection immédiate
    setTimeout(() => {
      window.location.assign(targetUrl);
    }, 300);

  } catch (err) {
    if (notifEl) {
      notifEl.className = 'auth-alert error';
      notifEl.style.display = 'flex';
      notifEl.innerHTML = `
        <i data-lucide="x-circle" class="icon-sm"></i>
        <span>${err.message || 'Erreur d\'authentification.'}</span>
      `;
      refreshIcons();
    }
    showToast(err.message || 'Erreur d\'authentification.', 'error');
  }
}
