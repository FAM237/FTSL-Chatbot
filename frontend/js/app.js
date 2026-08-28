// ==========================================================================
// FIRST TRUST SAVINGS & LOAN - APPLICATION CONTROLLER (VANILLA JS)
// ==========================================================================

import { 
  INITIAL_UTILISATEURS, 
  INITIAL_AGENCES, 
  INITIAL_FAQ, 
  INITIAL_DEMANDES, 
  INITIAL_AUDIT_LOGS, 
  INITIAL_SESSIONS, 
  INITIAL_SESSION_MESSAGES,
  CLIENT_SUGGESTION_TOPICS,
  INITIAL_INTERSERVICE_MESSAGES
} from './data.js';

import { analyserMessage } from './nlp.js';
import { refreshIcons } from './icons.js';
import { renderHeaderAuthUI, renderDynamicNavMenu, renderDynamicFooterNav } from './auth.js';
import { store } from './config.js';

// Application State
const state = {
  currentView: 'client',
  currentUser: INITIAL_UTILISATEURS[1], // Chantal Njoya (Agent MKT) par défaut
  utilisateurs: [...INITIAL_UTILISATEURS],
  agences: [...INITIAL_AGENCES],
  faqList: [...INITIAL_FAQ],
  demandes: [...INITIAL_DEMANDES],
  auditLogs: [...INITIAL_AUDIT_LOGS],
  sessions: [...INITIAL_SESSIONS],
  messagesBySession: { ...INITIAL_SESSION_MESSAGES },
  interserviceMessages: [...INITIAL_INTERSERVICE_MESSAGES],
  activeSessionId: 'SES-901',
  isCopilotOpen: false,
  selectedAgencyCity: 'all',
  selectedSuggestionCategory: 'all'
};


// ==========================================================================
// TOAST NOTIFICATIONS
// ==========================================================================
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3500);
}

// ==========================================================================
// AUDIT LOG HELPER
// ==========================================================================
function addAuditLog(action, details, type) {
  const newLog = {
    idLog: `log-${Date.now()}`,
    horodatage: new Date().toISOString().replace('T', ' ').substring(0, 19),
    auteurMatricule: state.currentUser ? state.currentUser.matricule : 'ANONYME',
    auteurNom: state.currentUser ? `${state.currentUser.prenom} ${state.currentUser.nom}` : 'Visiteur',
    roleAuteur: state.currentUser ? state.currentUser.role : 'client',
    action,
    details,
    type
  };
  state.auditLogs.unshift(newLog);
  renderAuditLogs();
}

// ==========================================================================
// VIEW ROUTER & PERMISSIONS
// ==========================================================================
export function switchView(viewName) {
  state.currentView = viewName;

  // Update tabs visual state
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.view === viewName);
  });

  // Hide all sections, show active
  document.querySelectorAll('.view-section').forEach(sec => {
    sec.classList.remove('active');
  });

  const activeSection = document.getElementById(`view-${viewName}`);
  if (activeSection) {
    activeSection.classList.add('active');
  }

  renderHeader();
  renderCurrentView();
  refreshIcons();
}

function renderHeader() {
  const user = state.currentUser;
  const userRoleEl = document.getElementById('nav-user-info');
  const dsiTab = document.getElementById('tab-admin_faq');
  const usersTab = document.getElementById('tab-users');
  const copilotBtn = document.getElementById('btn-open-copilot');

  if (userRoleEl) {
    if (user) {
      userRoleEl.innerHTML = `
        <span style="color: #cbd5e1;">Connecté :</span>
        <strong style="color: #ffffff;">${escapeHtml(user.prenom)} ${escapeHtml(user.nom)}</strong>
        <span class="user-role-badge role-${user.role}">${getRoleLabel(user.role)}</span>
        <button id="btn-logout" class="btn btn-secondary btn-sm" style="margin-left: 8px; padding: 3px 8px; font-size: 11px; display: inline-flex; align-items: center; gap: 4px;">
          <i data-lucide="log-out" class="icon-xs"></i>
          <span>Déconnexion</span>
        </button>
      `;
      document.getElementById('btn-logout')?.addEventListener('click', () => {
        state.currentUser = null;
        showToast('Vous avez été déconnecté.', 'info');
        switchView('client');
      });
    } else {
      userRoleEl.innerHTML = `
        <button id="btn-top-login" class="btn btn-sm" style="background: rgba(255,255,255,0.15); color: #fff; border: 1px solid rgba(255,255,255,0.3); display: inline-flex; align-items: center; gap: 6px;">
          <i data-lucide="key" class="icon-xs"></i>
          <span>Connexion Collaborateur / Client</span>
        </button>
      `;
      document.getElementById('btn-top-login')?.addEventListener('click', openLoginModal);
    }
  }

  // Role based tab restrictions
  const isSuperAdminDsi = user?.role === 'super_admin_dsi';
  const isDirecteurMkt = user?.role === 'directeur_mkt';
  const isStaff = isSuperAdminDsi || isDirecteurMkt || user?.role === 'agent_mkt';

  if (dsiTab) dsiTab.style.display = isSuperAdminDsi ? 'inline-flex' : 'none';
  if (usersTab) usersTab.style.display = (isSuperAdminDsi || isDirecteurMkt) ? 'inline-flex' : 'none';
  if (copilotBtn) copilotBtn.style.display = isStaff ? 'inline-flex' : 'none';

  // Badges count
  const pendingCount = state.sessions.filter(s => s.statut === 'en_attente_agent').length;
  const badgeMkt = document.getElementById('badge-mkt-count');
  if (badgeMkt) {
    badgeMkt.textContent = pendingCount;
    badgeMkt.style.display = pendingCount > 0 ? 'inline-flex' : 'none';
  }

  const dsiPendingCount = state.demandes.filter(d => d.statut === 'Transféré DSI').length;
  const badgeDsi = document.getElementById('badge-dsi-count');
  if (badgeDsi) {
    badgeDsi.textContent = dsiPendingCount;
    badgeDsi.style.display = dsiPendingCount > 0 ? 'inline-flex' : 'none';
  }

  refreshIcons();
}

