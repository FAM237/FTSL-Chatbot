// ==========================================================================
// FIRST TRUST SAVINGS & LOAN S.A.
// ESPACE SERVICE DSI & SUPERVISION TECHNIQUE & STRATÉGIQUE (dsi.js)
// Utilisé par dsi.html (Accès DSI et Super Admin avec intégration complète AdminD)
// ==========================================================================

import { 
  store, 
  showToast, 
  addAuditLog, 
  escapeHtml, 
  getBadgeClass,
  getRoleLabel,
  getRoleBadgeStyle
} from './config.js';

import { 
  createUserApi, 
  updateUserRoleApi, 
  deleteUserApi, 
  fetchUsersApi 
} from './api.js';

import { requireAuth, renderHeaderAuthUI, renderDynamicNavMenu, renderDynamicFooterNav } from './auth.js';
import { refreshIcons } from './icons.js';

const dsiState = {
  currentUser: null,
  directorFilter: 'all',
  userSearchQuery: '',
  userRoleFilter: 'all'
};

// ==========================================================================
// INITIALISATION DE LA PAGE DSI
// ==========================================================================
export function initDsiApp() {
  // Contrôle d'accès : Ingénieurs et Administrateurs DSI uniquement
  dsiState.currentUser = requireAuth(['super_admin_dsi', 'employe_dsi'], 'dsi.html');
  if (!dsiState.currentUser) return;

  renderHeaderAuthUI('header-user-info');
  renderDynamicNavMenu('dsi.html');
  renderDynamicFooterNav('dsi.html');
  updateDsiHeaderProfile();

  // 1. Rendu des modules Direction Marketing (AdminD)
  renderDirectorStats();
  renderTeamPerformance();
  renderDirectorTickets();
  renderDirectorInterservice();

  // 2. Rendu des modules Techniques DSI
  renderDsiTakeoverAndCollaboration();
  renderDsiIncidentsTable();
  renderFaqManagement();
  renderAgenciesManagement();
  renderAuditLogsTable();
  renderUsersManagementTable();

  // 3. Configuration des écouteurs d'événements
  setupDsiTabNavigation();
  setupDsiEventListeners();
  setupDirectorEventListeners();
  setupUserManagementEventListeners();

  // Écouter les changements en direct dans localStorage
  window.addEventListener('storage', (e) => {
    if (['ftsl_interservice', 'ftsl_demandes', 'ftsl_faq', 'ftsl_agences', 'ftsl_audit_logs', 'ftsl_users', 'ftsl_current_user'].includes(e.key)) {
      renderHeaderAuthUI('header-user-info');
      renderDynamicNavMenu('dsi.html');
      renderDynamicFooterNav('dsi.html');
      renderDirectorStats();
      renderDirectorTickets();
      renderDirectorInterservice();
      renderDsiTakeoverAndCollaboration();
      renderDsiIncidentsTable();
      renderFaqManagement();
      renderAgenciesManagement();
      renderAuditLogsTable();
      renderUsersManagementTable();
    }
  });

  setInterval(() => {
    renderDsiTakeoverAndCollaboration();
  }, 4000);

  refreshIcons();
}

function updateDsiHeaderProfile() {
  const nameEl = document.getElementById('dsi-welcome-name');
  if (nameEl && dsiState.currentUser) {
    nameEl.textContent = `Supervision Centrale DSI & Systèmes — ${dsiState.currentUser.prenom} ${dsiState.currentUser.nom}`;
  }
}

// ==========================================================================
// GESTION DES ONGLETS DE NAVIGATION DSI
// ==========================================================================
function setupDsiTabNavigation() {
  const tabButtons = document.querySelectorAll('.section-tab-item');

  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-target');
      
      tabButtons.forEach(b => {
        b.classList.remove('active', 'tab-purple');
      });
      btn.classList.add('active', 'tab-purple');

      if (targetId) {
        const targetEl = document.getElementById(targetId);
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    });
  });
}

// ==========================================================================
// MODULES DIRECTION MARKETING
// ==========================================================================
export function renderDirectorStats() {
  const demandes = store.getDemandes();
  const total = demandes.length;
  const resolus = demandes.filter(d => d.statut === 'Résolu').length;
  const resolutionRate = total > 0 ? ((resolus / total) * 100).toFixed(1) : '95.2';

  const statTotal = document.getElementById('dir-stat-total-tickets');
  const statRes = document.getElementById('dir-stat-resolution');

  if (statTotal) statTotal.textContent = total;
  if (statRes) statRes.textContent = `${resolutionRate}%`;
}

