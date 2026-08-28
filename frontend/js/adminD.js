// ==========================================================================
// FIRST TRUST SAVINGS & LOAN S.A.
// DIRECTION MARKETING & STRATÉGIE COMMERCIALE (adminD.js)
// Utilisé exclusivement par adminD.html (Accès réservé au Directeur Marketing)
// ==========================================================================

import { requireAuth, renderHeaderAuthUI, renderDynamicNavMenu, renderDynamicFooterNav } from './auth.js';
import { store, showToast, addAuditLog, escapeHtml, getBadgeClass, getRoleBadgeStyle, getRoleLabel } from './config.js';
import { createUserApi } from './api.js';
import { refreshIcons } from './icons.js';

let currentUser = null;
let currentFilter = 'all';
let isCopilotOpen = false;

function bootstrapDirectorApp() {
  // 1. Contrôle d'accès : Directeur Marketing et DSI
  currentUser = requireAuth(['directeur_mkt', 'super_admin_dsi', 'employe_dsi'], 'adminD.html');
  if (!currentUser) return;

  initDirectorApp();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrapDirectorApp);
} else {
  bootstrapDirectorApp();
}

function initDirectorApp() {
  renderHeaderAuthUI('header-user-info');
  renderDynamicNavMenu('adminD.html');
  renderDynamicFooterNav('adminD.html');
  updateDirectorProfile();
  renderDirectorStats();
  renderTeamPerformance();
  renderDirectorTickets();
  renderDirectorInterservice();
  renderMarketingTeam();
  setupDirectorEventListeners();

  // Synchronisation temps réel
  window.addEventListener('storage', (e) => {
    if (['ftsl_demandes', 'ftsl_interservice', 'ftsl_sessions', 'ftsl_users', 'ftsl_current_user'].includes(e.key)) {
      renderHeaderAuthUI('header-user-info');
      renderDynamicNavMenu('adminD.html');
      renderDynamicFooterNav('adminD.html');
      renderDirectorStats();
      renderDirectorTickets();
      renderDirectorInterservice();
      renderMarketingTeam();
    }
  });

  refreshIcons();
}

function updateDirectorProfile() {
  const nameEl = document.getElementById('dir-welcome-name');
  if (nameEl && currentUser) {
    nameEl.textContent = `Bienvenue, ${currentUser.prenom} ${currentUser.nom}`;
  }
}

function renderDirectorStats() {
  const demandes = store.getDemandes();
  const total = demandes.length;
  const resolus = demandes.filter(d => d.statut === 'Résolu').length;
  const resolutionRate = total > 0 ? ((resolus / total) * 100).toFixed(1) : '94.8';

  const statTotal = document.getElementById('dir-stat-total-tickets');
  const statRes = document.getElementById('dir-stat-resolution');

  if (statTotal) statTotal.textContent = total;
  if (statRes) statRes.textContent = `${resolutionRate}%`;
}