function getRoleLabel(role) {
  switch (role) {
    case 'super_admin_dsi': return 'Super Admin DSI';
    case 'directeur_mkt': return 'Directeur Marketing';
    case 'agent_mkt': return 'Employé MKT';
    default: return 'Client FTSL';
  }
}

function renderCurrentView() {
  switch (state.currentView) {
    case 'client':
      renderClientChat();
      break;
    case 'marketing':
      renderMarketingDashboard();
      break;
    case 'dsi':
      renderDsiDashboard();
      break;
    case 'admin_faq':
      renderFaqAdmin();
      break;
    case 'users':
      renderUsersTable();
      break;
    case 'agences':
      renderAgenciesView();
      break;
    case 'analytics':
      renderAnalyticsView();
      break;
    default:
      break;
  }
  refreshIcons();
}

// ==========================================================================
// 1. ESPACE CLIENT & CHATBOT
// ==========================================================================
function renderClientChat() {
  const container = document.getElementById('chat-messages-container');
  if (!container) return;

  const messages = state.messagesBySession[state.activeSessionId] || [];
  container.innerHTML = '';

  messages.forEach(msg => {
    const row = document.createElement('div');
    row.className = `msg-row ${msg.emetteur}`;
    row.innerHTML = `
      <div class="msg-bubble">${escapeHtml(msg.contenu)}</div>
      <div class="msg-meta">${escapeHtml(msg.nomEmetteur || msg.emetteur)} &bull; ${msg.horodatage}</div>
    `;
    container.appendChild(row);
  });

  container.scrollTop = container.scrollHeight;

  // Render question suggestions and starter chips
  renderQuestionSuggestions();
  
  // Render quick chips above input if empty
  const chipsContainer = document.getElementById('chat-suggestions-chips');
  if (chipsContainer && chipsContainer.children.length === 0) {
    renderChips([
      "Comment ouvrir un compte épargne ?",
      "Quels sont les taux de crédit ?",
      "Ma carte est avalée au distributeur",
      "Trouver une agence First Trust"
    ]);
  }
}

function renderQuestionSuggestions() {
  const navContainer = document.getElementById('questions-category-nav');
  const gridContainer = document.getElementById('client-questions-grid');
  if (!navContainer || !gridContainer) return;

  // Render Categories
  navContainer.innerHTML = '';
  CLIENT_SUGGESTION_TOPICS.forEach(topic => {
    const isAct = state.selectedSuggestionCategory === topic.id;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `category-pill-btn ${isAct ? 'active' : ''}`;
    btn.innerHTML = `<i data-lucide="${topic.icon}" class="icon-xs"></i> <span>${escapeHtml(topic.label)}</span>`;
    btn.addEventListener('click', () => {
      state.selectedSuggestionCategory = topic.id;
      renderQuestionSuggestions();
    });
    navContainer.appendChild(btn);
  });

  // Render Questions Grid
  gridContainer.innerHTML = '';
  let questionsToDisplay = [];
  if (state.selectedSuggestionCategory === 'all') {
    CLIENT_SUGGESTION_TOPICS.filter(t => t.id !== 'all').forEach(t => {
      t.questions.forEach(q => questionsToDisplay.push({ ...q, categoryLabel: t.label, icon: t.icon }));
    });
  } else {
    const activeTopic = CLIENT_SUGGESTION_TOPICS.find(t => t.id === state.selectedSuggestionCategory);
    if (activeTopic) {
      activeTopic.questions.forEach(q => questionsToDisplay.push({ ...q, categoryLabel: activeTopic.label, icon: activeTopic.icon }));
    }
  }

  questionsToDisplay.forEach(item => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'question-chip-card';
    card.innerHTML = `
      <div style="display: flex; align-items: center; gap: 8px;">
        <i data-lucide="${item.icon || 'help-circle'}" class="icon-xs" style="color: var(--primary); flex-shrink: 0;"></i>
        <span>${escapeHtml(item.titre)}</span>
      </div>
      <i data-lucide="corner-down-right" class="icon-xs" style="color: var(--slate-400); flex-shrink: 0;"></i>
    `;
    card.addEventListener('click', () => {
      handleClientSendMessage(item.question);
    });
    gridContainer.appendChild(card);
  });

  refreshIcons();
}

export function handleClientSendMessage(text) {
  if (!text || !text.trim()) return;

  const userMsg = {
    idMessage: `m-${Date.now()}`,
    idSession: state.activeSessionId,
    contenu: text.trim(),
    horodatage: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    emetteur: 'client',
    nomEmetteur: 'Client'
  };

  if (!state.messagesBySession[state.activeSessionId]) {
    state.messagesBySession[state.activeSessionId] = [];
  }
  state.messagesBySession[state.activeSessionId].push(userMsg);
  renderClientChat();

  // Run NLP Engine
  setTimeout(() => {
    const nlpRes = analyserMessage(text, state.faqList, state.agences);
    
    const botMsg = {
      idMessage: `m-${Date.now() + 1}`,
      idSession: state.activeSessionId,
      contenu: nlpRes.reponseTexte,
      horodatage: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      emetteur: 'bot',
      nomEmetteur: 'Assistant FTSL'
    };

    state.messagesBySession[state.activeSessionId].push(botMsg);
    renderClientChat();

    // Render suggestions chips
    renderChips(nlpRes.suggestions);

    // If DSI incident or human transfer, update session status
    if (nlpRes.typeAction === 'transfert_mkt' || nlpRes.typeAction === 'transfert_dsi') {
      const sess = state.sessions.find(s => s.idSession === state.activeSessionId);
      if (sess) {
        sess.statut = 'en_attente_agent';
        sess.derniereActivite = 'À l’instant';
      }
      renderHeader();
    }
  }, 400);
}

function renderChips(chips) {
  const container = document.getElementById('chat-suggestions-chips');
  if (!container) return;
  container.innerHTML = '';
  chips.forEach(chipText => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip-btn';
    chip.textContent = chipText;
    chip.addEventListener('click', () => {
      handleClientSendMessage(chipText);
    });
    container.appendChild(chip);
  });
}

