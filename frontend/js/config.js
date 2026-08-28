// ==========================================================================
// FIRST TRUST SAVINGS & LOAN S.A.
// CONFIGURATION CENTRALE & GESTION DU STOCKAGE PARTAGÉ (config.js)
// ==========================================================================

import { 
  INITIAL_UTILISATEURS, 
  INITIAL_AGENCES, 
  INITIAL_FAQ, 
  INITIAL_DEMANDES, 
  INITIAL_AUDIT_LOGS, 
  INITIAL_SESSIONS, 
  INITIAL_SESSION_MESSAGES,
  INITIAL_INTERSERVICE_MESSAGES,
  CLIENT_SUGGESTION_TOPICS
} from './data.js';

import { refreshIcons } from './icons.js';

export const APP_CONFIG = {
  institution: "First Trust Savings & Loan S.A.",
  acronyme: "FTSL",
  type: "Établissement de Microfinance de 2ème Catégorie",
  agrement: "Agréé par le Ministère des Finances et la COBAC",
  siteWeb: "https://www.firsttrust.online/",
  telephoneStandard: "+237 233 42 15 80",
  emailSupport: "contact@firsttrust.online",
  siegeSocial: "Boulevard de la Liberté, Akwa - BP 1530 Douala, Cameroun",
  devise: "FCFA (XAF)",
  pages: {
    client: "index.html",
    admin: "admin.html",
    dsi: "dsi.html"
  }
};

const STORAGE_KEYS = {
  CURRENT_USER: 'ftsl_current_user',
  SESSIONS: 'ftsl_sessions',
  MESSAGES: 'ftsl_messages',
  DEMANDES: 'ftsl_demandes',
  FAQ: 'ftsl_faq',
  AGENCES: 'ftsl_agences',
  AUDIT_LOGS: 'ftsl_audit_logs',
  INTERSERVICE: 'ftsl_interservice',
  ACTIVE_SESSION_ID: 'ftsl_active_session_id',
  USERS: 'ftsl_users'
};

// ==========================================================================
// STORE PERSISTANT SYNCHRONISÉ ENTRE PAGES (LOCALSTORAGE)
// ==========================================================================
export const store = {
  // Utilisateur connecté
  getCurrentUser() {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  },
  setCurrentUser(user) {
    if (user) {
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    }
  },

  // Sessions conversationnelles
  getSessions() {
    try {
      const s = localStorage.getItem(STORAGE_KEYS.SESSIONS);
      return s ? JSON.parse(s) : [...INITIAL_SESSIONS];
    } catch {
      return [...INITIAL_SESSIONS];
    }
  },
  saveSessions(sessions) {
    localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(sessions));
  },

  // Messages par session
  getMessages() {
    try {
      const m = localStorage.getItem(STORAGE_KEYS.MESSAGES);
      return m ? JSON.parse(m) : { ...INITIAL_SESSION_MESSAGES };
    } catch {
      return { ...INITIAL_SESSION_MESSAGES };
    }
  },
  saveMessages(messages) {
    localStorage.setItem(STORAGE_KEYS.MESSAGES, JSON.stringify(messages));
  },

  // Demandes et Réclamations
  getDemandes() {
    try {
      const d = localStorage.getItem(STORAGE_KEYS.DEMANDES);
      return d ? JSON.parse(d) : [...INITIAL_DEMANDES];
    } catch {
      return [...INITIAL_DEMANDES];
    }
  },
  saveDemandes(demandes) {
    localStorage.setItem(STORAGE_KEYS.DEMANDES, JSON.stringify(demandes));
  },

  // Base FAQ & NLP
  getFaq() {
    try {
      const f = localStorage.getItem(STORAGE_KEYS.FAQ);
      return f ? JSON.parse(f) : [...INITIAL_FAQ];
    } catch {
      return [...INITIAL_FAQ];
    }
  },
  saveFaq(faqList) {
    localStorage.setItem(STORAGE_KEYS.FAQ, JSON.stringify(faqList));
  },

  // Agences & GAB
  getAgences() {
    try {
      const a = localStorage.getItem(STORAGE_KEYS.AGENCES);
      return a ? JSON.parse(a) : [...INITIAL_AGENCES];
    } catch {
      return [...INITIAL_AGENCES];
    }
  },
  saveAgences(agences) {
    localStorage.setItem(STORAGE_KEYS.AGENCES, JSON.stringify(agences));
  },

  // Interservice DSI ⇄ MKT
  getInterservice() {
    try {
      const i = localStorage.getItem(STORAGE_KEYS.INTERSERVICE);
      return i ? JSON.parse(i) : [...INITIAL_INTERSERVICE_MESSAGES];
    } catch {
      return [...INITIAL_INTERSERVICE_MESSAGES];
    }
  },
  saveInterservice(list) {
    localStorage.setItem(STORAGE_KEYS.INTERSERVICE, JSON.stringify(list));
  },

  // Audit Logs
  getAuditLogs() {
    try {
      const l = localStorage.getItem(STORAGE_KEYS.AUDIT_LOGS);
      return l ? JSON.parse(l) : [...INITIAL_AUDIT_LOGS];
    } catch {
      return [...INITIAL_AUDIT_LOGS];
    }
  },
  saveAuditLogs(logs) {
    localStorage.setItem(STORAGE_KEYS.AUDIT_LOGS, JSON.stringify(logs));
  },

  // Utilisateurs RBAC
  getUsers() {
    try {
      const u = localStorage.getItem(STORAGE_KEYS.USERS);
      return u ? JSON.parse(u) : [...INITIAL_UTILISATEURS];
    } catch {
      return [...INITIAL_UTILISATEURS];
    }
  },
  saveUsers(users) {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
  },

  // Active Session ID
  getActiveSessionId() {
    return localStorage.getItem(STORAGE_KEYS.ACTIVE_SESSION_ID) || 'SES-901';
  },
  setActiveSessionId(id) {
    localStorage.setItem(STORAGE_KEYS.ACTIVE_SESSION_ID, id);
  }
};

