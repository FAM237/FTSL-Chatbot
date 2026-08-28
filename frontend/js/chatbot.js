// ==========================================================================
// FIRST TRUST SAVINGS & LOAN S.A.
// SERVICE CLIENT & ASSISTANT VIRTUEL (chatbot.js)
// Utilisé exclusivement par index.html
// ==========================================================================

import { 
  store, 
  showToast, 
  addAuditLog, 
  escapeHtml, 
  APP_CONFIG 
} from './config.js';

import { CLIENT_SUGGESTION_TOPICS } from './data.js';
import { refreshIcons } from './icons.js';
import { sendChatMessageApi, createDemandeApi } from './api.js';

// State local pour la page client
const clientState = {
  sessionId: store.getActiveSessionId() || 'SES-901',
  clientNom: localStorage.getItem('ftsl_client_nom') || '',
  clientTel: localStorage.getItem('ftsl_client_tel') || '',
  selectedTopic: 'all',
  selectedAgencyCity: 'all',
  isTyping: false
};

// ==========================================================================
// INITIALISATION DE LA PAGE SERVICE CLIENT
// ==========================================================================
export function initClientApp() {
  syncClientIdentityUI();
  renderClientChatMessages();
  renderCategorizedSuggestions();
  renderAgencyLocator();
  setupClientEventListeners();
  
  // Écouter les changements dans le stockage (synchronisation multi-onglets en direct)
  window.addEventListener('storage', (e) => {
    if (e.key === 'ftsl_messages' || e.key === 'ftsl_sessions') {
      renderClientChatMessages();
    }
  });

  // Rafraîchissement périodique
  setInterval(() => {
    renderClientChatMessages(false);
  }, 2500);

  refreshIcons();
}

/**
 * Synchronise les champs d'identification du client dans l'interface
 */
export function syncClientIdentityUI() {
  const nomInput = document.getElementById('chat-client-nom');
  const telInput = document.getElementById('chat-client-tel');
  const ticketNomInput = document.getElementById('ticket-client-nom');
  const ticketTelInput = document.getElementById('ticket-client-tel');

  if (nomInput) nomInput.value = clientState.clientNom;
  if (telInput) telInput.value = clientState.clientTel;
  if (ticketNomInput && !ticketNomInput.value) ticketNomInput.value = clientState.clientNom;
  if (ticketTelInput && !ticketTelInput.value) ticketTelInput.value = clientState.clientTel;

  const sessions = store.getSessions();
  const currentSess = sessions.find(s => s.idSession === clientState.sessionId);
  if (currentSess && (currentSess.clientNom !== clientState.clientNom || currentSess.clientTelephone !== clientState.clientTel)) {
    currentSess.clientNom = clientState.clientNom;
    currentSess.clientTelephone = clientState.clientTel;
    store.saveSessions(sessions);
  }
}

/**
 * Enregistre et propage l'identité du client (Nom complet & Téléphone)
 */
export function saveClientIdentity(nom, tel, showFeedback = true) {
  const cleanNom = (nom || '').trim() || 'Client First Trust';
  const cleanTel = (tel || '').trim() || '+237 6XX XX XX XX';

  clientState.clientNom = cleanNom;
  clientState.clientTel = cleanTel;

  localStorage.setItem('ftsl_client_nom', cleanNom);
  localStorage.setItem('ftsl_client_tel', cleanTel);

  const sessions = store.getSessions();
  const currentSess = sessions.find(s => s.idSession === clientState.sessionId);
  if (currentSess) {
    currentSess.clientNom = cleanNom;
    currentSess.clientTelephone = cleanTel;
    store.saveSessions(sessions);
  }

  const ticketNomInput = document.getElementById('ticket-client-nom');
  const ticketTelInput = document.getElementById('ticket-client-tel');
  if (ticketNomInput) ticketNomInput.value = cleanNom;
  if (ticketTelInput) ticketTelInput.value = cleanTel;

  const saveBtn = document.getElementById('btn-save-client-id');
  const saveBtnText = document.getElementById('btn-save-client-id-text');
  if (saveBtn && saveBtnText) {
    saveBtn.classList.add('saved');
    saveBtnText.textContent = 'Enregistré ✓';
    setTimeout(() => {
      saveBtn.classList.remove('saved');
      saveBtnText.textContent = 'Enregistrer';
    }, 2000);
  }

  if (showFeedback) {
    showToast(`Identité enregistrée : ${cleanNom} (${cleanTel})`, 'success');
  }
}