export function requestHumanAgent() {
  const sess = state.sessions.find(s => s.idSession === state.activeSessionId);
  if (sess) {
    sess.statut = 'en_attente_agent';
  }

  const alertMsg = {
    idMessage: `m-${Date.now()}`,
    idSession: state.activeSessionId,
    contenu: "Votre session a été transférée en priorité à un conseiller de l'équipe Marketing. Un agent humain va intervenir d'ici quelques instants.",
    horodatage: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    emetteur: 'bot',
    nomEmetteur: 'Assistant FTSL'
  };

  state.messagesBySession[state.activeSessionId].push(alertMsg);
  renderClientChat();
  renderHeader();
  showToast('Session transférée avec succès à un conseiller clientèle.', 'success');
}

// ==========================================================================
// 2. ESPACE MARKETING (EMPLOYÉ & DIRECTEUR) & LIAISON DSI
// ==========================================================================
function renderMarketingDashboard() {
  // 1. Sessions queue
  const queueContainer = document.getElementById('mkt-sessions-list');
  if (queueContainer) {
    queueContainer.innerHTML = '';
    state.sessions.forEach(sess => {
      const isSelected = sess.idSession === state.activeSessionId;
      const card = document.createElement('div');
      card.className = `card ${isSelected ? 'selected' : ''}`;
      card.style.padding = '12px';
      card.style.marginBottom = '8px';
      card.style.cursor = 'pointer';
      card.style.border = isSelected ? '2px solid var(--primary)' : '1px solid var(--slate-200)';
      card.style.backgroundColor = isSelected ? 'var(--primary-light)' : '#ffffff';

      card.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
          <strong style="font-size: 13px;">${escapeHtml(sess.clientNom)}</strong>
          <span class="badge badge-${sess.statut === 'en_attente_agent' ? 'nouveau' : 'en-cours'}">${sess.statut}</span>
        </div>
        <div style="font-size: 11px; color: var(--slate-500);">Tél: ${sess.clientTelephone} &bull; ${sess.derniereActivite}</div>
        <div style="margin-top: 8px; display: flex; gap: 6px;">
          <button class="btn btn-primary btn-sm btn-takeover" data-id="${sess.idSession}">
            ${sess.statut === 'prise_en_charge' ? 'Ouvrir le chat' : 'Prendre en charge'}
          </button>
        </div>
      `;

      card.querySelector('.btn-takeover')?.addEventListener('click', (e) => {
        e.stopPropagation();
        state.activeSessionId = sess.idSession;
        sess.statut = 'prise_en_charge';
        sess.agentEnCharge = state.currentUser ? `${state.currentUser.prenom} ${state.currentUser.nom}` : 'Chantal Njoya';
        renderMarketingDashboard();
        renderHeader();
        showToast(`Vous avez pris en charge la session de ${sess.clientNom}.`, 'success');
      });

      card.addEventListener('click', () => {
        state.activeSessionId = sess.idSession;
        renderMarketingDashboard();
      });

      queueContainer.appendChild(card);
    });
  }

  // 2. Active Chat messages for MKT
  const chatContainer = document.getElementById('mkt-chat-stream');
  if (chatContainer) {
    chatContainer.innerHTML = '';
    const activeMessages = state.messagesBySession[state.activeSessionId] || [];
    activeMessages.forEach(msg => {
      const row = document.createElement('div');
      row.className = `msg-row ${msg.emetteur}`;
      row.innerHTML = `
        <div class="msg-bubble">${escapeHtml(msg.contenu)}</div>
        <div class="msg-meta">${escapeHtml(msg.nomEmetteur || msg.emetteur)} &bull; ${msg.horodatage}</div>
      `;
      chatContainer.appendChild(row);
    });
    chatContainer.scrollTop = chatContainer.scrollHeight;
  }

  // 3. Liaison Interservice DSI & Retours Clients
  renderMktInterserviceList();

  // 4. Tickets table
  renderMktTicketsTable();
  refreshIcons();
}

function renderMktInterserviceList() {
  const container = document.getElementById('mkt-interservice-list');
  if (!container) return;
  container.innerHTML = '';

  if (state.interserviceMessages.length === 0) {
    container.innerHTML = `<p style="font-size: 12px; color: var(--slate-500); font-style: italic;">Aucune directive technique DSI en attente.</p>`;
    return;
  }

  state.interserviceMessages.forEach(im => {
    const isTransmitted = im.statutRetourClient === 'Transmis';
    const card = document.createElement('div');
    card.className = 'client-return-card';
    card.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 6px;">
        <div>
          <strong style="font-size: 13px; color: var(--primary-dark);">${im.idDemande} &bull; Client : ${escapeHtml(im.clientNom)}</strong>
          <span style="font-size: 11px; color: var(--slate-500); margin-left: 8px;">(Session: ${im.idSession})</span>
        </div>
        <span class="badge" style="${isTransmitted ? 'background:#dcfce7; color:#166534;' : 'background:#fef3c7; color:#92400e;'}">
          ${isTransmitted ? 'Transmis au Client' : 'En attente de retour Client'}
        </span>
      </div>

      <div style="font-size: 12px; color: var(--slate-800); margin-bottom: 6px;">
        <strong style="color: var(--purple-700);"><i data-lucide="cpu" class="icon-xs"></i> Diagnostic DSI :</strong> ${escapeHtml(im.contenu)}
      </div>

      <div class="inter-msg-consigne" style="margin-bottom: 8px;">
        <strong style="color: var(--slate-900);"><i data-lucide="tag" class="icon-xs"></i> Consigne pour le retour client :</strong> ${escapeHtml(im.consigneMkt)}
      </div>

      <div style="display: flex; justify-content: space-between; align-items: center; font-size: 11px; color: var(--slate-500);">
        <span>Émis par : <strong>${escapeHtml(im.auteurNom)} (${im.emetteurService})</strong> à ${im.horodatage}</span>
        ${!isTransmitted ? `
          <button class="btn btn-primary btn-sm btn-transmit-client" data-id="${im.idInterMsg}" style="display: inline-flex; align-items: center; gap: 4px;">
            <i data-lucide="send" class="icon-xs"></i>
            <span>Transmettre la solution au Client (Retour Client)</span>
          </button>
        ` : `
          <span style="color: #166534; font-weight: 700; display: inline-flex; align-items: center; gap: 4px;">
            <i data-lucide="check-circle" class="icon-xs"></i>
            <span>Solution communiquée au client à ${im.dateTransmissionClient || '10:35'}</span>
          </span>
        `}
      </div>
    `;

    card.querySelector('.btn-transmit-client')?.addEventListener('click', () => {
      transmitDsiSolutionToClient(im);
    });

    container.appendChild(card);
  });
}

function transmitDsiSolutionToClient(interMsg) {
  const authorName = state.currentUser ? `${state.currentUser.prenom} ${state.currentUser.nom} (Espace Marketing)` : 'Chantal Njoya (Espace Marketing)';
  
  // Format customer-friendly message based on DSI directive
  const clientReturnText = `[Résolution Incident First Trust] Bonjour ${interMsg.clientNom}, suite à l'intervention technique de notre Service DSI & Monétique : ${interMsg.consigneMkt} Votre demande a été traitée avec succès. Notre équipe reste à votre entière disposition.`;

  const returnMsg = {
    idMessage: `m-${Date.now()}`,
    idSession: interMsg.idSession,
    contenu: clientReturnText,
    horodatage: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    emetteur: 'employe',
    nomEmetteur: authorName
  };

  if (!state.messagesBySession[interMsg.idSession]) {
    state.messagesBySession[interMsg.idSession] = [];
  }
  state.messagesBySession[interMsg.idSession].push(returnMsg);

  // Update interservice message status
  interMsg.statutRetourClient = 'Transmis';
  interMsg.dateTransmissionClient = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  // Update ticket status to 'Résolu'
  const ticket = state.demandes.find(d => d.idDemande === interMsg.idDemande);
  if (ticket) {
    ticket.statut = 'Résolu';
    ticket.traitePar = `${authorName} via support DSI`;
  }

  addAuditLog(
    'Retour Client Effectué (DSI ⇄ MKT)',
    `Directive DSI transmise au client ${interMsg.clientNom} pour le ticket ${interMsg.idDemande}`,
    'ticket_escalation'
  );

  renderMarketingDashboard();
  renderClientChat();
  renderHeader();
  showToast(`Solution DSI transmise avec succès au client ${interMsg.clientNom} !`, 'success');
}

function renderMktTicketsTable() {
  const tbody = document.getElementById('mkt-tickets-tbody');
  if (!tbody) return;
  tbody.innerHTML = '';

  state.demandes.forEach(d => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${d.idDemande}</strong></td>
      <td>${escapeHtml(d.clientNom)}<br><small style="color: var(--slate-500);">${d.clientTelephone}</small></td>
      <td>${escapeHtml(d.serviceSouhaite)}</td>
      <td>${escapeHtml(d.objet)}</td>
      <td><span class="badge badge-${getBadgeClass(d.statut)}">${d.statut}</span></td>
      <td>
        <div style="display: flex; gap: 4px; flex-wrap: wrap;">
          <button class="btn btn-secondary btn-sm btn-escalate-dsi" data-id="${d.idDemande}">Escalade DSI</button>
          <button class="btn btn-secondary btn-sm btn-orient-agency" data-id="${d.idDemande}">Agence</button>
          <button class="btn btn-success btn-sm btn-resolve" data-id="${d.idDemande}">Résoudre</button>
        </div>
      </td>
    `;

    tr.querySelector('.btn-escalate-dsi')?.addEventListener('click', () => {
      d.statut = 'Transféré DSI';
      d.traitePar = 'DSI Support';
      addAuditLog('Escalade vers Service DSI', `Demande ${d.idDemande} transférée à la DSI`, 'ticket_escalation');
      renderMktTicketsTable();
      renderDsiDashboard();
      renderHeader();
      showToast(`Ticket ${d.idDemande} transféré au Service DSI avec succès.`, 'success');
    });

    tr.querySelector('.btn-orient-agency')?.addEventListener('click', () => {
      d.statut = 'Orienté Agence';
      addAuditLog('Orientation Agence', `Demande ${d.idDemande} orientée vers ${d.nomAgence}`, 'agency_edit');
      renderMktTicketsTable();
      showToast(`Client orienté vers l'agence ${d.nomAgence}.`, 'info');
    });

    tr.querySelector('.btn-resolve')?.addEventListener('click', () => {
      d.statut = 'Résolu';
      renderMktTicketsTable();
      showToast(`Ticket ${d.idDemande} marqué comme résolu.`, 'success');
    });

    tbody.appendChild(tr);
  });
}

