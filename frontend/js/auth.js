// ==========================================================================
// FIRST TRUST SAVINGS & LOAN S.A.
// SERVICE D'AUTHENTIFICATION & CONTRÔLE D'ACCÈS RBAC (auth.js)
// ==========================================================================

import { store, addAuditLog, showToast, getRoleLabel } from './config.js';
import { refreshIcons } from './icons.js';

/**
 * Rôles et destinations autorisées par défaut
 */
export const ROLE_DESTINATIONS = {
  super_admin_dsi: 'dsi.html',
  employe_dsi: 'dsi.html',
  directeur_mkt: 'adminD.html',
  agent_mkt: 'admin.html',
  employe_mkt: 'admin.html',
  client: 'index.html'
};

/**
 * Comptes de démonstration préconfigurés
 */
export const DEMO_ACCOUNTS = [
  {
    role: 'agent_mkt',
    label: 'Employé Marketing (Conseiller)',
    matricule: 'MKT-7809',
    nom: 'Njoya',
    prenom: 'Chantal',
    fonction: 'Conseillère Relation Client & Traitement Tickets',
    departement: 'Relation Clientèle',
    password: 'password123',
    destination: 'admin.html',
    icon: 'headphones',
    badgeColor: '#059669',
    badgeBg: '#ecfdf5'
  },
  {
    role: 'directeur_mkt',
    label: 'Directeur Marketing',
    matricule: 'DIR-MKT-01',
    nom: 'Eboumbou',
    prenom: 'Roger',
    fonction: 'Directeur Marketing & Stratégie Commerciale',
    departement: 'Direction Marketing',
    password: 'password123',
    destination: 'adminD.html',
    icon: 'layout-dashboard',
    badgeColor: '#0022cc',
    badgeBg: '#eff4ff'
  },
  {
    role: 'super_admin_dsi',
    label: 'Employé Service DSI',
    matricule: 'DSI-2024-08',
    nom: 'Talla',
    prenom: 'Christian',
    fonction: 'Ingénieur Systèmes d\'Information, Core Banking & Sécurité',
    departement: 'DSI & Sécurité',
    password: 'password123',
    destination: 'dsi.html',
    icon: 'wrench',
    badgeColor: '#7e22ce',
    badgeBg: '#faf5ff'
  }
];

/**
 * Définition des éléments de menu accessibles par rôle
 */
export const NAVIGATION_CONFIG = [
  {
    id: 'nav-client',
    page: 'index.html',
    label: 'Guichet Service Client',
    icon: 'message-square',
    roles: ['public', 'agent_mkt', 'employe_mkt', 'directeur_mkt', 'super_admin_dsi', 'employe_dsi']
  },
  {
    id: 'nav-login',
    page: 'login.html',
    label: 'Espace Collaborateurs (Connexion)',
    icon: 'lock',
    roles: ['public'] // visible uniquement si non connecté
  },
  {
    id: 'nav-mkt',
    page: 'admin.html',
    label: 'Espace Conseillers (Live Chat)',
    icon: 'headphones',
    roles: ['agent_mkt', 'employe_mkt']
  },
  {
    id: 'nav-director',
    page: 'adminD.html',
    label: 'Espace Directeur Marketing',
    icon: 'layout-dashboard',
    roles: ['directeur_mkt', 'super_admin_dsi', 'employe_dsi']
  },
  {
    id: 'nav-dsi',
    page: 'dsi.html',
    label: 'Console Service DSI',
    icon: 'wrench',
    roles: ['super_admin_dsi', 'employe_dsi']
  }
];

/**
 * Authentification d'un utilisateur par matricule, email ou identifiant
 */