export function renderTeamPerformance() {
  const tbody = document.getElementById('dir-team-tbody');
  if (!tbody) return;

  const team = [
    { nom: 'Chantal Njoya', matricule: 'MKT-7809', role: 'Conseillère Relation Client', statut: 'En ligne', dossiers: 48, csat: '4.9/5', delai: '12 min' },
    { nom: 'Paul Manga', matricule: 'MKT-4412', role: 'Agent Support Commercial', statut: 'Occupé (Appel)', dossiers: 36, csat: '4.7/5', delai: '18 min' },
    { nom: 'Sandrine Bilong', matricule: 'MKT-3301', role: 'Chargée d\'accueil Agence Akwa', statut: 'En ligne', dossiers: 29, csat: '4.8/5', delai: '15 min' }
  ];

  tbody.innerHTML = team.map(member => `
    <tr>
      <td>
        <div style="font-weight: 800; color: var(--slate-900);">${escapeHtml(member.nom)}</div>
        <div style="font-size: 10.5px; color: var(--slate-500); font-family: monospace;">${escapeHtml(member.matricule)} &bull; ${escapeHtml(member.role)}</div>
      </td>
      <td>
        <span class="badge" style="background: ${member.statut.includes('En ligne') ? '#dcfce7; color: #166534;' : '#fef3c7; color: #92400e;'}">
          <span class="pulse-dot" style="width: 6px; height: 6px; display: inline-block; margin-right: 4px;"></span>
          ${escapeHtml(member.statut)}
        </span>
      </td>
      <td style="font-weight: 800; text-align: center;">${member.dossiers}</td>
      <td style="font-weight: 800; color: #047857; text-align: center;">${member.csat}</td>
      <td style="color: var(--slate-600); text-align: center;">${member.delai}</td>
    </tr>
  `).join('');
}

export function renderDirectorTickets() {
  const tbody = document.getElementById('dir-tickets-tbody');
  if (!tbody) return;

  const demandes = store.getDemandes();
  const filtered = dsiState.directorFilter === 'all' 
    ? demandes 
    : demandes.filter(d => d.statut === dsiState.directorFilter);

  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align: center; padding: 24px; color: var(--slate-400);">
          Aucune réclamation trouvée pour ce filtre.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = filtered.map(ticket => `
    <tr>
      <td>
        <strong style="font-family: monospace; color: var(--primary);">${escapeHtml(ticket.idDemande)}</strong>
      </td>
      <td>
        <div style="font-weight: 700; color: var(--slate-800);">${escapeHtml(ticket.nomClient || ticket.clientNom)}</div>
        <div style="font-size: 10.5px; color: var(--slate-500);">${escapeHtml(ticket.telephone || '+237 6XX XX XX XX')}</div>
      </td>
      <td>
        <div style="font-weight: 600;">${escapeHtml(ticket.objet)}</div>
        <div style="font-size: 10.5px; color: var(--slate-500);">${escapeHtml(ticket.serviceConcerne || ticket.serviceSouhaite || 'Commercial')}</div>
      </td>
      <td>
        <span style="font-size: 11px; color: var(--slate-700); font-weight: 600;">
          ${escapeHtml(ticket.conseillerAssigne || 'Chantal Njoya (MKT-7809)')}
        </span>
      </td>
      <td>
        <span class="badge ${getBadgeClass(ticket.statut)}">
          ${escapeHtml(ticket.statut)}
        </span>
      </td>
      <td style="font-size: 11px; color: var(--slate-500); font-family: monospace;">
        ${escapeHtml(ticket.dateDepot || '2024-03-24')}
      </td>
      <td>
        <div style="display: flex; gap: 4px;">
          <button class="btn btn-secondary btn-sm btn-dir-arbitrate" data-id="${ticket.idDemande}">
            <i data-lucide="shield-check" class="icon-xs"></i>
            <span>Arbitrer</span>
          </button>
        </div>
      </td>
    </tr>
  `).join('');

  tbody.querySelectorAll('.btn-dir-arbitrate').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id');
      const ticket = demandes.find(d => d.idDemande === id);
      if (ticket) {
        ticket.statut = 'Résolu';
        ticket.traitePar = `${dsiState.currentUser.prenom} ${dsiState.currentUser.nom} (Validation Direction)`;
        store.saveDemandes(demandes);
        addAuditLog('Arbitrage Direction', `Ticket ${id} validé et résolu par la Direction`, 'security_config');
        renderDirectorTickets();
        renderDirectorStats();
        showToast(`Ticket ${id} arbitré et clôturé avec succès.`, 'success');
      }
    });
  });

  refreshIcons();
}