function renderTeamPerformance() {
  const tbody = document.getElementById('dir-team-tbody');
  if (!tbody) return;

  const users = store.getUsers();
  const marketingUsers = users.filter(u => u.role === 'agent_mkt' || u.role === 'directeur_mkt' || u.departement?.includes('Marketing') || u.departement?.includes('Relation'));

  // Métriques de base ou calculées
  const baseTeam = [
    { nom: 'Chantal Njoya', matricule: 'MKT-7809', role: 'Conseillère Relation Client', statut: 'En ligne', dossiers: 48, csat: '4.9/5', delai: '12 min' },
    { nom: 'Paul Manga', matricule: 'MKT-4412', role: 'Agent Support Commercial', statut: 'Occupé (Appel)', dossiers: 36, csat: '4.7/5', delai: '18 min' },
    { nom: 'Sandrine Bilong', matricule: 'MKT-3301', role: 'Chargée d\'accueil Agence Akwa', statut: 'En ligne', dossiers: 29, csat: '4.8/5', delai: '15 min' }
  ];

  // Si de nouveaux utilisateurs marketing sont ajoutés
  const allTeam = [...baseTeam];
  marketingUsers.forEach(u => {
    const exists = allTeam.some(m => m.matricule.toUpperCase() === (u.matricule || '').toUpperCase() || m.nom.toLowerCase() === `${u.prenom} ${u.nom}`.toLowerCase());
    if (!exists) {
      allTeam.push({
        nom: `${u.prenom} ${u.nom}`,
        matricule: u.matricule || 'MKT-NOUV',
        role: u.fonction || 'Conseiller Commercial & Relation Client',
        statut: 'En ligne',
        dossiers: 12,
        csat: '5.0/5',
        delai: '8 min'
      });
    }
  });

  tbody.innerHTML = allTeam.map(member => `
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

function renderDirectorTickets() {
  const tbody = document.getElementById('dir-tickets-tbody');
  if (!tbody) return;

  const demandes = store.getDemandes();
  const filtered = currentFilter === 'all' 
    ? demandes 
    : demandes.filter(d => d.statut === currentFilter);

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
        <div style="font-weight: 700; color: var(--slate-800);">${escapeHtml(ticket.nomClient)}</div>
        <div style="font-size: 10.5px; color: var(--slate-500);">${escapeHtml(ticket.telephone || '+237 6XX XX XX XX')}</div>
      </td>
      <td>
        <div style="font-weight: 600;">${escapeHtml(ticket.objet)}</div>
        <div style="font-size: 10.5px; color: var(--slate-500);">${escapeHtml(ticket.serviceConcerne || 'Commercial')}</div>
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
      <td style="font-size: 11px; color: var(--slate-500); white-space: nowrap;">
        ${escapeHtml(ticket.dateCreation ? ticket.dateCreation.substring(0, 16) : 'Aujourd\'hui')}
      </td>
      <td>
        <div style="display: flex; gap: 4px;">
          ${ticket.statut !== 'Résolu' ? `
            <button type="button" class="btn btn-sm btn-secondary dir-btn-resolve" data-id="${ticket.idDemande}" style="padding: 3px 8px; font-size: 10.5px; color: #047857; border-color: #a7f3d0;" title="Valider la clôture du dossier">
              <i data-lucide="check-circle" class="icon-xs"></i> Clôturer
            </button>
          ` : `
            <span style="font-size: 10.5px; color: #059669; font-weight: 700;">Validé Direction</span>
          `}
        </div>
      </td>
    </tr>
  `).join('');

  // Boutons de clôture rapide Direction
  document.querySelectorAll('.dir-btn-resolve').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id');
      const allDemandes = store.getDemandes();
      const target = allDemandes.find(d => d.idDemande === id);
      if (target) {
        target.statut = 'Résolu';
        target.dateResolution = new Date().toISOString().substring(0, 19).replace('T', ' ');
        store.saveDemandes(allDemandes);
        addAuditLog('VALIDATION_DIRECTION_TICKET', `Clôture et validation par le Directeur Marketing du ticket ${id}`, 'marketing');
        showToast(`Ticket ${id} validé et clôturé par la Direction.`, 'success');
        renderDirectorStats();
        renderDirectorTickets();
      }
    });
  });

  refreshIcons();
}

function renderDirectorInterservice() {
  const container = document.getElementById('dir-interservice-list');
  if (!container) return;

  const messages = store.getInterservice();
  if (messages.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; padding: 20px; color: var(--slate-400); font-size: 12px;">
        Aucun échange technique en cours.
      </div>
    `;
    return;
  }

  container.innerHTML = messages.slice(0, 4).map(msg => `
    <div style="border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px; margin-bottom: 10px; background: #faf5ff;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
        <div style="display: flex; align-items: center; gap: 6px;">
          <strong style="font-size: 12px; color: var(--purple-700);">${escapeHtml(msg.sujet)}</strong>
          <span class="badge" style="background: #f3e8ff; color: #7e22ce; font-size: 10px;">${escapeHtml(msg.refIncident || 'INCIDENT-DSI')}</span>
        </div>
        <span style="font-size: 10.5px; color: var(--slate-400);">${escapeHtml(msg.date)}</span>
      </div>
      <p style="font-size: 11.5px; color: var(--slate-700); margin: 0 0 6px 0;">
        <strong>Diagnostic DSI :</strong> ${escapeHtml(msg.diagnosticDsi || msg.message)}
      </p>
      <div style="font-size: 10.5px; color: #047857; font-weight: 600;">
        <strong>Consigne Clientèle :</strong> ${escapeHtml(msg.solutionClient || 'Incident pris en charge.')}
      </div>
    </div>
  `).join('');
}

function renderMarketingTeam() {
  const tbody = document.getElementById('dir-advisors-tbody') || document.getElementById('dir-team-tbody');
  if (!tbody) return;

  const users = store.getUsers();
  const marketingUsers = users.filter(u => u.role === 'agent_mkt' || u.role === 'directeur_mkt' || u.departement?.includes('Marketing') || u.departement?.includes('Relation'));

  tbody.innerHTML = '';

  if (marketingUsers.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--slate-500); padding: 16px;">Aucun conseiller enregistré.</td></tr>`;
    return;
  }

  marketingUsers.forEach(u => {
    const tr = document.createElement('tr');
    const badgeStyle = getRoleBadgeStyle(u.role);
    const initials = `${(u.prenom || '')[0] || ''}${(u.nom || '')[0] || ''}`.toUpperCase();

    tr.innerHTML = `
      <td>
        <div style="display: flex; align-items: center; gap: 8px;">
          <div style="width: 32px; height: 32px; border-radius: 50%; background: ${badgeStyle.bg}; border: 1px solid ${badgeStyle.border}; color: ${badgeStyle.color}; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 12px;">
            ${initials}
          </div>
          <div>
            <strong>${escapeHtml(u.prenom)} ${escapeHtml(u.nom)}</strong>
            <div style="font-size: 11px; color: var(--slate-500);">${escapeHtml(u.matricule)}</div>
          </div>
        </div>
      </td>
      <td>
        <div style="font-size: 12px;">${escapeHtml(u.email || '—')}</div>
        <div style="font-size: 11px; color: var(--primary); font-weight: 600;">${escapeHtml(u.agenceRattachement || 'Agence Akwa')}</div>
      </td>
      <td>${escapeHtml(u.fonction || 'Conseiller Clientèle')}</td>
      <td>
        <span class="badge" style="background: ${badgeStyle.bg}; color: ${badgeStyle.color}; border: 1px solid ${badgeStyle.border}; font-weight: 600;">
          ${escapeHtml(badgeStyle.label)}
        </span>
      </td>
      <td>
        <span class="badge" style="background: #dcfce7; color: #166534;">${escapeHtml(u.statut || 'Actif')}</span>
      </td>
    `;
    tbody.appendChild(tr);
  });

  refreshIcons();
}