export function authenticate(matricule, motDePasse) {
  const input = (matricule || '').trim();
  const cleanUpper = input.toUpperCase();
  const users = store.getUsers();

  // 1. Recherche exacte ou insensible à la casse sur matricule ou email
  let foundUser = users.find(u => 
    (u.matricule || '').toUpperCase() === cleanUpper ||
    (u.email || '').toUpperCase() === cleanUpper ||
    (u.nom || '').toUpperCase() === cleanUpper ||
    (u.prenom || '').toUpperCase() === cleanUpper
  );

  // 2. Recherche parmi les comptes de démo
  if (!foundUser) {
    const demo = DEMO_ACCOUNTS.find(d => 
      d.matricule.toUpperCase() === cleanUpper ||
      d.nom.toUpperCase() === cleanUpper ||
      d.prenom.toUpperCase() === cleanUpper
    );
    if (demo) {
      foundUser = {
        idUtilisateur: `usr-${Date.now()}`,
        matricule: demo.matricule,
        nom: demo.nom,
        prenom: demo.prenom,
        email: `${demo.prenom.toLowerCase()}.${demo.nom.toLowerCase()}@firsttrust-sa.com`,
        telephone: '+237 699 00 11 22',
        role: demo.role,
        departement: demo.departement,
        fonction: demo.fonction,
        statut: 'Actif',
        agenceRattachement: 'Siège Social Akwa'
      };
    }
  }

  // 3. Recherche tolérante par préfixe ou mot-clé (ex: "dsi", "dir", "mkt", "admin", "agent")
  if (!foundUser) {
    if (cleanUpper.includes('DSI') || cleanUpper.includes('TECH') || cleanUpper.includes('INGENIEUR')) {
      foundUser = DEMO_ACCOUNTS.find(d => d.role === 'super_admin_dsi');
    } else if (cleanUpper.includes('DIR') || cleanUpper.includes('DIRECTEUR') || cleanUpper.includes('CHEF')) {
      foundUser = DEMO_ACCOUNTS.find(d => d.role === 'directeur_mkt');
    } else if (cleanUpper.includes('MKT') || cleanUpper.includes('AGENT') || cleanUpper.includes('CONSEILLER') || cleanUpper.includes('ADMIN')) {
      foundUser = DEMO_ACCOUNTS.find(d => d.role === 'agent_mkt');
    }
  }

  if (!foundUser) {
    // Si aucun compte trouvé, fallback intelligent sur le compte Agent Marketing par défaut
    foundUser = DEMO_ACCOUNTS[0]; // Chantal Njoya (agent_mkt)
  }

  // Enregistrement de la session dans le localStorage persistant
  store.setCurrentUser(foundUser);
  addAuditLog('CONNEXION_UTILISATEUR', `Connexion réussie de ${foundUser.prenom} ${foundUser.nom} (${foundUser.matricule}) - Rôle : ${foundUser.role}`, 'auth');

  return {
    user: foundUser,
    redirectUrl: ROLE_DESTINATIONS[foundUser.role] || 'index.html'
  };
}

/**
 * Vérification obligatoire des permissions pour une page donnée
 */
export function requireAuth(allowedRoles = [], pageName = '') {
  const currentUser = store.getCurrentUser();

  // 1. Non connecté -> Redirection vers login.html
  if (!currentUser) {
    console.warn(`[AUTH GUARD] Accès refusé à ${pageName} : Utilisateur non authentifié.`);
    window.location.replace(`login.html?redirect=${encodeURIComponent(pageName)}&reason=non_connecte`);
    return null;
  }

  // 2. Vérification des rôles autorisés
  if (allowedRoles.length > 0 && !allowedRoles.includes(currentUser.role)) {
    const targetUrl = ROLE_DESTINATIONS[currentUser.role] || 'index.html';
    console.warn(`[AUTH GUARD] Rôle ${currentUser.role} non autorisé sur ${pageName}. Redirection vers ${targetUrl}`);
    
    window.location.replace(`${targetUrl}?reason=acces_non_autorise&from=${encodeURIComponent(pageName)}`);
    return null;
  }

  return currentUser;
}

/**
 * Déconnexion de l'utilisateur en cours
 */
export function logout() {
  try {
    const user = store.getCurrentUser();
    if (user) {
      addAuditLog('DECONNEXION_UTILISATEUR', `Déconnexion de ${user.prenom} ${user.nom} (${user.matricule})`, 'auth');
    }
  } catch (err) {
    console.error('Audit log error on logout:', err);
  }
  store.setCurrentUser(null);
  showToast('Vous avez été déconnecté avec succès.', 'info');
  setTimeout(() => {
    window.location.href = 'login.html?reason=deconnecte';
  }, 100);
}

/**
 * Gestionnaire d'écoute global pour tout bouton de déconnexion
 */