// ==========================================================================
// RENDU DES MESSAGES DU CHATBOT CLIENT
// ==========================================================================
export function renderClientChatMessages(autoScroll = true) {
  const container = document.getElementById('client-chat-messages');
  if (!container) return;

  const badge = document.getElementById('chat-session-badge');
  if (badge) badge.textContent = clientState.sessionId;

  const messagesMap = store.getMessages();
  let msgs = messagesMap[clientState.sessionId] || [];

  // Si la session est vierge, créer le message d'accueil institutionnel First Trust
  if (msgs.length === 0) {
    msgs = [
      {
        idMessage: 'm-welcome-ftsl',
        idSession: clientState.sessionId,
        contenu: `Bonjour **${clientState.clientNom}** ! Je suis l'**Assistant Virtuel officiel de First Trust Savings & Loan**.\n\nEn quoi puis-je vous accompagner aujourd'hui concernant vos **comptes d'épargne (taux 3,75% net)**, nos **Dépôts à Terme (DAT)**, nos **crédits & financements** ou nos **services de transfert d'argent (Western Union, Ria, MoneyGram, OM/MoMo)** ?`,
        horodatage: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        emetteur: 'bot',
        nomEmetteur: 'Assistant Virtuel FTSL'
      }
    ];
    messagesMap[clientState.sessionId] = msgs;
    store.saveMessages(messagesMap);
  }

  // Génération du HTML des messages
  let html = '';
  msgs.forEach((m) => {
    const isClient = m.emetteur === 'client';
    const isHumanAgent = m.emetteur === 'employe';
    const isBot = m.emetteur === 'bot';

    let bubbleClass = 'msg-bubble-bot';
    let avatarIcon = 'bot';
    let avatarBg = '#eff6ff';
    let senderName = m.nomEmetteur || 'Assistant FTSL';

    if (isClient) {
      bubbleClass = 'msg-bubble-client';
      avatarIcon = 'user';
      avatarBg = '#e0e7ff';
      senderName = clientState.clientNom;
    } else if (isHumanAgent) {
      bubbleClass = 'msg-bubble-agent';
      avatarIcon = 'headphones';
      avatarBg = '#fef3c7';
      senderName = m.nomEmetteur ? `${m.nomEmetteur} (Conseiller)` : 'Conseiller Relation Client';
    }

    // Formatage Markdown riche & lisible
    let formattedText = escapeHtml(m.contenu)
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

    // Mise en forme intelligente des puces et listes
    const rawLines = formattedText.split('\n');
    let inList = false;
    let processedLines = [];

    for (let line of rawLines) {
      const trimmed = line.trim();
      if (trimmed.startsWith('•') || trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        if (!inList) {
          processedLines.push('<ul class="chat-text-list">');
          inList = true;
        }
        const itemBody = trimmed.replace(/^[•\-\*]\s*/, '');
        processedLines.push(`<li>${itemBody}</li>`);
      } else {
        if (inList) {
          processedLines.push('</ul>');
          inList = false;
        }
        processedLines.push(line);
      }
    }
    if (inList) {
      processedLines.push('</ul>');
    }

    let contentHtml = processedLines.join('\n')
      .replace(/(?:\r\n|\r|\n)/g, '<br>')
      .replace(/<ul class="chat-text-list"><br>/g, '<ul class="chat-text-list">')
      .replace(/<\/li><br>/g, '</li>')
      .replace(/<\/ul><br>/g, '</ul>');

    html += `
      <div class="chat-message-row ${isClient ? 'row-client' : 'row-other'}">
        ${!isClient ? `
          <div class="chat-avatar" style="background: ${avatarBg};">
            <i data-lucide="${avatarIcon}" class="icon-sm" style="color: ${isHumanAgent ? '#b45309' : 'var(--primary)'};"></i>
          </div>
        ` : ''}
        <div class="chat-bubble ${bubbleClass}">
          <div class="chat-meta">
            <span class="chat-sender-name">${escapeHtml(senderName)}</span>
            <span class="chat-timestamp">${escapeHtml(m.horodatage || '')}</span>
          </div>
          <div class="chat-text">${contentHtml}</div>
        </div>
        ${isClient ? `
          <div class="chat-avatar" style="background: ${avatarBg};">
            <i data-lucide="${avatarIcon}" class="icon-sm" style="color: var(--primary);"></i>
          </div>
        ` : ''}
      </div>
    `;
  });

  // Indicateur de frappe de l'assistant
  if (clientState.isTyping) {
    html += `
      <div class="chat-message-row row-other">
        <div class="chat-avatar" style="background: #eff6ff;">
          <i data-lucide="bot" class="icon-sm" style="color: var(--primary);"></i>
        </div>
        <div class="chat-bubble msg-bubble-bot typing-indicator-bubble">
          <span class="typing-dot"></span>
          <span class="typing-dot"></span>
          <span class="typing-dot"></span>
        </div>
      </div>
    `;
  }

  container.innerHTML = html;
  if (autoScroll) {
    container.scrollTop = container.scrollHeight;
  }
  refreshIcons();
}