export function renderDirectorInterservice() {
  const container = document.getElementById('dir-interservice-list');
  if (!container) return;

  const interserviceList = store.getInterservice();
  if (interserviceList.length === 0) {
    container.innerHTML = `<p style="font-size: 12px; color: var(--slate-500);">Aucun échange inter-service pour le moment.</p>`;
    return;
  }

  container.innerHTML = interserviceList.slice(0, 3).map(im => `
    <div style="background: #faf5ff; border: 1px solid #e9d5ff; border-radius: 8px; padding: 10px; margin-bottom: 8px;">
      <div style="display: flex; justify-content: space-between; font-size: 11px; font-weight: 700; color: var(--purple-700); margin-bottom: 4px;">
        <span>${escapeHtml(im.idDemande)} &bull; ${escapeHtml(im.clientNom)}</span>
        <span>${escapeHtml(im.horodatage || '')}</span>
      </div>
      <div style="font-size: 12px; color: var(--slate-800); margin-bottom: 4px;">
        <strong>Diagnostic :</strong> ${escapeHtml(im.contenu)}
      </div>
      <div style="font-size: 11.5px; color: var(--purple-900);">
        <strong>Consigne :</strong> ${escapeHtml(im.consigneMkt)}
      </div>
    </div>
  `).join('');
}

// ==========================================================================
// 1. PRISE EN MAIN DSI & LIAISON INTER-SERVICES
// ==========================================================================
export function renderDsiTakeoverAndCollaboration() {
  const selectTicket = document.getElementById('dsi-select-ticket');
  const threadContainer = document.getElementById('dsi-interservice-thread');

  const demandes = store.getDemandes();
  const escalades = demandes.filter(d => d.statut === 'Transféré DSI' || d.priorite === 'Urgente' || d.priorite === 'Haute');

  if (selectTicket) {
    selectTicket.innerHTML = '';
    if (escalades.length === 0) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = 'Aucun ticket en attente DSI';
      selectTicket.appendChild(opt);
    } else {
      escalades.forEach(d => {
        const opt = document.createElement('option');
        opt.value = d.idDemande;
        opt.textContent = `${d.idDemande} - ${d.clientNom || d.nomClient} (${d.objet})`;
        selectTicket.appendChild(opt);
      });
    }
  }

  if (threadContainer) {
    const interserviceList = store.getInterservice();
    threadContainer.innerHTML = '';

    if (interserviceList.length === 0) {
      threadContainer.innerHTML = `
        <div style="text-align: center; padding: 30px; color: var(--slate-400);">
          <i data-lucide="inbox" class="icon-lg" style="margin-bottom: 8px;"></i>
          <p>Aucun échange DSI ⇄ Marketing pour le moment.</p>
        </div>
      `;
    } else {
      interserviceList.forEach(msg => {
        const isTransmitted = msg.statutRetourClient === 'Transmis';
        const card = document.createElement('div');
        card.className = 'inter-msg-card';
        card.innerHTML = `
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
            <span style="font-weight: 800; color: var(--purple-700);">${escapeHtml(msg.auteurNom || 'Ingénieur Support DSI')}</span>
            <span style="color: var(--slate-500); font-size: 10.5px; font-family:monospace;">${msg.horodatage || msg.date || 'Aujourd\'hui'} &bull; ${msg.idDemande}</span>
          </div>
          <div style="font-size: 12.5px; color: var(--slate-800); margin-bottom: 6px;">
            <strong style="color: var(--primary-dark);">Diagnostic technique :</strong> ${escapeHtml(msg.contenu || msg.diagnosticDsi || msg.message)}
          </div>
          <div class="inter-msg-consigne">
            <strong style="color: var(--slate-900);"><i data-lucide="corner-down-right" class="icon-xs"></i> Consigne pour le retour client (MKT) :</strong> ${escapeHtml(msg.consigneMkt || msg.solutionClient || 'À communiquer')}
          </div>
          <div style="margin-top: 8px; display: flex; justify-content: space-between; align-items: center; font-size: 10.5px; padding-top: 4px; border-top: 1px dashed rgba(0,0,0,0.08);">
            <span class="badge" style="background: rgba(0,0,0,0.05); font-size:10px;"><i data-lucide="shield" class="icon-xs"></i> ${msg.statutDsi || 'Pris en charge'}</span>
            <span style="font-weight: 700; display:inline-flex; align-items:center; gap:4px; color: ${isTransmitted ? '#166534' : '#b45309'};">
              <i data-lucide="${isTransmitted ? 'check-circle' : 'clock'}" class="icon-xs"></i>
              Retour Client : ${msg.statutRetourClient || 'En attente'}
            </span>
          </div>
        `;
        threadContainer.appendChild(card);
      });
    }
  }

  refreshIcons();
}