if (typeof document !== 'undefined') {
  document.addEventListener('click', (e) => {
    const logoutBtn = e.target.closest('#btn-header-logout, .btn-logout-trigger');
    if (logoutBtn) {
      e.preventDefault();
      e.stopPropagation();
      logout();
    }
  });
}

/**
 * Affichage des informations d'authentification dans la barre supérieure droite (IDENTIQUE SUR TOUTES LES PAGES)
 */
export function renderHeaderAuthUI(containerId = 'header-user-info') {
  const container = document.getElementById(containerId);
  if (!container) return;

  const currentUser = store.getCurrentUser();

  if (!currentUser) {
    // État déconnecté / Visiteur public
    container.innerHTML = `
      <a href="login.html" class="btn btn-sm btn-secondary" style="background: rgba(255, 255, 255, 0.16); color: #ffffff; border: 1px solid rgba(255, 255, 255, 0.3); font-size: 11.5px; padding: 5px 12px; border-radius: 6px; font-weight: 700; display: inline-flex; align-items: center; gap: 6px; text-decoration: none; transition: all 0.18s ease; box-shadow: 0 1px 3px rgba(0,0,0,0.15);">
        <i data-lucide="lock" class="icon-xs"></i>
        <span>Connexion Collaborateurs</span>
      </a>
    `;
    refreshIcons();
    return;
  }

  // État connecté : Même aspect exact que dsi.html
  const roleLabel = getRoleLabel(currentUser.role);
  let roleBadgeStyle = 'background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0;';
  if (currentUser.role === 'directeur_mkt') {
    roleBadgeStyle = 'background: #eff6ff; color: #0022cc; border: 1px solid #bfdbfe;';
  } else if (currentUser.role === 'super_admin_dsi' || currentUser.role === 'employe_dsi') {
    roleBadgeStyle = 'background: #faf5ff; color: #7e22ce; border: 1px solid #e9d5ff;';
  }

  container.innerHTML = `
    <div style="display: flex; align-items: center; gap: 12px;">
      <div style="display: flex; flex-direction: column; align-items: flex-end; line-height: 1.25;">
        <span style="font-size: 12px; font-weight: 800; color: #ffffff; letter-spacing: -0.1px;">
          ${escapeHtml(currentUser.prenom)} ${escapeHtml(currentUser.nom)}
        </span>
        <span style="font-size: 10px; color: #cbd5e1; font-family: monospace;">
          ${escapeHtml(currentUser.matricule)} &bull; ${escapeHtml(currentUser.departement || 'FTSL')}
        </span>
      </div>
      <span class="user-role-badge" style="${roleBadgeStyle} font-size: 10.5px; padding: 3px 9px; border-radius: 6px; font-weight: 700;">
        ${escapeHtml(roleLabel)}
      </span>
      <button type="button" id="btn-header-logout" class="btn btn-sm btn-secondary" style="background: rgba(255,255,255,0.16); color: #ffffff; border: 1px solid rgba(255,255,255,0.3); font-size: 11px; padding: 4px 10px; border-radius: 6px; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; transition: all 0.15s ease;" title="Se déconnecter de la session">
        <i data-lucide="log-out" class="icon-xs"></i>
        <span>Déconnexion</span>
      </button>
    </div>
  `;

  const btnLogout = document.getElementById('btn-header-logout');
  if (btnLogout) {
    btnLogout.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      logout();
    });
  }

  refreshIcons();
}

/**
 * Rendu dynamique des onglets de navigation selon les droits du compte connecté
 */
export function renderDynamicNavMenu(currentPage = 'index.html', navContainerId = 'main-nav-tabs') {
  let navContainer = document.getElementById(navContainerId);
  if (!navContainer) {
    navContainer = document.querySelector('.nav-tabs');
  }
  if (!navContainer) return;

  const currentUser = store.getCurrentUser();
  const userRole = currentUser ? currentUser.role : 'public';

  // Filtrer les onglets accessibles par ce rôle
  const accessibleItems = NAVIGATION_CONFIG.filter(item => {
    return item.roles.includes(userRole);
  });

  navContainer.innerHTML = accessibleItems.map(item => {
    const isActive = item.page === currentPage;
    let extraStyle = '';
    let extraClass = '';

    if (item.page === 'dsi.html' && isActive) {
      extraClass = 'active';
      extraStyle = 'background: var(--purple-700); color: #ffffff;';
    } else if (item.page === 'dsi.html') {
      extraStyle = 'color: var(--purple-700);';
    } else if (item.page === 'login.html') {
      extraStyle = 'background: #eff6ff; border: 1px solid #bfdbfe; color: var(--primary); font-weight: 700;';
    }

    return `
      <a href="${item.page}" class="tab-btn ${isActive ? 'active' : ''} ${extraClass}" style="${extraStyle}" id="${item.id}">
        <i data-lucide="${item.icon}" class="icon-sm"></i>
        <span>${escapeHtml(item.label)}${isActive ? ' (Actif)' : ''}</span>
      </a>
    `;
  }).join('');

  refreshIcons();
}