export function handleMktSendLiveMessage(text) {
  if (!text || !text.trim()) return;
  const authorName = state.currentUser ? `${state.currentUser.prenom} ${state.currentUser.nom}` : 'Chantal Njoya (MKT)';

  const agentMsg = {
    idMessage: `m-${Date.now()}`,
    idSession: state.activeSessionId,
    contenu: text.trim(),
    horodatage: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    emetteur: 'employe',
    nomEmetteur: authorName
  };

  if (!state.messagesBySession[state.activeSessionId]) {
    state.messagesBySession[state.activeSessionId] = [];
  }
  state.messagesBySession[state.activeSessionId].push(agentMsg);
  renderMarketingDashboard();
}

// ==========================================================================
// 3. ESPACE SERVICE DSI (PRISE EN MAIN & COLLABORATION INTER-SERVICES)
// ==========================================================================
function renderDsiDashboard() {
  renderDsiTakeoverAndCollaboration();

  const tbody = document.getElementById('dsi-incidents-tbody');
  if (!tbody) return;
  tbody.innerHTML = '';

  const dsiDemandes = state.demandes.filter(d => 
    d.statut === 'Transféré DSI' || d.serviceSouhaite === 'Incident DSI / Technique'
  );

  dsiDemandes.forEach(d => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${d.idDemande}</strong></td>
      <td>${escapeHtml(d.clientNom)}</td>
      <td><span class="badge" style="background:#fee2e2; color:#991b1b;">${d.priorite}</span></td>
      <td>${escapeHtml(d.objet)}</td>
      <td>${escapeHtml(d.description)}</td>
      <td><span class="badge badge-${getBadgeClass(d.statut)}">${d.statut}</span></td>
      <td>
        <div style="display: flex; gap: 4px;">
          <button class="btn btn-success btn-sm btn-dsi-resolve" data-id="${d.idDemande}">Clôturer DSI</button>
          <button class="btn btn-secondary btn-sm btn-dsi-orient" data-id="${d.idDemande}">Renvoyer Agence</button>
        </div>
      </td>
    `;

    tr.querySelector('.btn-dsi-resolve')?.addEventListener('click', () => {
      d.statut = 'Résolu';
      d.traitePar = state.currentUser ? `${state.currentUser.prenom} ${state.currentUser.nom} (DSI)` : 'Christian Talla (DSI)';
      addAuditLog('Résolution Incident DSI', `Ticket ${d.idDemande} résolu par la DSI`, 'ticket_escalation');
      renderDsiDashboard();
      renderHeader();
      showToast(`Incident technique ${d.idDemande} clôturé avec succès.`, 'success');
    });

    tr.querySelector('.btn-dsi-orient')?.addEventListener('click', () => {
      d.statut = 'Orienté Agence';
      renderDsiDashboard();
      renderHeader();
      showToast(`Client convoqué en agence avec pièce d'identité.`, 'info');
    });

    tbody.appendChild(tr);
  });
  refreshIcons();
}