// ==========================================================================
// RENDU DES CATÉGORIES & QUESTIONS SUGGÉRÉES DU CLIENT
// ==========================================================================
export function renderCategorizedSuggestions() {
  const catNav = document.getElementById('questions-category-nav');
  const gridContainer = document.getElementById('client-questions-grid');
  if (!catNav || !gridContainer) return;

  catNav.innerHTML = '';
  gridContainer.innerHTML = '';

  // 1. Bouton "Toutes les catégories"
  const allBtn = document.createElement('button');
  allBtn.type = 'button';
  allBtn.className = `cat-filter-btn ${clientState.selectedTopic === 'all' ? 'active' : ''}`;
  allBtn.innerHTML = `<i data-lucide="layers" class="icon-xs"></i> <span>Toutes les rubriques</span>`;
  allBtn.addEventListener('click', () => {
    clientState.selectedTopic = 'all';
    renderCategorizedSuggestions();
  });
  catNav.appendChild(allBtn);

  // 2. Boutons par catégorie (Épargne, Crédit, Transferts, Digital, Agences)
  CLIENT_SUGGESTION_TOPICS.forEach(topic => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `cat-filter-btn ${clientState.selectedTopic === topic.id ? 'active' : ''}`;
    btn.innerHTML = `<i data-lucide="${topic.icone || 'help-circle'}" class="icon-xs"></i> <span>${escapeHtml(topic.titre)}</span>`;
    btn.addEventListener('click', () => {
      clientState.selectedTopic = topic.id;
      renderCategorizedSuggestions();
    });
    catNav.appendChild(btn);
  });

  // Collecter les questions filtrées
  const questionsToDisplay = [];
  CLIENT_SUGGESTION_TOPICS.forEach(topic => {
    if (clientState.selectedTopic === 'all' || clientState.selectedTopic === topic.id) {
      topic.questions.forEach(q => {
        if (!questionsToDisplay.some(x => x.question === q)) {
          questionsToDisplay.push({
            question: q,
            titre: q,
            cat: topic.titre,
            icon: topic.icone || 'help-circle'
          });
        }
      });
    }
  });

  // Rendu des cartes de questions interactives
  questionsToDisplay.forEach(item => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'question-chip-card';
    card.innerHTML = `
      <div style="display: flex; align-items: center; gap: 8px; text-align: left;">
        <i data-lucide="${item.icon}" class="icon-xs" style="color: var(--primary); flex-shrink: 0;"></i>
        <span>${escapeHtml(item.titre)}</span>
      </div>
      <i data-lucide="corner-down-right" class="icon-xs" style="color: var(--slate-400); flex-shrink: 0;"></i>
    `;
    card.addEventListener('click', () => {
      handleClientSend(item.question);
    });
    gridContainer.appendChild(card);
  });

  // 3. Puces dynamiques au-dessus du champ de saisie du chat
  renderQuickChips([
    "Comment ouvrir un compte d’épargne ?",
    "Quels sont les taux de rémunération de l’épargne et des DAT ?",
    "Quels sont les types de crédits et prêts proposés ?",
    "Quels sont les services de transfert d'argent disponibles ?",
    "Comment fonctionne la collecte journalière d'épargne ?",
    "Où se trouvent les agences First Trust ?"
  ]);

  refreshIcons();
}