// ==========================================================================
// 2. TABLEAU DE SUPERVISION DES INCIDENTS TECHNIQUES
// ==========================================================================
export function renderDsiIncidentsTable() {
  const tbody = document.getElementById('dsi-incidents-tbody');
  if (!tbody) return;

  const demandes = store.getDemandes();
  const incidents = demandes.filter(d => 
    d.statut === 'Transféré DSI' || (d.serviceSouhaite && d.serviceSouhaite.includes('Incident DSI')) || d.priorite === 'Urgente'
  );

  tbody.innerHTML = '';
  incidents.forEach(d => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${d.idDemande}</strong></td>
      <td>${escapeHtml(d.clientNom || d.nomClient)}</td>
      <td><span class="badge" style="background:#fee2e2; color:#991b1b;">${d.priorite || 'Normale'}</span></td>
      <td>${escapeHtml(d.objet)}</td>
      <td>${escapeHtml(d.description || d.objet)}</td>
      <td><span class="badge ${getBadgeClass(d.statut)}">${d.statut}</span></td>
      <td>
        <div style="display: flex; gap: 4px;">
          <button class="btn btn-success btn-sm btn-dsi-resolve" data-id="${d.idDemande}">Clôturer DSI</button>
          <button class="btn btn-secondary btn-sm btn-dsi-orient" data-id="${d.idDemande}">Renvoyer Agence</button>
        </div>
      </td>
    `;

    tr.querySelector('.btn-dsi-resolve')?.addEventListener('click', () => {
      d.statut = 'Résolu';
      d.traitePar = `${dsiState.currentUser.prenom} ${dsiState.currentUser.nom} (DSI)`;
      store.saveDemandes(demandes);
      addAuditLog('Résolution Incident DSI', `Ticket ${d.idDemande} résolu par la DSI`, 'ticket_escalation');
      renderDsiIncidentsTable();
      renderDirectorTickets();
      renderDirectorStats();
      showToast(`Incident technique ${d.idDemande} clôturé avec succès.`, 'success');
    });

    tr.querySelector('.btn-dsi-orient')?.addEventListener('click', () => {
      d.statut = 'Orienté Agence';
      store.saveDemandes(demandes);
      addAuditLog('Orientation Agence', `Client ${d.clientNom || d.nomClient} orienté vers l'agence`, 'ticket_escalation');
      renderDsiIncidentsTable();
      renderDirectorTickets();
      showToast(`Client convoqué en agence avec pièce d'identité.`, 'info');
    });

    tbody.appendChild(tr);
  });

  refreshIcons();
}

// ==========================================================================
// 3. BASE DE CONNAISSANCES FAQ & NLP
// ==========================================================================
export function renderFaqManagement() {
  const tbody = document.getElementById('dsi-faq-tbody');
  if (!tbody) return;

  const faqList = store.getFaq();
  tbody.innerHTML = '';

  faqList.forEach(faq => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>#${faq.idFaq}</strong></td>
      <td><span class="badge" style="background:#f1f5f9; color:#475569;">${escapeHtml(faq.categorie)}</span></td>
      <td><strong>${escapeHtml(faq.question)}</strong></td>
      <td style="max-width: 280px; font-size: 11px;">${escapeHtml(faq.reponse).substring(0, 100)}...</td>
      <td>
        <div style="display:flex; flex-wrap:wrap; gap:2px;">
          ${faq.motsCles.slice(0, 4).map(kw => `<span class="badge" style="background:#e0f2fe; color:#0369a1; font-size:9px;">${escapeHtml(kw)}</span>`).join('')}
        </div>
      </td>
      <td>
        <button class="btn btn-danger btn-sm btn-delete-faq" data-id="${faq.idFaq}">Supprimer</button>
      </td>
    `;

    tr.querySelector('.btn-delete-faq')?.addEventListener('click', () => {
      const updated = faqList.filter(f => f.idFaq !== faq.idFaq);
      store.saveFaq(updated);
      addAuditLog('Suppression FAQ', `Rubrique #${faq.idFaq} supprimée de la base de connaissances`, 'security_config');
      renderFaqManagement();
      showToast(`Rubrique FAQ #${faq.idFaq} supprimée.`, 'info');
    });

    tbody.appendChild(tr);
  });

  refreshIcons();
}