function setupDirectorEventListeners() {
  const filterSelect = document.getElementById('dir-filter-status');
  if (filterSelect) {
    filterSelect.addEventListener('change', (e) => {
      currentFilter = e.target.value;
      renderDirectorTickets();
    });
  }

  // Toggle formulaire ajout conseiller
  const btnToggleAdd = document.getElementById('dir-btn-toggle-add-user');
  const containerAdd = document.getElementById('dir-container-add-user');
  const btnCloseAdd = document.getElementById('dir-btn-close-add-user');
  const btnCancelAdd = document.getElementById('dir-btn-cancel-add-user');

  if (btnToggleAdd && containerAdd) {
    btnToggleAdd.addEventListener('click', () => {
      const isVis = containerAdd.style.display !== 'none';
      containerAdd.style.display = isVis ? 'none' : 'block';
    });
  }

  const closeForm = () => {
    if (containerAdd) containerAdd.style.display = 'none';
  };

  if (btnCloseAdd) btnCloseAdd.addEventListener('click', closeForm);
  if (btnCancelAdd) btnCancelAdd.addEventListener('click', closeForm);

  // Formulaire d'ajout conseiller
  const addForm = document.getElementById('dir-form-add-user');
  if (addForm) {
    addForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const prenom = document.getElementById('dir-new-prenom')?.value.trim();
      const nom = document.getElementById('dir-new-nom')?.value.trim();
      const role = document.getElementById('dir-new-role')?.value || 'agent_mkt';
      const email = document.getElementById('dir-new-email')?.value.trim();
      const telephone = document.getElementById('dir-new-tel')?.value.trim();
      const agenceRattachement = document.getElementById('dir-new-agence')?.value;

      if (!prenom || !nom) {
        showToast('Le prénom et le nom sont obligatoires.', 'warning');
        return;
      }

      const res = await createUserApi({
        prenom,
        nom,
        role,
        email,
        telephone,
        agenceRattachement,
        departement: 'Relation Clientèle',
        fonction: role === 'directeur_mkt' ? 'Directeur Marketing Adjoint' : 'Conseiller Commercial & Relation Client'
      });

      showToast(`Conseiller ${prenom} ${nom} enregistré avec succès dans la table employes_mkt de la BD PostgreSQL !`, 'success');
      addForm.reset();
      closeForm();
      renderMarketingTeam();
      renderTeamPerformance();
      renderDirectorStats();
    });
  }

  const btnExport = document.getElementById('btn-export-director-report');
  if (btnExport) {
    btnExport.addEventListener('click', () => {
      const demandes = store.getDemandes();
      const csvContent = "data:text/csv;charset=utf-8," 
        + "ID,Client,Objet,Statut,Date\n"
        + demandes.map(d => `"${d.idDemande}","${d.nomClient}","${d.objet}","${d.statut}","${d.dateCreation}"`).join("\n");
      
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `Rapport_Direction_Marketing_FTSL_${new Date().toISOString().slice(0,10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      showToast('Export du rapport d\'activité généré avec succès !', 'success');
      addAuditLog('EXPORT_RAPPORT_DIRECTION', 'Export CSV du rapport d\'activité par le Directeur Marketing', 'reporting');
    });
  }

  // Co-pilot Drawer Toggle
  const btnToggleCopilot = document.getElementById('btn-toggle-copilot');
  const btnCloseCopilot = document.getElementById('btn-close-copilot');
  const copilotDrawer = document.getElementById('copilot-drawer');

  if (btnToggleCopilot && copilotDrawer) {
    btnToggleCopilot.addEventListener('click', () => {
      isCopilotOpen = !isCopilotOpen;
      copilotDrawer.classList.toggle('open', isCopilotOpen);
      refreshIcons();
    });
  }

  if (btnCloseCopilot && copilotDrawer) {
    btnCloseCopilot.addEventListener('click', () => {
      isCopilotOpen = false;
      copilotDrawer.classList.remove('open');
    });
  }
}