export function renderQuickChips(chips) {
  const container = document.getElementById('chat-suggestions-chips');
  if (!container) return;
  container.innerHTML = '';

  const list = chips && chips.length > 0 ? chips : [
    "Comment ouvrir un compte d’épargne ?",
    "Quels sont les taux de crédit ?",
    "Comment fonctionne la collecte journalière ?",
    "Trouver une agence First Trust"
  ];
  
  list.forEach(chipText => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip-btn';
    chip.innerHTML = `<i data-lucide="sparkles" class="icon-xs" style="color: var(--primary);"></i> <span>${escapeHtml(chipText)}</span>`;
    chip.addEventListener('click', () => {
      handleClientSend(chipText);
    });
    container.appendChild(chip);
  });

  refreshIcons();
}

// ==========================================================================
// ENVOI DE MESSAGE PAR LE CLIENT & TRAITEMENT VIA BACKEND API REST
// ==========================================================================
export async function handleClientSend(text) {
  const cleanText = text ? text.trim() : '';
  if (!cleanText) return;

  const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const messagesMap = store.getMessages();
  if (!messagesMap[clientState.sessionId]) {
    messagesMap[clientState.sessionId] = [];
  }

  // 1. Enregistrement message client immédiat en UI
  const clientMsg = {
    idMessage: `m-${Date.now()}`,
    idSession: clientState.sessionId,
    contenu: cleanText,
    horodatage: now,
    emetteur: 'client',
    nomEmetteur: clientState.clientNom
  };
  messagesMap[clientState.sessionId].push(clientMsg);
  store.saveMessages(messagesMap);
  
  clientState.isTyping = true;
  renderClientChatMessages();

  try {
    // 2. Appel vers le backend Flask / REST API
    const apiResult = await sendChatMessageApi(
      cleanText,
      clientState.sessionId,
      clientState.clientNom,
      clientState.clientTel
    );

    clientState.isTyping = false;

    if (apiResult && (apiResult.action === 'transfert_dsi' || apiResult.action === 'transfert_mkt')) {
      addAuditLog('Escalade Détectée (NLP)', `Requête: "${cleanText}" -> Action: ${apiResult.action}`, 'session_transfer');
    }

    renderClientChatMessages();
    if (apiResult && apiResult.suggestions && apiResult.suggestions.length > 0) {
      renderQuickChips(apiResult.suggestions);
    }
  } catch (err) {
    clientState.isTyping = false;
    renderClientChatMessages();
  }
}

// ==========================================================================
// ANNUAIRE DES AGENCES FIRST TRUST (100% Réel - Sans mention de GAB)
// ==========================================================================
export function renderAgencyLocator() {
  const tbody = document.getElementById('client-agencies-tbody');
  const filterSelect = document.getElementById('client-filter-city');
  if (!tbody) return;

  const agences = store.getAgences();
  
  if (filterSelect && filterSelect.options.length <= 1) {
    const cities = [...new Set(agences.map(a => a.ville))];
    cities.forEach(city => {
      const opt = document.createElement('option');
      opt.value = city;
      opt.textContent = city;
      filterSelect.appendChild(opt);
    });
    filterSelect.addEventListener('change', (e) => {
      clientState.selectedAgencyCity = e.target.value;
      renderAgencyLocator();
    });
  }

  tbody.innerHTML = '';
  const filtered = clientState.selectedAgencyCity === 'all' 
    ? agences 
    : agences.filter(a => a.ville === clientState.selectedAgencyCity);

  filtered.forEach(ag => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${escapeHtml(ag.nom)}</strong></td>
      <td><span class="badge" style="background:#eff6ff; color:var(--primary); font-weight:700;">${escapeHtml(ag.ville)}</span></td>
      <td>${escapeHtml(ag.adresse)}</td>
      <td><span style="font-size:11.5px; color:#15803d; font-weight:600;"><i data-lucide="check-circle" class="icon-xs"></i> Ouvert 6j/7 (Caisse & Transferts)</span></td>
      <td>${escapeHtml(ag.telephone)}</td>
      <td>
        <button class="btn btn-secondary btn-sm btn-ask-agency" data-nom="${escapeHtml(ag.nom)}">
          <i data-lucide="message-square" class="icon-xs"></i>
          <span>Poser question</span>
        </button>
      </td>
    `;
    tr.querySelector('.btn-ask-agency')?.addEventListener('click', () => {
      handleClientSend(`Quels sont les services et horaires de l'${ag.nom} à ${ag.ville} ?`);
    });
    tbody.appendChild(tr);
  });

  refreshIcons();
}