// ==========================================================================
// NOTIFICATIONS TOAST UNIFIÉES
// ==========================================================================
export function showToast(message, type = 'info') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// ==========================================================================
// AJOUT D'ÉVÉNEMENT DANS LE JOURNAL D'AUDIT
// ==========================================================================
export function addAuditLog(action, details, type = 'system') {
  const currentUser = store.getCurrentUser();
  const logs = store.getAuditLogs();
  
  const newLog = {
    idLog: `log-${Date.now()}`,
    horodatage: new Date().toISOString().replace('T', ' ').substring(0, 19),
    auteurMatricule: currentUser ? currentUser.matricule : 'PUBLIC-CLIENT',
    auteurNom: currentUser ? `${currentUser.prenom} ${currentUser.nom}` : 'Client Web',
    roleAuteur: currentUser ? currentUser.role : 'client',
    action,
    details,
    type
  };

  logs.unshift(newLog);
  store.saveAuditLogs(logs.slice(0, 50));
}

// ==========================================================================
// HELPERS FORMATTAGE ET RÔLES
// ==========================================================================
export function getRoleLabel(role) {
  switch (role) {
    case 'super_admin_dsi': return 'Super Admin DSI';
    case 'admin_dsi': return 'Admin DSI & Monétique';
    case 'employe_dsi': return 'Ingénieur DSI & Support';
    case 'directeur_mkt': return 'Directeur Marketing';
    case 'agent_mkt': return 'Conseiller Clientèle';
    case 'employe_mkt': return 'Conseiller Clientèle';
    case 'auditeur_cobac': return 'Auditeur COBAC';
    case 'client': return 'Client Particulier';
    default: return role || 'Utilisateur';
  }
}

export function getRoleBadgeStyle(role) {
  switch (role) {
    case 'super_admin_dsi':
      return { bg: '#faf5ff', color: '#7e22ce', border: '#d8b4fe', label: 'Super Admin DSI' };
    case 'admin_dsi':
    case 'employe_dsi':
      return { bg: '#f3e8ff', color: '#6b21a8', border: '#c084fc', label: 'Admin DSI' };
    case 'directeur_mkt':
      return { bg: '#eff6ff', color: '#0022cc', border: '#93c5fd', label: 'Directeur Marketing' };
    case 'agent_mkt':
    case 'employe_mkt':
      return { bg: '#ecfdf5', color: '#059669', border: '#a7f3d0', label: 'Conseiller Clientèle' };
    case 'auditeur_cobac':
      return { bg: '#fffbeb', color: '#b45309', border: '#fde68a', label: 'Auditeur COBAC' };
    default:
      return { bg: '#f8fafc', color: '#475569', border: '#cbd5e1', label: 'Client' };
  }
}

export function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function getBadgeClass(statut) {
  switch (statut) {
    case 'Nouveau': return 'nouveau';
    case 'En cours': return 'en-cours';
    case 'Transféré DSI': return 'transfere-dsi';
    case 'Orienté Agence': return 'oriente-agence';
    case 'Résolu': return 'resolu';
    default: return 'nouveau';
  }
}