function renderDsiTakeoverAndCollaboration() {
  // 1. Populate Ticket Select
  const ticketSelect = document.getElementById('dsi-select-ticket');
  if (ticketSelect) {
    ticketSelect.innerHTML = '';
    const relevantTickets = state.demandes.filter(d => 
      d.statut === 'Transféré DSI' || d.serviceSouhaite === 'Incident DSI / Technique' || d.idDemande === 'TK-FTSL-2024-002'
    );

    if (relevantTickets.length === 0) {
      ticketSelect.innerHTML = `<option value="">Aucun ticket en attente</option>`;
    } else {
      relevantTickets.forEach(t => {
        const opt = document.createElement('option');
        opt.value = t.idDemande;
        opt.textContent = `${t.idDemande} - ${t.clientNom} (${t.objet})`;
        ticketSelect.appendChild(opt);
      });
    }
  }

  // 2. Render Interservice Thread
  const threadContainer = document.getElementById('dsi-interservice-thread');
  if (threadContainer) {
    threadContainer.innerHTML = '';
    if (state.interserviceMessages.length === 0) {
      threadContainer.innerHTML = `<p style="font-size: 12px; color: var(--slate-500); font-style: italic;">Aucun échange inter-services enregistré.</p>`;
    } else {
      state.interserviceMessages.forEach(msg => {
        const isDsi = msg.emetteurService === 'DSI';
        const card = document.createElement('div');
        card.className = `inter-msg-card ${isDsi ? 'from-dsi' : 'from-mkt'}`;
        card.innerHTML = `
          <div class="inter-msg-header">
            <strong><i data-lucide="${isDsi ? 'wrench' : 'user-check'}" class="icon-xs"></i> ${escapeHtml(msg.auteurNom)} (${msg.emetteurService})</strong>
            <span style="color: var(--slate-500); font-size: 10px;">${msg.horodatage} &bull; Réf: ${msg.idDemande}</span>
          </div>
          <div style="font-size: 12px; color: var(--slate-800); margin-bottom: 4px;">
            <strong>Diagnostic / Action :</strong> ${escapeHtml(msg.contenu)}
          </div>
          <div class="inter-msg-consigne">
            <strong>Consigne MKT / Retour Client :</strong> ${escapeHtml(msg.consigneMkt)}
          </div>
          <div style="margin-top: 6px; display: flex; justify-content: space-between; align-items: center; font-size: 10px;">
            <span class="badge" style="background: rgba(0,0,0,0.05);">${msg.statutDsi}</span>
            <span style="font-weight: 700; color: ${msg.statutRetourClient === 'Transmis' ? '#166534' : '#b45309'};">
              Statut Client : ${msg.statutRetourClient}
            </span>
          </div>
        `;
        threadContainer.appendChild(card);
      });
    }
  }
}

// ==========================================================================
// 4. ADMIN FAQ & NLP (SUPER ADMIN DSI EXCLUSIF)
// ==========================================================================
function renderFaqAdmin() {
  const container = document.getElementById('faq-admin-list');
  if (!container) return;
  container.innerHTML = '';

  state.faqList.forEach(faq => {
    const card = document.createElement('div');
    card.className = 'card';
    card.style.marginBottom = '12px';
    card.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px;">
        <div>
          <span class="badge" style="background: var(--purple-50); color: var(--purple-700); margin-bottom: 4px;">${faq.categorie}</span>
          <h4 style="font-size: 14px; font-weight: 700; color: var(--slate-900);">${escapeHtml(faq.question)}</h4>
        </div>
        <button class="btn btn-danger btn-sm btn-delete-faq" data-id="${faq.idFaq}" style="display: inline-flex; align-items: center; gap: 4px;">
          <i data-lucide="trash-2" class="icon-xs"></i>
          <span>Supprimer</span>
        </button>
      </div>
      <p style="font-size: 13px; color: var(--slate-700); margin-bottom: 8px;">${escapeHtml(faq.reponse)}</p>
      <div style="font-size: 11px; color: var(--slate-500);">
        <strong>Mots-clés NLP :</strong> ${faq.motsCles.join(', ')} &bull; 
        <strong>Fréquence :</strong> ${faq.frequenceUtilisation}
      </div>
    `;

    card.querySelector('.btn-delete-faq')?.addEventListener('click', () => {
      state.faqList = state.faqList.filter(f => f.idFaq !== faq.idFaq);
      addAuditLog('Suppression FAQ', `Suppression de la règle #${faq.idFaq}`, 'faq_update');
      renderFaqAdmin();
      showToast('Entrée FAQ supprimée.', 'info');
    });

    container.appendChild(card);
  });
  refreshIcons();
}

export function handleAddFaq(question, reponse, categorie, motsClesStr) {
  if (!question || !reponse) return;

  const motsCles = motsClesStr.split(',').map(m => m.trim().toLowerCase()).filter(Boolean);
  const newFaq = {
    idFaq: Date.now(),
    question,
    reponse,
    categorie: categorie || 'Général',
    motsCles,
    frequenceUtilisation: 1,
    derniereMiseAJour: new Date().toISOString().split('T')[0]
  };

  state.faqList.unshift(newFaq);
  addAuditLog('Ajout Règle FAQ/NLP', `Nouvelle question ajoutée : "${question}"`, 'faq_update');
  renderFaqAdmin();
  showToast('Nouvelle question et intentions NLP ajoutées avec succès !', 'success');
}

