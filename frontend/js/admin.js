// ==========================================================================
// FIRST TRUST SAVINGS & LOAN S.A.
// ESPACE MARKETING & ADMINISTRATION (admin.js)
// Utilisé exclusivement par admin.html
// ==========================================================================
import { 
  store, 
  showToast, 
  addAuditLog, 
  escapeHtml, 
  getBadgeClass,
  getRoleLabel, 
  APP_CONFIG 
} from './config.js';

import { requireAuth, renderHeaderAuthUI, renderDynamicNavMenu, renderDynamicFooterNav } from './auth.js';
import { refreshIcons } from './icons.js';

const adminState = {
  currentUser: null,
  activeSessionId: store.getActiveSessionId() || 'SES-901',
  ticketFilter: 'all',
  isCopilotOpen: false
};

// ==========================================================================
// INITIALISATION DE LA PAGE ADMIN
// ==========================================================================
export function initAdminApp() {
  // Contrôle d'accès : Conseillers Marketing uniquement
  adminState.currentUser = requireAuth(['agent_mkt', 'employe_mkt'], 'admin.html');
  if (!adminState.currentUser) return;

  renderAdminHeader();
  renderSessionsQueue();
  renderLiveChatStream();
  renderDsiLiaisonAndClientReturns();
  renderTicketsTable();
  renderUsersTable();
  renderAnalyticsSummary();
  setupAdminEventListeners();

  // Synchronisation inter-onglets
  window.addEventListener('storage', (e) => {
    if (['ftsl_messages', 'ftsl_sessions', 'ftsl_demandes', 'ftsl_interservice', 'ftsl_current_user'].includes(e.key)) {
      renderAdminHeader();
      renderSessionsQueue();
      renderLiveChatStream(false);
      renderDsiLiaisonAndClientReturns();
      renderTicketsTable();
    }
  });

  setInterval(() => {
    renderSessionsQueue();
    renderLiveChatStream(false);
    renderDsiLiaisonAndClientReturns();
  }, 3000);

  refreshIcons();
}

// ==========================================================================
// EN-TÊTE ADMIN & SÉLECTEUR DE COMPTE RBAC
// ==========================================================================
export function renderAdminHeader() {
  renderHeaderAuthUI('header-user-info');
  renderDynamicNavMenu('admin.html');
  renderDynamicFooterNav('admin.html');
}