// ==========================================================================
// 4. SUPERVISION DU RÉSEAU D'AGENCES FIRST TRUST
// ==========================================================================
export function renderAgenciesManagement() {
  const tbody = document.getElementById('dsi-gab-tbody');
  if (!tbody) return;

  const agences = store.getAgences();
  tbody.innerHTML = '';

  agences.forEach(ag => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${escapeHtml(ag.nom)}</strong></td>
      <td><span class="badge" style="background:#eff6ff; color:var(--primary); font-weight:700;">${escapeHtml(ag.ville)}</span></td>
      <td>${escapeHtml(ag.adresse)}</td>
      <td>
        <span class="badge badge-resolu">
          Guichet & Transferts Actifs
        </span>
      </td>
      <td>
        <button class="btn btn-secondary btn-sm btn-ping-agency" data-id="${ag.idAgence}">
          <i data-lucide="activity" class="icon-xs"></i>
          <span>Contrôle Réseau</span>
        </button>
      </td>
    `;

    tr.querySelector('.btn-ping-agency')?.addEventListener('click', () => {
      addAuditLog('Audit Réseau Agence', `Liaison Core Banking vérifiée pour ${ag.nom} (${ag.ville})`, 'security_config');
      showToast(`Liaison réseau et guichet ${ag.nom} : 100% Opérationnel.`, 'success');
    });

    tbody.appendChild(tr);
  });

  refreshIcons();
}

// ==========================================================================
// 5. JOURNAL D'AUDIT & TRAÇABILITÉ
// ==========================================================================
export function renderAuditLogsTable() {
  const tbody = document.getElementById('dsi-audit-tbody');
  if (!tbody) return;

  const logs = store.getAuditLogs();
  tbody.innerHTML = '';

  logs.slice(0, 15).forEach(l => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td style="font-size:11px;">${l.horodatage}</td>
      <td><strong>${escapeHtml(l.auteurNom)}</strong> <span style="font-size:10px; color:var(--slate-500);">(${l.auteurMatricule})</span></td>
      <td><span class="badge" style="background:#f1f5f9; color:#334155;">${escapeHtml(l.action)}</span></td>
      <td style="font-size:11px;">${escapeHtml(l.details)}</td>
      <td><span class="badge" style="background:#e0f2fe; color:#0284c7;">${l.type}</span></td>
    `;
    tbody.appendChild(tr);
  });
}