// ==========================================================================
// 5. GESTION DES UTILISATEURS & RÔLES (RBAC)
// ==========================================================================
function renderUsersTable() {
  const tbody = document.getElementById('users-tbody');
  if (!tbody) return;
  tbody.innerHTML = '';

  state.utilisateurs.forEach(u => {
    const isCurrentUser = state.currentUser?.idUtilisateur === u.idUtilisateur;
    const canEditRole = state.currentUser?.role === 'super_admin_dsi';

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${u.matricule}</strong></td>
      <td>${escapeHtml(u.prenom)} ${escapeHtml(u.nom)}</td>
      <td>${escapeHtml(u.email)}</td>
      <td>${escapeHtml(u.departement)}</td>
      <td>
        <select class="form-select user-role-select" data-id="${u.idUtilisateur}" ${!canEditRole ? 'disabled' : ''} style="font-size: 11px; padding: 4px 6px;">
          <option value="client" ${u.role === 'client' ? 'selected' : ''}>Client FTSL</option>
          <option value="agent_mkt" ${u.role === 'agent_mkt' ? 'selected' : ''}>Employé MKT</option>
          <option value="directeur_mkt" ${u.role === 'directeur_mkt' ? 'selected' : ''}>Directeur MKT (Admin)</option>
          <option value="super_admin_dsi" ${u.role === 'super_admin_dsi' ? 'selected' : ''}>Super Admin DSI</option>
        </select>
      </td>
      <td>${escapeHtml(u.agenceRattachement)}</td>
      <td><span class="badge badge-resolu">${u.statut}</span></td>
    `;

    tr.querySelector('.user-role-select')?.addEventListener('change', (e) => {
      const newRole = e.target.value;
      u.role = newRole;
      addAuditLog('Modification de Rôle RBAC', `Attribution du rôle ${newRole} à ${u.prenom} ${u.nom}`, 'role_change');
      showToast(`Rôle de ${u.prenom} ${u.nom} modifié vers ${getRoleLabel(newRole)}.`, 'success');
      renderHeader();
    });

    tbody.appendChild(tr);
  });

  renderAuditLogs();
  refreshIcons();
}

function renderAuditLogs() {
  const tbody = document.getElementById('audit-logs-tbody');
  if (!tbody) return;
  tbody.innerHTML = '';

  state.auditLogs.slice(0, 10).forEach(log => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td style="font-size: 11px; color: var(--slate-500);">${log.horodatage}</td>
      <td><strong>${escapeHtml(log.auteurNom)}</strong> <small>(${log.auteurMatricule})</small></td>
      <td><span class="badge">${log.action}</span></td>
      <td style="font-size: 11px;">${escapeHtml(log.details)}</td>
    `;
    tbody.appendChild(tr);
  });
}

// ==========================================================================
// 6. RÉSEAU AGENCES & GAB
// ==========================================================================
function renderAgenciesView() {
  const container = document.getElementById('agencies-grid');
  if (!container) return;
  container.innerHTML = '';

  const filtered = state.selectedAgencyCity === 'all'
    ? state.agences
    : state.agences.filter(a => a.ville.toLowerCase() === state.selectedAgencyCity.toLowerCase());

  filtered.forEach(ag => {
    const isDsi = state.currentUser?.role === 'super_admin_dsi';
    const card = document.createElement('div');
    card.className = 'card';
    card.style.display = 'flex';
    card.style.flexDirection = 'column';
    card.style.justifyContent = 'space-between';

    card.innerHTML = `
      <div>
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px;">
          <h4 style="font-size: 15px; font-weight: 800; color: var(--primary-dark);">${escapeHtml(ag.nom)}</h4>
          <span class="badge badge-${ag.statutGab === 'Opérationnel' ? 'operationnel' : 'maintenance'}">GAB: ${ag.statutGab}</span>
        </div>
        <p style="font-size: 12px; color: var(--slate-700); margin-bottom: 6px; display: flex; align-items: center; gap: 6px;">
          <i data-lucide="map-pin" class="icon-xs" style="color: var(--primary);"></i>
          <span>${escapeHtml(ag.adresse)} &bull; <strong>${ag.ville}</strong></span>
        </p>
        <p style="font-size: 12px; color: var(--slate-600); margin-bottom: 6px; display: flex; align-items: center; gap: 6px;">
          <i data-lucide="phone" class="icon-xs" style="color: var(--slate-500);"></i>
          <span>${ag.telephone}</span>
          <span style="color: var(--slate-300);">|</span>
          <i data-lucide="mail" class="icon-xs" style="color: var(--slate-500);"></i>
          <span>${ag.email}</span>
        </p>
        <p style="font-size: 11px; color: var(--slate-500); margin-bottom: 10px; display: flex; align-items: center; gap: 6px;">
          <i data-lucide="clock" class="icon-xs" style="color: var(--slate-500);"></i>
          <span>${ag.horaires}</span>
        </p>
        <div style="font-size: 11px; color: var(--slate-700);">
          <strong>Services :</strong> ${ag.servicesDisponibles.join(', ')}
        </div>
      </div>
      ${isDsi ? `
        <div style="margin-top: 14px; padding-top: 10px; border-top: 1px solid var(--slate-100); display: flex; justify-content: space-between; align-items: center;">
          <span style="font-size: 10px; color: var(--purple-700); font-weight: 700; display: inline-flex; align-items: center; gap: 4px;">
            <i data-lucide="shield-check" class="icon-xs"></i>
            <span>Action DSI :</span>
          </span>
          <button class="btn btn-secondary btn-sm btn-toggle-gab" data-id="${ag.idAgence}">
            ${ag.statutGab === 'Opérationnel' ? 'Mettre en Maintenance' : 'Passer Opérationnel'}
          </button>
        </div>
      ` : ''}
    `;

    card.querySelector('.btn-toggle-gab')?.addEventListener('click', () => {
      ag.statutGab = ag.statutGab === 'Opérationnel' ? 'Maintenance' : 'Opérationnel';
      addAuditLog('Statut GAB modifié', `GAB ${ag.nom} passé à l'état ${ag.statutGab}`, 'agency_edit');
      renderAgenciesView();
      showToast(`Statut du distributeur ${ag.nom} mis à jour : ${ag.statutGab}`, 'success');
    });

    container.appendChild(card);
  });
  refreshIcons();
}