// ==========================================================================
// 1. FILE D'ATTENTE DES SESSIONS DE CHAT EN DIRECT
// ==========================================================================
export function renderSessionsQueue() {
  const container = document.getElementById('mkt-sessions-list');
  const badgeEl = document.getElementById('mkt-waiting-count');
  if (!container) return;

  const sessions = store.getSessions();
  const waitingCount = sessions.filter(s => s.statut === 'en_attente_agent').length;
  if (badgeEl) badgeEl.textContent = `${waitingCount} en attente`;

  const messagesMap = store.getMessages();

  container.innerHTML = '';
  sessions.forEach(sess => {
    const isAct = sess.idSession === adminState.activeSessionId;
    const isWaiting = sess.statut === 'en_attente_agent';
    const isHandled = sess.statut === 'prise_en_charge';

    const sessMsgs = messagesMap[sess.idSession] || [];
    const lastMsg = sessMsgs.length > 0 ? sessMsgs[sessMsgs.length - 1] : null;
    const lastExcerpt = lastMsg ? (lastMsg.contenu.length > 45 ? lastMsg.contenu.substring(0, 45) + '...' : lastMsg.contenu) : 'Discussion initiée';

    const card = document.createElement('div');
    card.className = `session-card ${isAct ? 'active' : ''} ${isWaiting ? 'pulse-waiting' : ''}`;
    card.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
        <div style="display: flex; align-items: center; gap: 8px;">
          <div style="width:24px; height:24px; border-radius:50%; background:#e0e7ff; color:#0022cc; display:flex; align-items:center; justify-content:center; font-size:11px; font-weight:800;">
            ${escapeHtml(sess.clientNom.charAt(0).toUpperCase())}
          </div>
          <strong style="font-size:13px; color:var(--slate-800);">${escapeHtml(sess.clientNom)}</strong>
        </div>
        <span style="font-size:10.5px; color:var(--slate-400);">${sess.horodatageDebut}</span>
      </div>
      <div style="font-size:11px; color:var(--slate-500); margin-bottom:6px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; padding-left:32px;">
        ${escapeHtml(lastExcerpt)}
      </div>
      <div style="display:flex; justify-content:space-between; align-items:center; padding-left:32px;">
        <span style="font-size:10.5px; color:var(--slate-500); font-family:monospace;">
          <strong>${escapeHtml(sess.clientTelephone || '+237 6XX XX XX XX')}</strong> &bull; ${sess.idSession}
        </span>
        <span class="badge" style="${isWaiting ? 'background:#fee2e2; color:#991b1b;' : (isHandled ? 'background:#dcfce7; color:#166534;' : 'background:#e0f2fe; color:#0369a1;')}">
          ${isWaiting ? 'Demande Conseiller' : (isHandled ? 'Pris en charge' : 'Bot')}
        </span>
      </div>
    `;

    card.addEventListener('click', () => {
      adminState.activeSessionId = sess.idSession;
      store.setActiveSessionId(sess.idSession);
      renderSessionsQueue();
      renderLiveChatStream(true);
    });

    container.appendChild(card);
  });

  refreshIcons();
}

// ==========================================================================
// 2. CHAT STREAM EN DIRECT & RÉPONSE CONSEILLER
// ==========================================================================
export function renderLiveChatStream(shouldScroll = true) {
  const container = document.getElementById('mkt-chat-stream');
  const titleEl = document.getElementById('mkt-active-session-title');
  const subtitleEl = document.getElementById('mkt-active-session-subtitle');
  if (!container) return;

  const messagesMap = store.getMessages();
  const sessionMessages = messagesMap[adminState.activeSessionId] || [];
  const sessions = store.getSessions();
  const activeSess = sessions.find(s => s.idSession === adminState.activeSessionId);

  if (titleEl) {
    titleEl.textContent = activeSess ? `Discussion avec ${activeSess.clientNom} (${activeSess.idSession})` : 'Conversation active';
  }
  if (subtitleEl && activeSess) {
    subtitleEl.innerHTML = `
      <span>Client : <strong>${escapeHtml(activeSess.clientNom)}</strong></span> &bull; 
      <span>Tél : <strong style="color: var(--primary);">${escapeHtml(activeSess.clientTelephone || '+237 699 12 34 56')}</strong></span> &bull; 
      <span>Statut : ${escapeHtml(activeSess.statut.replace('_', ' '))}</span>
    `;
  }

  container.innerHTML = '';
  sessionMessages.forEach(msg => {
    const isClient = msg.emetteur === 'client';
    const isAgent = msg.emetteur === 'employe';
    const isBot = msg.emetteur === 'bot';

    const msgEl = document.createElement('div');
    msgEl.className = `chat-msg ${isClient ? 'msg-client' : (isAgent ? 'msg-agent' : 'msg-bot')}`;
    
    let senderBadge = '';
    if (isAgent) {
      senderBadge = `
        <div class="msg-sender-tag tag-agent">
          <i data-lucide="user-check" class="icon-xs" style="color:#166534;"></i>
          <span>${escapeHtml(msg.nomEmetteur || 'Vous (Conseiller Marketing)')}</span>
        </div>
      `;
    } else if (isBot) {
      senderBadge = `
        <div class="msg-sender-tag tag-bot">
          <i data-lucide="sparkles" class="icon-xs" style="color:#1d4ed8;"></i>
          <span>Assistant First Trust (Automatisé)</span>
        </div>
      `;
    }

    let metaContent = '';
    if (isClient) {
      metaContent = `
        <div class="msg-meta">
          <span>Client (${escapeHtml(msg.nomEmetteur || 'Fadimatou')}) &bull; ${msg.horodatage}</span>
        </div>
      `;
    } else {
      metaContent = `
        <div class="msg-meta">
          <i data-lucide="clock" class="icon-xs"></i>
          <span>${msg.horodatage}</span>
        </div>
      `;
    }

    msgEl.innerHTML = `
      ${senderBadge}
      <div class="msg-content">${escapeHtml(msg.contenu).replace(/\n/g, '<br>')}</div>
      ${metaContent}
    `;
    container.appendChild(msgEl);
  });

  if (shouldScroll) {
    container.scrollTop = container.scrollHeight;
  }

  refreshIcons();
}

export function handleAdminReply(text) {
  const clean = text ? text.trim() : '';
  if (!clean) return;

  const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const messagesMap = store.getMessages();
  if (!messagesMap[adminState.activeSessionId]) {
    messagesMap[adminState.activeSessionId] = [];
  }

  const agentName = `${adminState.currentUser.prenom} ${adminState.currentUser.nom} (Espace Marketing)`;
  const newMsg = {
    idMessage: `m-${Date.now()}`,
    idSession: adminState.activeSessionId,
    contenu: clean,
    horodatage: now,
    emetteur: 'employe',
    nomEmetteur: agentName
  };

  messagesMap[adminState.activeSessionId].push(newMsg);
  store.saveMessages(messagesMap);

  // Mettre à jour le statut de la session
  const sessions = store.getSessions();
  const session = sessions.find(s => s.idSession === adminState.activeSessionId);
  if (session) {
    session.statut = 'prise_en_charge';
    session.agentEnCharge = agentName;
    store.saveSessions(sessions);
  }

  addAuditLog('Prise en Charge & Réponse Conseiller', `Message envoyé à la session ${adminState.activeSessionId}`, 'session_transfer');
  renderSessionsQueue();
  renderLiveChatStream(true);
  showToast('Réponse transmise au client en direct.', 'success');
}

// ==========================================================================
// 3. CANAL DE LIAISON TECHNIQUE DSI ⇄ MKT & RETOURS CLIENTS
// ==========================================================================
export function renderDsiLiaisonAndClientReturns() {
  const container = document.getElementById('mkt-interservice-list');
  if (!container) return;

  const interserviceList = store.getInterservice();
  container.innerHTML = '';

  if (interserviceList.length === 0) {
    container.innerHTML = `<p style="font-size:12px; color:var(--slate-500); font-style:italic;">Aucune directive technique DSI en attente.</p>`;
    return;
  }

  interserviceList.forEach(im => {
    const isTransmitted = im.statutRetourClient === 'Transmis';
    const card = document.createElement('div');
    card.className = 'client-return-card';
    card.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:6px;">
        <div>
          <strong style="font-size:13px; color:var(--primary-dark);">${im.idDemande} &bull; Client : ${escapeHtml(im.clientNom)}</strong>
          <span style="font-size:11px; color:var(--slate-500); margin-left:8px;">(Session: ${im.idSession})</span>
        </div>
        <span class="badge" style="${isTransmitted ? 'background:#dcfce7; color:#166534;' : 'background:#fef3c7; color:#92400e;'}">
          ${isTransmitted ? 'Transmis au Client' : 'En attente de retour Client'}
        </span>
      </div>

      <div style="font-size:12px; color:var(--slate-800); margin-bottom:6px;">
        <strong style="color:var(--purple-700);"><i data-lucide="cpu" class="icon-xs"></i> Diagnostic DSI :</strong> ${escapeHtml(im.contenu)}
      </div>

      <div class="inter-msg-consigne" style="margin-bottom:8px;">
        <strong style="color:var(--slate-900);"><i data-lucide="tag" class="icon-xs"></i> Consigne pour le retour client :</strong> ${escapeHtml(im.consigneMkt)}
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; font-size:11px; color:var(--slate-500);">
        <span>Émis par : <strong>${escapeHtml(im.auteurNom)} (${im.emetteurService})</strong> à ${im.horodatage}</span>
        ${!isTransmitted ? `
          <button class="btn btn-primary btn-sm btn-transmit-client" data-id="${im.idInterMsg}" style="display:inline-flex; align-items:center; gap:4px;">
            <i data-lucide="send" class="icon-xs"></i>
            <span>Transmettre la solution au Client (Retour Client)</span>
          </button>
        ` : `
          <span style="color:#166534; font-weight:700; display:inline-flex; align-items:center; gap:4px;">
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

  refreshIcons();
}

export function transmitDsiSolutionToClient(interMsg) {
  const authorName = `${adminState.currentUser.prenom} ${adminState.currentUser.nom} (Espace Marketing)`;
  
  // Formatage du message de retour courtois certifié First Trust
  const clientReturnText = `[Résolution Incident First Trust] Bonjour ${interMsg.clientNom}, suite à l'intervention technique de notre Service DSI & Monétique : ${interMsg.consigneMkt} Votre réclamation (${interMsg.idDemande}) a été traitée avec succès. Notre équipe reste à votre entière disposition.`;

  const messagesMap = store.getMessages();
  if (!messagesMap[interMsg.idSession]) {
    messagesMap[interMsg.idSession] = [];
  }

  const returnMsg = {
    idMessage: `m-${Date.now()}`,
    idSession: interMsg.idSession,
    contenu: clientReturnText,
    horodatage: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    emetteur: 'employe',
    nomEmetteur: authorName
  };
  messagesMap[interMsg.idSession].push(returnMsg);
  store.saveMessages(messagesMap);

  // Mettre à jour le message inter-service
  const interserviceList = store.getInterservice();
  const currentInter = interserviceList.find(i => i.idInterMsg === interMsg.idInterMsg);
  if (currentInter) {
    currentInter.statutRetourClient = 'Transmis';
    currentInter.dateTransmissionClient = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    store.saveInterservice(interserviceList);
  }

  // Clôturer le ticket de demande
  const demandes = store.getDemandes();
  const ticket = demandes.find(d => d.idDemande === interMsg.idDemande);
  if (ticket) {
    ticket.statut = 'Résolu';
    ticket.traitePar = `${authorName} via support DSI`;
    store.saveDemandes(demandes);
  }

  addAuditLog(
    'Retour Client Effectué (DSI ⇄ MKT)',
    `Directive DSI transmise au client ${interMsg.clientNom} pour le ticket ${interMsg.idDemande}`,
    'ticket_escalation'
  );

  renderDsiLiaisonAndClientReturns();
  renderTicketsTable();
  renderLiveChatStream(true);
  showToast(`Solution DSI transmise avec succès au client ${interMsg.clientNom} !`, 'success');
}

// ==========================================================================
// 4. GESTION DES TICKETS & RÉCLAMATIONS CLIENTS
// ==========================================================================
export function renderTicketsTable() {
  const tbody = document.getElementById('mkt-tickets-tbody');
  if (!tbody) return;

  const demandes = store.getDemandes();
  tbody.innerHTML = '';

  const filtered = adminState.ticketFilter === 'all' 
    ? demandes 
    : demandes.filter(d => d.statut === adminState.ticketFilter);

  filtered.forEach(d => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${d.idDemande}</strong></td>
      <td>${escapeHtml(d.clientNom)}</td>
      <td>${escapeHtml(d.serviceSouhaite)}</td>
      <td>${escapeHtml(d.objet)}</td>
      <td><span class="badge badge-${getBadgeClass(d.statut)}">${d.statut}</span></td>
      <td>${d.dateDepot}</td>
      <td>
        <div style="display:flex; gap:4px;">
          <button class="btn btn-primary btn-sm btn-escalate-dsi" data-id="${d.idDemande}">Escalader DSI</button>
          <button class="btn btn-secondary btn-sm btn-resolve" data-id="${d.idDemande}">Résoudre</button>
        </div>
      </td>
    `;

    tr.querySelector('.btn-escalate-dsi')?.addEventListener('click', () => {
      d.statut = 'Transféré DSI';
      d.traitePar = 'DSI Support';
      store.saveDemandes(demandes);
      addAuditLog('Escalade vers Service DSI', `Demande ${d.idDemande} transférée à la DSI`, 'ticket_escalation');
      renderTicketsTable();
      showToast(`Ticket ${d.idDemande} transféré au Service DSI avec succès.`, 'success');
    });

    tr.querySelector('.btn-resolve')?.addEventListener('click', () => {
      d.statut = 'Résolu';
      d.traitePar = `${adminState.currentUser.prenom} ${adminState.currentUser.nom}`;
      store.saveDemandes(demandes);
      addAuditLog('Résolution Ticket', `Demande ${d.idDemande} clôturée par MKT`, 'ticket_escalation');
      renderTicketsTable();
      showToast(`Ticket ${d.idDemande} marqué comme résolu.`, 'success');
    });

    tbody.appendChild(tr);
  });

  refreshIcons();
}

// ==========================================================================
// 5. GESTION DES UTILISATEURS RBAC
// ==========================================================================
export function renderUsersTable() {
  const tbody = document.getElementById('mkt-users-tbody');
  if (!tbody) return;

  const users = store.getUsers();
  tbody.innerHTML = '';

  users.forEach(u => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${u.matricule}</strong></td>
      <td>${escapeHtml(u.nom)}</td>
      <td>${escapeHtml(u.prenom)}</td>
      <td><span class="badge" style="background:#e0e7ff; color:#3730a3;">${getRoleLabel(u.role)}</span></td>
      <td>${escapeHtml(u.email)}</td>
      <td>${escapeHtml(u.telephone)}</td>
      <td><span class="badge badge-resolu">${u.statut}</span></td>
    `;
    tbody.appendChild(tr);
  });
}

// ==========================================================================
// 6. SYNTHÈSE ANALYTIQUE ET STATISTIQUES
// ==========================================================================
export function renderAnalyticsSummary() {
  const sessions = store.getSessions();
  const demandes = store.getDemandes();
  
  const totalSessionsEl = document.getElementById('stat-total-sessions');
  const totalTicketsEl = document.getElementById('stat-total-tickets');
  const resolvedTicketsEl = document.getElementById('stat-resolved-tickets');

  if (totalSessionsEl) totalSessionsEl.textContent = sessions.length;
  if (totalTicketsEl) totalTicketsEl.textContent = demandes.length;
  if (resolvedTicketsEl) {
    const resCount = demandes.filter(d => d.statut === 'Résolu').length;
    resolvedTicketsEl.textContent = resCount;
  }
}

// ==========================================================================
// CONFIGURATION DES ÉVÉNEMENTS
// ==========================================================================
function setupAdminEventListeners() {
  // Réponses rapides du conseiller
  const cannedButtons = document.querySelectorAll('.canned-btn');
  const liveInput = document.getElementById('mkt-live-chat-input');
  cannedButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const txt = btn.getAttribute('data-text');
      if (txt && liveInput) {
        liveInput.value = txt;
        liveInput.focus();
      }
    });
  });

  // Formulaire d'envoi conseiller
  const liveForm = document.getElementById('form-mkt-live-chat');
  if (liveForm && liveInput) {
    liveForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = liveInput.value.trim();
      if (val) {
        handleAdminReply(val);
        liveInput.value = '';
      }
    });
  }

  // Filtres de tickets
  const ticketFilterSelect = document.getElementById('admin-filter-status');
  if (ticketFilterSelect) {
    ticketFilterSelect.addEventListener('change', (e) => {
      adminState.ticketFilter = e.target.value;
      renderTicketsTable();
    });
  }

  // Formulaire ajout utilisateur
  const userForm = document.getElementById('form-add-user');
  if (userForm) {
    userForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const matricule = document.getElementById('user-matricule')?.value || `MKT-${Date.now().toString().slice(-3)}`;
      const nom = document.getElementById('user-nom')?.value || '';
      const prenom = document.getElementById('user-prenom')?.value || '';
      const role = document.getElementById('user-role')?.value || 'agent_mkt';
      const email = document.getElementById('user-email')?.value || '';
      const tel = document.getElementById('user-tel')?.value || '';

      const newUser = {
        matricule,
        nom,
        prenom,
        role,
        email,
        telephone: tel,
        statut: 'Actif'
      };

      const users = store.getUsers();
      users.push(newUser);
      store.saveUsers(users);

      addAuditLog('Création Utilisateur Staff', `Utilisateur ${matricule} (${role}) ajouté par ${adminState.currentUser.nom}`, 'user_management');
      showToast(`Utilisateur ${prenom} ${nom} ajouté avec succès.`, 'success');
      userForm.reset();
      renderUsersTable();
      renderAdminHeader();
    });
  }

  // Export CSV et JSON
  document.getElementById('btn-export-csv')?.addEventListener('click', () => {
    const demandes = store.getDemandes();
    const csvContent = "data:text/csv;charset=utf-8," 
      + ["ID,Client,Service,Objet,Statut,Priorite,Date"]
      .concat(demandes.map(d => `"${d.idDemande}","${d.clientNom}","${d.serviceSouhaite}","${d.objet}","${d.statut}","${d.priorite}","${d.dateDepot}"`))
      .join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `ftsl_tickets_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    showToast('Export CSV généré avec succès.', 'success');
  });

  // Drawer Co-pilot
  const copilotToggle = document.getElementById('btn-toggle-copilot');
  const copilotDrawer = document.getElementById('copilot-drawer');
  const copilotClose = document.getElementById('btn-close-copilot');

  if (copilotToggle && copilotDrawer) {
    copilotToggle.addEventListener('click', () => {
      copilotDrawer.classList.toggle('open');
    });
  }
  if (copilotClose && copilotDrawer) {
    copilotClose.addEventListener('click', () => {
      copilotDrawer.classList.remove('open');
    });
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    initAdminApp();
  });
} else {
  initAdminApp();
}