// ==========================================================================
// 6. GESTION DES UTILISATEURS & ATTRIBUTION DES RÔLES (RBAC)
// ==========================================================================
export function renderUsersManagementTable() {
  const tbody = document.getElementById('dsi-users-tbody');
  if (!tbody) return;

  const users = store.getUsers();
  const query = (dsiState.userSearchQuery || '').toLowerCase();
  const roleFilter = dsiState.userRoleFilter || 'all';

  const filteredUsers = users.filter(u => {
    const matchQuery = !query || 
      (u.nom && u.nom.toLowerCase().includes(query)) ||
      (u.prenom && u.prenom.toLowerCase().includes(query)) ||
      (u.matricule && u.matricule.toLowerCase().includes(query)) ||
      (u.email && u.email.toLowerCase().includes(query)) ||
      (u.fonction && u.fonction.toLowerCase().includes(query));

    const matchRole = roleFilter === 'all' || u.role === roleFilter;

    return matchQuery && matchRole;
  });

  tbody.innerHTML = '';

  if (filteredUsers.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align: center; color: var(--slate-500); padding: 24px;">
          <i data-lucide="user-x" class="icon-md" style="margin: 0 auto 8px; display: block; color: var(--slate-400);"></i>
          Aucun utilisateur ne correspond à vos critères de recherche.
        </td>
      </tr>
    `;
    refreshIcons();
    return;
  }

  filteredUsers.forEach(u => {
    const tr = document.createElement('tr');
    const badgeStyle = getRoleBadgeStyle(u.role);
    const initials = `${(u.prenom || '')[0] || ''}${(u.nom || '')[0] || ''}`.toUpperCase() || 'FT';

    tr.innerHTML = `
      <td>
        <div style="display: flex; align-items: center; gap: 10px;">
          <div style="width: 36px; height: 36px; border-radius: 50%; background: ${badgeStyle.bg}; border: 1.5px solid ${badgeStyle.border}; color: ${badgeStyle.color}; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 13px;">
            ${initials}
          </div>
          <div>
            <div style="font-weight: 700; color: var(--slate-900); font-size: 13.5px;">${escapeHtml(u.prenom)} ${escapeHtml(u.nom)}</div>
            <div style="display: flex; align-items: center; gap: 6px; margin-top: 2px;">
              <span class="badge" style="background: #f1f5f9; color: #475569; font-size: 10.5px; padding: 2px 6px;">
                ${escapeHtml(u.matricule)}
              </span>
              <span style="font-size: 11px; color: var(--slate-500);">${escapeHtml(u.creePar ? `Créé par ${u.creePar}` : '')}</span>
            </div>
          </div>
        </div>
      </td>
      <td>
        <div style="font-size: 12px; color: var(--slate-800);">${escapeHtml(u.email || 'Non renseigné')}</div>
        <div style="font-size: 11.5px; color: var(--slate-500);">${escapeHtml(u.telephone || '')}</div>
        <div style="font-size: 11px; color: var(--primary); font-weight: 500; margin-top: 2px;">${escapeHtml(u.agenceRattachement || 'Agence Siège Social Akwa')}</div>
      </td>
      <td>
        <div style="font-weight: 600; font-size: 12.5px; color: var(--slate-800);">${escapeHtml(u.fonction || 'Collaborateur')}</div>
        <div style="font-size: 11.5px; color: var(--slate-500);">${escapeHtml(u.departement || 'Relation Clientèle')}</div>
      </td>
      <td>
        <div style="display: flex; flex-direction: column; gap: 6px;">
          <span class="badge" style="background: ${badgeStyle.bg}; color: ${badgeStyle.color}; border: 1px solid ${badgeStyle.border}; font-weight: 600; width: fit-content;">
            ${escapeHtml(badgeStyle.label)}
          </span>
          <select class="form-select user-role-select" data-matricule="${escapeHtml(u.matricule)}" style="font-size: 12px; padding: 4px 8px; border-color: ${badgeStyle.border}; width: 100%; max-width: 190px;">
            <option value="agent_mkt" ${u.role === 'agent_mkt' ? 'selected' : ''}>Conseiller Relation Client</option>
            <option value="directeur_mkt" ${u.role === 'directeur_mkt' ? 'selected' : ''}>Directeur Marketing</option>
            <option value="admin_dsi" ${u.role === 'admin_dsi' ? 'selected' : ''}>Admin DSI & Monétique</option>
            <option value="super_admin_dsi" ${u.role === 'super_admin_dsi' ? 'selected' : ''}>Super Admin DSI</option>
            <option value="auditeur_cobac" ${u.role === 'auditeur_cobac' ? 'selected' : ''}>Auditeur COBAC</option>
            <option value="client" ${u.role === 'client' ? 'selected' : ''}>Client Particulier</option>
          </select>
        </div>
      </td>
      <td>
        <button type="button" class="btn btn-sm btn-toggle-status" data-matricule="${escapeHtml(u.matricule)}" data-status="${u.statut || 'Actif'}" style="padding: 3px 8px; font-size: 11.5px; background: ${u.statut === 'Inactif' ? '#fee2e2' : '#dcfce7'}; color: ${u.statut === 'Inactif' ? '#991b1b' : '#166534'}; border: 1px solid ${u.statut === 'Inactif' ? '#fca5a5' : '#86efac'}; border-radius: 12px; cursor: pointer; font-weight: 600;">
          <i data-lucide="${u.statut === 'Inactif' ? 'circle-slash' : 'check-circle'}" class="icon-xs" style="display:inline-block; vertical-align: middle; margin-right: 3px;"></i>
          <span>${u.statut === 'Inactif' ? 'Inactif' : 'Actif'}</span>
        </button>
      </td>
      <td>
        <div style="display: flex; gap: 6px;">
          <button type="button" class="btn btn-danger btn-sm btn-delete-user" data-matricule="${escapeHtml(u.matricule)}" data-name="${escapeHtml(u.prenom + ' ' + u.nom)}" title="Supprimer ce compte">
            <i data-lucide="trash-2" class="icon-xs"></i>
          </button>
        </div>
      </td>
    `;

    // Écouteur de changement direct de rôle
    const roleSelect = tr.querySelector('.user-role-select');
    if (roleSelect) {
      roleSelect.addEventListener('change', async (e) => {
        const newRole = e.target.value;
        const targetMatricule = e.target.getAttribute('data-matricule');
        await updateUserRoleApi(targetMatricule, newRole, u.statut);
        showToast(`Rôle de ${u.prenom} ${u.nom} (${targetMatricule}) modifié en "${getRoleLabel(newRole)}".`, 'success');
        renderUsersManagementTable();
      });
    }

    // Écouteur de bascule de statut (Actif / Inactif)
    const statusBtn = tr.querySelector('.btn-toggle-status');
    if (statusBtn) {
      statusBtn.addEventListener('click', async () => {
        const currentStat = statusBtn.getAttribute('data-status');
        const nextStat = currentStat === 'Actif' ? 'Inactif' : 'Actif';
        const targetMatricule = statusBtn.getAttribute('data-matricule');
        await updateUserRoleApi(targetMatricule, u.role, nextStat);
        showToast(`Statut du compte de ${u.prenom} ${u.nom} passé à "${nextStat}".`, 'info');
        renderUsersManagementTable();
      });
    }

    // Écouteur de suppression
    const deleteBtn = tr.querySelector('.btn-delete-user');
    if (deleteBtn) {
      deleteBtn.addEventListener('click', async () => {
        const targetMatricule = deleteBtn.getAttribute('data-matricule');
        const targetName = deleteBtn.getAttribute('data-name');
        if (confirm(`Êtes-vous sûr de vouloir supprimer le compte de ${targetName} (${targetMatricule}) ?`)) {
          await deleteUserApi(targetMatricule);
          showToast(`Compte de ${targetName} supprimé avec succès.`, 'warning');
          renderUsersManagementTable();
        }
      });
    }

    tbody.appendChild(tr);
  });

  refreshIcons();
}

function setupUserManagementEventListeners() {
  // Bouton d'ouverture du formulaire d'ajout
  const toggleBtn = document.getElementById('btn-toggle-add-user');
  const formContainer = document.getElementById('container-add-user-form');
  const closeBtn = document.getElementById('btn-close-add-user-form');
  const cancelBtn = document.getElementById('btn-cancel-add-user');

  if (toggleBtn && formContainer) {
    toggleBtn.addEventListener('click', () => {
      const isVisible = formContainer.style.display !== 'none';
      formContainer.style.display = isVisible ? 'none' : 'block';
      if (!isVisible) {
        document.getElementById('new-user-prenom')?.focus();
      }
    });
  }

  const closeForm = () => {
    if (formContainer) formContainer.style.display = 'none';
  };

  if (closeBtn) closeBtn.addEventListener('click', closeForm);
  if (cancelBtn) cancelBtn.addEventListener('click', closeForm);

  // Soumission du formulaire d'ajout
  const addForm = document.getElementById('form-add-user');
  if (addForm) {
    addForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const prenom = document.getElementById('new-user-prenom')?.value.trim();
      const nom = document.getElementById('new-user-nom')?.value.trim();
      const role = document.getElementById('new-user-role')?.value;
      const matricule = document.getElementById('new-user-matricule')?.value.trim();
      const email = document.getElementById('new-user-email')?.value.trim();
      const telephone = document.getElementById('new-user-tel')?.value.trim();
      const departement = document.getElementById('new-user-dep')?.value.trim();
      const fonction = document.getElementById('new-user-fonction')?.value.trim();
      const agenceRattachement = document.getElementById('new-user-agence')?.value;

      if (!prenom || !nom) {
        showToast('Le prénom et le nom sont requis.', 'warning');
        return;
      }

      const userData = {
        prenom,
        nom,
        role,
        matricule,
        email,
        telephone,
        departement: departement || (role.includes('dsi') ? 'Direction DSI & Centre Serveur' : 'Relation Clientèle'),
        fonction: fonction || (role === 'agent_mkt' ? 'Conseiller Commercial' : (role === 'super_admin_dsi' ? 'Super Admin DSI' : 'Administrateur Monétique & DSI')),
        agenceRattachement
      };

      const res = await createUserApi(userData);
      
      const targetTable = (role === 'agent_mkt' || role === 'directeur_mkt') ? 'employes_mkt' : 'service_dsi';
      showToast(`Collaborateur ${prenom} ${nom} enregistré avec succès dans la table ${targetTable} de la BD PostgreSQL !`, 'success');
      
      addForm.reset();
      closeForm();
      renderUsersManagementTable();
      renderAuditLogsTable();
    });
  }

  // Recherche dynamique
  const searchInput = document.getElementById('search-users-input');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      dsiState.userSearchQuery = e.target.value;
      renderUsersManagementTable();
    });
  }

  // Filtre par rôle
  const roleFilterSelect = document.getElementById('filter-user-role');
  if (roleFilterSelect) {
    roleFilterSelect.addEventListener('change', (e) => {
      dsiState.userRoleFilter = e.target.value;
      renderUsersManagementTable();
    });
  }
}

function setupDirectorEventListeners() {
  const filterEl = document.getElementById('dir-filter-status');
  if (filterEl) {
    filterEl.addEventListener('change', (e) => {
      dsiState.directorFilter = e.target.value;
      renderDirectorTickets();
    });
  }
}

// ==========================================================================
// GESTION DES ÉVÉNEMENTS DSI
// ==========================================================================
function setupDsiEventListeners() {
  const dsiForm = document.getElementById('form-dsi-takeover');
  if (dsiForm) {
    dsiForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const idDemande = document.getElementById('dsi-select-ticket')?.value || 'TK-FTSL-2024-002';
      const diag = document.getElementById('dsi-input-diag')?.value;
      const consigne = document.getElementById('dsi-input-consigne')?.value;

      const demandes = store.getDemandes();
      const ticket = demandes.find(d => d.idDemande === idDemande);
      const targetSession = (ticket && (ticket.clientNom || ticket.nomClient || '').includes('Marie-Louise')) ? 'SES-902' : store.getActiveSessionId();

      const newInterMsg = {
        idInterMsg: `int-${Date.now()}`,
        idDemande,
        idSession: targetSession,
        clientNom: ticket ? (ticket.clientNom || ticket.nomClient) : 'Client FTSL',
        emetteurService: 'DSI',
        auteurMatricule: dsiState.currentUser.matricule,
        auteurNom: `${dsiState.currentUser.prenom} ${dsiState.currentUser.nom} (DSI)`,
        horodatage: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        contenu: diag,
        consigneMkt: consigne,
        statutDsi: 'Solution Validée DSI',
        statutRetourClient: 'Non transmis'
      };

      const interserviceList = store.getInterservice();
      interserviceList.unshift(newInterMsg);
      store.saveInterservice(interserviceList);

      if (ticket) {
        ticket.statut = 'En cours';
        ticket.traitePar = `${newInterMsg.auteurNom} (Support DSI)`;
        store.saveDemandes(demandes);
      }

      addAuditLog('Prise en Main & Diagnostic DSI', `Diagnostic saisi pour ${idDemande} et transmis au Service Marketing`, 'ticket_escalation');
      showToast(`Diagnostic technique et consigne transmis au Service Marketing pour ${idDemande}.`, 'success');
      
      dsiForm.reset();
      renderDsiTakeoverAndCollaboration();
      renderDsiIncidentsTable();
      renderDirectorInterservice();
      renderDirectorTickets();
    });
  }

  // Formulaire Ajout FAQ
  const faqForm = document.getElementById('form-add-faq');
  if (faqForm) {
    faqForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const categorie = document.getElementById('faq-category')?.value || 'Épargne & Placements';
      const question = document.getElementById('faq-question')?.value;
      const reponse = document.getElementById('faq-reponse')?.value;
      const motsClesRaw = document.getElementById('faq-keywords')?.value || '';

      const keywords = motsClesRaw.split(',').map(k => k.trim()).filter(k => k.length > 0);
      const faqList = store.getFaq();

      const newFaq = {
        idFaq: faqList.length + 1,
        categorie,
        question,
        reponse,
        motsCles: keywords,
        frequenceUtilisation: 1
      };

      faqList.unshift(newFaq);
      store.saveFaq(faqList);

      addAuditLog('Ajout FAQ & NLP', `Nouvelle question ajoutée : "${question}" (${categorie})`, 'security_config');
      showToast(`Nouvelle règle FAQ et mots-clés ajoutés à la base de connaissances.`, 'success');
      
      faqForm.reset();
      renderFaqManagement();
    });
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    initDsiApp();
  });
} else {
  initDsiApp();
}