// ==========================================================================
// 7. STATISTIQUES & EXPORT CSV / JSON
// ==========================================================================
function renderAnalyticsView() {
  document.getElementById('stat-total-demandes').textContent = state.demandes.length;
  document.getElementById('stat-resolues').textContent = state.demandes.filter(d => d.statut === 'Résolu').length;
  document.getElementById('stat-transfere-dsi').textContent = state.demandes.filter(d => d.statut === 'Transféré DSI').length;
  document.getElementById('stat-total-agences').textContent = state.agences.length;
  refreshIcons();
}

export function exportDataAsCsv() {
  const headers = ['ID', 'Client', 'Telephone', 'Service', 'Objet', 'Statut', 'Date'];
  const rows = state.demandes.map(d => [
    d.idDemande,
    `"${d.clientNom}"`,
    `"${d.clientTelephone}"`,
    `"${d.serviceSouhaite}"`,
    `"${d.objet.replace(/"/g, '""')}"`,
    d.statut,
    `"${d.dateDepot}"`
  ]);

  const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `FTSL_Rapport_Demandes_${new Date().toISOString().split('T')[0]}.csv`;
  a.click();
  showToast('Rapport CSV téléchargé avec succès.', 'success');
}

export function exportDataAsJson() {
  const data = {
    exportDate: new Date().toISOString(),
    institution: 'First Trust Savings & Loan S.A.',
    demandes: state.demandes,
    agences: state.agences,
    faq: state.faqList
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `FTSL_Backup_Data_${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  showToast('Export JSON généré avec succès.', 'success');
}

// ==========================================================================
// 8. ASSISTANT CO-PILOT BOT TIROIR
// ==========================================================================
export function toggleCopilot(open) {
  state.isCopilotOpen = open !== undefined ? open : !state.isCopilotOpen;
  const drawer = document.getElementById('copilot-drawer');
  if (drawer) {
    drawer.classList.toggle('open', state.isCopilotOpen);
  }
}

export function sendCopilotQuery(query) {
  if (!query) return;
  const container = document.getElementById('copilot-messages-container');
  if (!container) return;

  const userMsg = document.createElement('div');
  userMsg.className = 'msg-row client';
  userMsg.innerHTML = `<div class="msg-bubble" style="background:#064e3b; color:#fff;">${escapeHtml(query)}</div>`;
  container.appendChild(userMsg);

  setTimeout(() => {
    let answer = "D'après la politique bancaire First Trust et la réglementation COBAC : ";
    const lower = query.toLowerCase();

    if (lower.includes('taux') || lower.includes('crédit')) {
      answer += "le taux effectif global (TEG) pour les prêts à la consommation est compris entre 9% et 13.5% HT, amortissable sur 36 mois maximum.";
    } else if (lower.includes('carte') || lower.includes('bloquée') || lower.includes('avalée')) {
      answer += "l'agence conserve la carte sous scellé pendant 48 heures. Le client doit présenter sa pièce d'identité et le récépissé de réclamation.";
    } else if (lower.includes('ouverture') || lower.includes('épargne')) {
      answer += "le versement initial minimum est de 25 000 FCFA. Pièces exigées : CNI valide, 2 demi-photos, plan de localisation certifié.";
    } else {
      answer += "votre demande a été enregistrée. Vous pouvez insérer ce modèle de réponse type directement dans le chat client.";
    }

    const botMsg = document.createElement('div');
    botMsg.className = 'msg-row bot';
    botMsg.innerHTML = `
      <div class="msg-bubble" style="background:#ecfdf5; border-color:#a7f3d0; color:#064e3b;">
        ${answer}
        <div style="margin-top: 6px;">
          <button class="btn btn-success btn-sm btn-insert-chat" style="display: inline-flex; align-items: center; gap: 4px;">
            <i data-lucide="arrow-right" class="icon-xs"></i>
            <span>Insérer dans le chat</span>
          </button>
        </div>
      </div>
    `;

    botMsg.querySelector('.btn-insert-chat')?.addEventListener('click', () => {
      handleMktSendLiveMessage(answer);
      toggleCopilot(false);
      showToast('Texte du Co-pilot inséré dans la conversation client.', 'success');
    });

    container.appendChild(botMsg);
    container.scrollTop = container.scrollHeight;
    refreshIcons();
  }, 300);
}

// ==========================================================================
// 9. MODALS & AUTHENTICATION
// ==========================================================================
export function openLoginModal() {
  const modal = document.getElementById('login-modal');
  if (modal) modal.classList.add('open');
  refreshIcons();
}

export function closeLoginModal() {
  const modal = document.getElementById('login-modal');
  if (modal) modal.classList.remove('open');
}

export function selectLoginUser(matricule) {
  const user = state.utilisateurs.find(u => u.matricule === matricule);
  if (user) {
    state.currentUser = user;
    closeLoginModal();
    renderHeader();
    showToast(`Connecté en tant que ${user.prenom} ${user.nom} (${getRoleLabel(user.role)}).`, 'success');

    if (user.role === 'super_admin_dsi') {
      switchView('dsi');
    } else if (user.role === 'directeur_mkt' || user.role === 'agent_mkt') {
      switchView('marketing');
    } else {
      switchView('client');
    }
  }
}

// Helper badge class
function getBadgeClass(statut) {
  switch (statut) {
    case 'Nouveau': return 'nouveau';
    case 'En cours': return 'en-cours';
    case 'Transféré DSI': return 'transfere-dsi';
    case 'Orienté Agence': return 'oriente-agence';
    case 'Résolu': return 'resolu';
    default: return 'nouveau';
  }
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

// ==========================================================================
// INITIALIZATION ON DOM READY
// ==========================================================================
function bootstrapClientApp() {
  // Navigation tabs event listeners
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      switchView(btn.dataset.view);
    });
  });

  // Client Chat form submit
  const chatForm = document.getElementById('client-chat-form');
  const chatInput = document.getElementById('client-chat-input');
  if (chatForm && chatInput) {
    chatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = chatInput.value;
      chatInput.value = '';
      handleClientSendMessage(val);
    });
  }

  // Request human agent button
  document.getElementById('btn-request-human')?.addEventListener('click', requestHumanAgent);

  // MKT send live message form
  const mktForm = document.getElementById('mkt-live-chat-form');
  const mktInput = document.getElementById('mkt-live-chat-input');
  if (mktForm && mktInput) {
    mktForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = mktInput.value;
      mktInput.value = '';
      handleMktSendLiveMessage(val);
    });
  }

  // FAQ Add Form
  const faqForm = document.getElementById('form-add-faq');
  if (faqForm) {
    faqForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = document.getElementById('faq-input-question')?.value;
      const r = document.getElementById('faq-input-reponse')?.value;
      const c = document.getElementById('faq-input-cat')?.value;
      const k = document.getElementById('faq-input-keywords')?.value;
      handleAddFaq(q, r, c, k);
      faqForm.reset();
    });
  }

  // Agency City Filter
  document.querySelectorAll('.btn-city-filter').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.btn-city-filter').forEach(b => b.classList.remove('btn-primary'));
      btn.classList.add('btn-primary');
      state.selectedAgencyCity = btn.dataset.city;
      renderAgenciesView();
    });
  });

  // Export Buttons
  document.getElementById('btn-export-csv')?.addEventListener('click', exportDataAsCsv);
  document.getElementById('btn-export-json')?.addEventListener('click', exportDataAsJson);

  // Copilot Drawer
  document.getElementById('btn-open-copilot')?.addEventListener('click', () => toggleCopilot(true));
  document.getElementById('btn-close-copilot')?.addEventListener('click', () => toggleCopilot(false));
  document.querySelectorAll('.btn-copilot-quick').forEach(btn => {
    btn.addEventListener('click', () => {
      sendCopilotQuery(btn.dataset.query);
    });
  });

  // Login Modal
  document.getElementById('btn-close-login-modal')?.addEventListener('click', closeLoginModal);
  document.querySelectorAll('.btn-select-user').forEach(btn => {
    btn.addEventListener('click', () => {
      selectLoginUser(btn.dataset.matricule);
    });
  });

  // Create Ticket Form from Client Side
  const ticketForm = document.getElementById('form-client-ticket');
  if (ticketForm) {
    ticketForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const nom = document.getElementById('tkt-client-nom')?.value || 'Client FTSL';
      const tel = document.getElementById('tkt-client-tel')?.value || '+237 600 00 00 00';
      const srv = document.getElementById('tkt-service')?.value || 'Autre';
      const obj = document.getElementById('tkt-objet')?.value || 'Sans titre';
      const dsc = document.getElementById('tkt-desc')?.value || '';

      const newId = `TK-FTSL-2024-${String(state.demandes.length + 1).padStart(3, '0')}`;
      const newDemande = {
        idDemande: newId,
        matriculeClt: `CLT-2024-${String(state.demandes.length + 1).padStart(3, '0')}`,
        clientNom: nom,
        clientTelephone: tel,
        serviceSouhaite: srv,
        objet: obj,
        description: dsc,
        statut: 'Nouveau',
        priorite: 'Normale',
        dateDepot: new Date().toISOString().replace('T', ' ').substring(0, 16),
        idAgence: 1,
        nomAgence: 'Agence Centrale Akwa',
        notesInternes: [],
        historiqueStatuts: [{ date: 'À l’instant', statut: 'Nouveau', auteur: 'Client (Web)' }]
      };

      state.demandes.unshift(newDemande);
      addAuditLog('Création Ticket Web', `Ticket ${newId} créé pour ${nom} (${srv})`, 'ticket_escalation');
      showToast(`Votre demande #${newId} a été transmise à notre service clientèle.`, 'success');
      ticketForm.reset();
    });
  }

  // DSI Takeover & Coordination Form
  const dsiForm = document.getElementById('form-dsi-takeover');
  if (dsiForm) {
    dsiForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const idDemande = document.getElementById('dsi-select-ticket')?.value || 'TK-FTSL-2024-002';
      const diag = document.getElementById('dsi-input-diag')?.value;
      const consigne = document.getElementById('dsi-input-consigne')?.value;

      const ticket = state.demandes.find(d => d.idDemande === idDemande);
      const targetSession = (ticket && ticket.clientNom.includes('Marie-Louise')) ? 'SES-902' : state.activeSessionId;

      const newInterMsg = {
        idInterMsg: `int-${Date.now()}`,
        idDemande,
        idSession: targetSession,
        clientNom: ticket ? ticket.clientNom : 'Client FTSL',
        emetteurService: 'DSI',
        auteurMatricule: state.currentUser ? state.currentUser.matricule : 'DSI-001',
        auteurNom: state.currentUser ? `${state.currentUser.prenom} ${state.currentUser.nom}` : 'Christian Talla (DSI)',
        horodatage: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        contenu: diag,
        consigneMkt: consigne,
        statutDsi: 'Solution Validée DSI',
        statutRetourClient: 'Non transmis'
      };

      state.interserviceMessages.unshift(newInterMsg);

      if (ticket) {
        ticket.statut = 'En cours';
        ticket.traitePar = `${newInterMsg.auteurNom} (Support DSI)`;
      }

      addAuditLog('Prise en Main & Diagnostic DSI', `Diagnostic saisi pour ${idDemande} et transmis au Service Marketing`, 'ticket_escalation');
      showToast(`Diagnostic technique et consigne transmis au Service Marketing pour ${idDemande}.`, 'success');
      
      dsiForm.reset();
      renderDsiDashboard();
      renderMarketingDashboard();
      renderHeader();
    });
  }

  // Initial render
  switchView('client');
  renderHeaderAuthUI('header-user-info');
  renderDynamicNavMenu('index.html');
  renderDynamicFooterNav('index.html');
  refreshIcons();

  window.addEventListener('storage', (e) => {
    if (e.key === 'ftsl_current_user') {
      renderHeaderAuthUI('header-user-info');
      renderDynamicNavMenu('index.html');
      renderDynamicFooterNav('index.html');
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrapClientApp);
} else {
  bootstrapClientApp();
}