// ==========================================================================
// GESTION DES ÉVÉNEMENTS
// ==========================================================================
function setupClientEventListeners() {
  const clientNomInput = document.getElementById('chat-client-nom');
  const clientTelInput = document.getElementById('chat-client-tel');
  const btnSaveId = document.getElementById('btn-save-client-id');

  if (clientNomInput) {
    clientNomInput.value = clientState.clientNom;
    clientNomInput.addEventListener('change', () => {
      saveClientIdentity(clientNomInput.value, clientTelInput ? clientTelInput.value : clientState.clientTel, false);
    });
  }

  if (clientTelInput) {
    clientTelInput.value = clientState.clientTel;
    clientTelInput.addEventListener('change', () => {
      saveClientIdentity(clientNomInput ? clientNomInput.value : clientState.clientNom, clientTelInput.value, false);
    });
  }

  if (btnSaveId) {
    btnSaveId.addEventListener('click', () => {
      const nom = clientNomInput ? clientNomInput.value : clientState.clientNom;
      const tel = clientTelInput ? clientTelInput.value : clientState.clientTel;
      saveClientIdentity(nom, tel, true);
    });
  }

  // Bouton Réinitialiser la conversation
  const btnReset = document.getElementById('btn-reset-client-chat');
  if (btnReset) {
    btnReset.addEventListener('click', () => {
      const messagesMap = store.getMessages();
      messagesMap[clientState.sessionId] = [
        {
          idMessage: `m-${Date.now()}`,
          idSession: clientState.sessionId,
          contenu: `Bonjour **${clientState.clientNom}** ! Je suis l'**Assistant Virtuel officiel First Trust**.\nComment puis-je vous accompagner aujourd'hui concernant vos comptes d'épargne, crédits ou agences ?`,
          horodatage: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          emetteur: 'bot',
          nomEmetteur: 'Assistant First Trust'
        }
      ];
      store.saveMessages(messagesMap);
      renderClientChatMessages();
      showToast('Discussion réinitialisée.', 'info');
    });
  }

  // Formulaire d'envoi du chat
  const chatForm = document.getElementById('client-chat-form');
  const chatInput = document.getElementById('client-chat-input');
  if (chatForm && chatInput) {
    chatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = chatInput.value.trim();
      if (val) {
        handleClientSend(val);
        chatInput.value = '';
      }
    });
  }

  // Bouton demande conseiller humain
  const btnHuman = document.getElementById('btn-request-human');
  if (btnHuman) {
    btnHuman.addEventListener('click', () => {
      const sessions = store.getSessions();
      const session = sessions.find(s => s.idSession === clientState.sessionId);
      if (session) {
        session.statut = 'en_attente_agent';
        store.saveSessions(sessions);
      }
      addAuditLog('Demande Conseiller Humain', `Le client ${clientState.clientNom} a sollicité un conseiller en direct`, 'session_transfer');
      showToast('Votre demande a été transmise à nos conseillers clientèle en agence.', 'success');
      handleClientSend("Je souhaite échanger directement avec un conseiller clientèle.");
    });
  }

  // Bouton création de ticket / Demande en ligne
  const ticketForm = document.getElementById('form-client-ticket');
  if (ticketForm) {
    ticketForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nom = document.getElementById('ticket-client-nom')?.value || clientState.clientNom;
      const tel = document.getElementById('ticket-client-tel')?.value || '';
      const email = document.getElementById('ticket-client-email')?.value || '';
      const service = document.getElementById('ticket-service')?.value || 'Épargne & Placements';
      const objet = document.getElementById('ticket-objet')?.value || 'Demande client';
      const description = document.getElementById('ticket-description')?.value || '';
      const priorite = document.getElementById('ticket-priorite')?.value || 'Normale';

      const res = await createDemandeApi({
        clientNom: nom,
        clientTelephone: tel,
        clientEmail: email,
        serviceSouhaite: service,
        objet: objet,
        description: description,
        priorite: priorite
      });

      const ticketId = (res && res.demande && res.demande.idDemande) || `TK-FTSL-${Date.now().toString().slice(-6)}`;
      showToast(`Votre demande a été enregistrée avec succès sous la référence ${ticketId} !`, 'success');
      
      ticketForm.reset();
      handleClientSend(`J'ai déposé une demande enregistrée sous la référence ${ticketId} concernant : "${objet}".`);
    });
  }
}

// Lancement automatique si sur index.html
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    initClientApp();
  });
} else {
  initClientApp();
}