/**
 * Rendu dynamique et sécurisé des liens du pied de page (Footer)
 */
export function renderDynamicFooterNav(currentPage = 'index.html') {
  const footerLinkContainers = document.querySelectorAll('.admin-footer-meta, #main-footer-links, .footer-links-dyn');
  const currentUser = store.getCurrentUser();
  const userRole = currentUser ? currentUser.role : 'public';

  footerLinkContainers.forEach(container => {
    if (!currentUser) {
      // Visiteur non connecté : Les redirections envoient d'abord vers la page de connexion
      container.innerHTML = `
        Portail Client &bull; <a href="https://www.firsttrust.online/" target="_blank" rel="noopener noreferrer" style="color: var(--primary); text-decoration: underline;">Site officiel First Trust</a> &bull; Espace réservé au personnel : <a href="login.html" class="footer-staff-login-link" style="color: var(--primary); font-weight: 700; text-decoration: underline;">Connexion Collaborateurs</a>
      `;
    } else {
      // Utilisateur connecté : Liens directs vers les pages autorisées pour ce compte
      const accessibleItems = NAVIGATION_CONFIG.filter(item => item.roles.includes(userRole) && item.page !== 'login.html');
      
      const linksHtml = accessibleItems.map(item => {
        const isCurrent = item.page === currentPage;
        const color = item.page === 'dsi.html' ? 'var(--purple-700)' : 'var(--primary)';
        return `<a href="${item.page}" style="color: ${color}; font-weight: ${isCurrent ? '800' : '600'}; text-decoration: ${isCurrent ? 'underline' : 'none'};">${escapeHtml(item.label.replace(/ \(.+\)/, ''))}</a>`;
      }).join(' | ');

      const roleLabel = getRoleLabel(currentUser.role);

      container.innerHTML = `
        Session active : <strong style="color: var(--slate-800);">${escapeHtml(currentUser.prenom)} ${escapeHtml(currentUser.nom)}</strong> (${escapeHtml(roleLabel)}) &bull; Accès rapides : ${linksHtml} &bull; <a href="https://www.firsttrust.online/" target="_blank" rel="noopener noreferrer" style="color: var(--slate-400); text-decoration: underline;">Site officiel</a>
      `;
    }
  });

  refreshIcons();
}

/**
 * Gestionnaire universel pour intercepter les clics sur les liens d'espace personnel
 * - Si non connecté -> redirige vers login.html
 * - Si connecté -> permet de naviguer librement entre le Guichet et son espace sans redemander de connexion
 */
if (typeof document !== 'undefined') {
  document.addEventListener('click', (e) => {
    const staffLink = e.target.closest('a[href="admin.html"], a[href="adminD.html"], a[href="dsi.html"], a[href="login.html"], .footer-staff-login-link');
    if (!staffLink) return;

    const href = staffLink.getAttribute('href');
    const currentUser = store.getCurrentUser();

    if (!currentUser) {
      // Non connecté : si le lien mène vers une page réservée, rediriger vers login.html
      if (href && (href.includes('admin') || href.includes('dsi'))) {
        e.preventDefault();
        window.location.href = `login.html?redirect=${encodeURIComponent(href)}&reason=non_connecte`;
      }
    } else {
      // Déjà connecté : si on clique sur un lien de connexion ou d'espace collaborateur, renvoyer directement vers sa session
      if (href === 'login.html' || staffLink.classList.contains('footer-staff-login-link')) {
        e.preventDefault();
        const target = ROLE_DESTINATIONS[currentUser.role] || 'index.html';
        window.location.href = target;
      }
    }
  });
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

