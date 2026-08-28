// ==========================================================================
// FIRST TRUST SAVINGS & LOAN S.A.
// CLIENT API REST BACKEND (api.js)
// Centralise tous les appels HTTP vers les routes du backend (/api/*)
// Avec persistance et synchronisation automatique en temps réel
// ==========================================================================

import { store, addAuditLog, showToast } from './config.js';
import { analyserMessage } from './nlp.js';

export const API_BASE_URL = '';

/**
 * Helper générique d'appel API avec gestion d'erreurs et fallback
 */
async function apiFetch(endpoint, options = {}) {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      },
      ...options
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error || errData.message || `Erreur serveur HTTP ${response.status}`);
    }

    return await response.json();
  } catch (err) {
    console.warn(`[API FTSL] Appel réseau non disponible sur ${endpoint} (${err.message}) - Utilisation du moteur de secours.`);
    return null;
  }
}

// ==========================================================================
// 1. ENDPOINT CHATBOT (/api/chat)
// ==========================================================================
export async function sendChatMessageApi(messageText, idSession, clientNom, clientTelephone) {
  const payload = {
    message: messageText,
    idSession: idSession || 'SES-901',
    clientNom: clientNom || 'Visiteur',
    clientTelephone: clientTelephone || '+237 699 12 34 56'
  };

  // Tentative d'appel au backend Python / REST
  const result = await apiFetch('/api/chat', {
    method: 'POST',
    body: JSON.stringify(payload)
  });

  if (result && result.status === 'success') {
    // Synchroniser en local
    syncLocalChatAfterApi(payload, result);
    return result;
  }

  // Fallback intelligent : analyse NLP côté client
  const nlpResult = analyserMessage(messageText);
  const fallbackResponse = {
    status: 'success',
    reponse: nlpResult.reponse,
    emetteur: 'bot',
    nomEmetteur: 'Assistant Virtuel FTSL',
    intention: nlpResult.intention,
    confiance: nlpResult.scoreConfiance,
    action: nlpResult.typeAiguillage,
    suggestions: nlpResult.suggestions || [
      "Comment ouvrir un compte épargne ?",
      "Quels sont les taux de crédit ?",
      "Parler à un conseiller humain"
    ],
    idSession: payload.idSession
  };

  syncLocalChatAfterApi(payload, fallbackResponse);
  return fallbackResponse;
}

function syncLocalChatAfterApi(payload, apiResult) {
  const currentMessages = store.getMessages();
  const sessionList = store.getSessions();
  const sid = payload.idSession;
  const timeStr = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

  if (!currentMessages[sid]) currentMessages[sid] = [];

  // Vérifier si le message client est déjà présent
  const alreadyClient = currentMessages[sid].some(m => m.contenu === payload.message && m.emetteur === 'client');
  if (!alreadyClient) {
    currentMessages[sid].push({
      idMessage: `msg-${Date.now()}-clt`,
      idSession: sid,
      contenu: payload.message,
      horodatage: timeStr,
      emetteur: 'client',
      nomEmetteur: payload.clientNom
    });
  }

  // Ajouter la réponse du bot
  currentMessages[sid].push({
    idMessage: `msg-${Date.now()}-bot`,
    idSession: sid,
    contenu: apiResult.reponse,
    horodatage: timeStr,
    emetteur: 'bot',
    nomEmetteur: 'Assistant Virtuel FTSL',
    suggestions: apiResult.suggestions
  });

  store.saveMessages(currentMessages);

  // Mettre à jour la session
  let sess = sessionList.find(s => s.idSession === sid);
  if (!sess) {
    sess = {
      idSession: sid,
      clientNom: payload.clientNom,
      clientTelephone: payload.clientTelephone,
      horodatageDebut: timeStr,
      statut: apiResult.action === 'transfert_mkt' || apiResult.action === 'transfert_dsi' ? 'en_attente_agent' : 'active',
      canal: 'Web'
    };
    sessionList.unshift(sess);
  } else {
    sess.clientNom = payload.clientNom;
    sess.clientTelephone = payload.clientTelephone;
    if (apiResult.action === 'transfert_mkt' || apiResult.action === 'transfert_dsi') {
      sess.statut = 'en_attente_agent';
    }
  }
  store.saveSessions(sessionList);
}

// ==========================================================================
// 2. ENDPOINTS SESSIONS & CONVERSATIONS (/api/sessions)
// ==========================================================================
export async function fetchSessionsApi() {
  const remoteSessions = await apiFetch('/api/sessions');
  if (remoteSessions && Array.isArray(remoteSessions) && remoteSessions.length > 0) {
    store.saveSessions(remoteSessions);
    return remoteSessions;
  }
  return store.getSessions();
}

export async function fetchSessionMessagesApi(idSession) {
  const remoteMsgs = await apiFetch(`/api/sessions/${idSession}/messages`);
  if (remoteMsgs && Array.isArray(remoteMsgs)) {
    const allMsgs = store.getMessages();
    allMsgs[idSession] = remoteMsgs;
    store.saveMessages(allMsgs);
    return remoteMsgs;
  }
  const localMsgs = store.getMessages();
  return localMsgs[idSession] || [];
}

export async function agentReplyApi(idSession, contenu, nomAgent) {
  const payload = { contenu, nomAgent: nomAgent || 'Conseiller FTSL' };
  const res = await apiFetch(`/api/sessions/${idSession}/repondre`, {
    method: 'POST',
    body: JSON.stringify(payload)
  });

  // Mise à jour locale
  const allMsgs = store.getMessages();
  const timeStr = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  if (!allMsgs[idSession]) allMsgs[idSession] = [];

  allMsgs[idSession].push({
    idMessage: `msg-agent-${Date.now()}`,
    idSession,
    contenu,
    horodatage: timeStr,
    emetteur: 'employe',
    nomEmetteur: payload.nomAgent
  });
  store.saveMessages(allMsgs);

  // Mettre à jour statut session
  const sessions = store.getSessions();
  const sess = sessions.find(s => s.idSession === idSession);
  if (sess) {
    sess.statut = 'prise_en_charge';
    sess.agentEnCharge = payload.nomAgent;
    store.saveSessions(sessions);
  }

  return res || { status: 'success' };
}

// ==========================================================================
// 3. ENDPOINTS DEMANDES & TICKETS (/api/demandes)
// ==========================================================================
export async function createDemandeApi(demandeData) {
  const res = await apiFetch('/api/demandes', {
    method: 'POST',
    body: JSON.stringify(demandeData)
  });

  const ticketId = (res && res.demande && res.demande.idDemande) 
    ? res.demande.idDemande 
    : `TK-FTSL-${Date.now().toString().slice(-6)}`;

  const newTicket = {
    idDemande: ticketId,
    clientNom: demandeData.clientNom || 'Client First Trust',
    clientTelephone: demandeData.clientTelephone || '',
    clientEmail: demandeData.clientEmail || '',
    serviceSouhaite: demandeData.serviceSouhaite || 'Service Général',
    objet: demandeData.objet || 'Demande client',
    description: demandeData.description || '',
    statut: 'Nouveau',
    priorite: demandeData.priorite || 'Normale',
    dateDepot: new Date().toISOString().replace('T', ' ').substring(0, 16)
  };

  const localDemandes = store.getDemandes();
  localDemandes.unshift(newTicket);
  store.saveDemandes(localDemandes);

  addAuditLog('CREATION_TICKET', `Ticket créé ${ticketId} par ${newTicket.clientNom}`, 'tickets');
  return res || { status: 'success', demande: newTicket };
}

export async function fetchDemandesApi() {
  const remote = await apiFetch('/api/demandes');
  if (remote && Array.isArray(remote) && remote.length > 0) {
    store.saveDemandes(remote);
    return remote;
  }
  return store.getDemandes();
}

export async function updateDemandeStatutApi(idDemande, statut, note, traitePar) {
  const payload = { statut, note, traitePar };
  const res = await apiFetch(`/api/demandes/${idDemande}/statut`, {
    method: 'PUT',
    body: JSON.stringify(payload)
  });

  // Sync local
  const demandes = store.getDemandes();
  const d = demandes.find(x => x.idDemande === idDemande);
  if (d) {
    if (statut) d.statut = statut;
    if (traitePar) d.traitePar = traitePar;
    if (note) {
      d.notesInternes = `${d.notesInternes || ''}\n- [${new Date().toLocaleDateString('fr-FR')}] ${note}`.trim();
    }
    store.saveDemandes(demandes);
    addAuditLog('MODIF_TICKET', `Ticket ${idDemande} statut mis à jour en "${statut}"`, 'tickets');
  }

  return res || { status: 'success' };
}

// ==========================================================================
// 4. AUTHENTIFICATION VIA API (/api/auth/login)
// ==========================================================================
export async function loginApi(matricule, password) {
  const res = await apiFetch('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ matricule, password })
  });

  return res;
}

// ==========================================================================
// 5. GESTION DES UTILISATEURS & RÔLES (/api/users)
// ==========================================================================
export async function fetchUsersApi() {
  const remoteUsers = await apiFetch('/api/users');
  if (remoteUsers && Array.isArray(remoteUsers) && remoteUsers.length > 0) {
    store.saveUsers(remoteUsers);
    return remoteUsers;
  }
  return store.getUsers();
}

export async function createUserApi(userData) {
  const currentUser = store.getCurrentUser();
  const payload = {
    ...userData,
    creePar: currentUser ? currentUser.matricule : 'ADMIN'
  };

  const res = await apiFetch('/api/users', {
    method: 'POST',
    body: JSON.stringify(payload)
  });

  // Mise à jour locale du store
  const localUsers = store.getUsers();
  const matricule = userData.matricule || `USR-${Date.now().toString().slice(-4)}`;
  const newUser = (res && res.user) ? res.user : {
    idUtilisateur: `usr-${Date.now()}`,
    matricule: matricule,
    nom: userData.nom,
    prenom: userData.prenom,
    email: userData.email || `${userData.prenom.toLowerCase()}.${userData.nom.toLowerCase()}@firsttrust-sa.com`,
    telephone: userData.telephone || '+237 699 00 00 00',
    role: userData.role || 'agent_mkt',
    departement: userData.departement || 'Relation Clientèle',
    fonction: userData.fonction || 'Conseiller Clientèle',
    agenceRattachement: userData.agenceRattachement || 'Agence Siège Social Akwa',
    statut: 'Actif',
    dateCreation: new Date().toISOString().replace('T', ' ').substring(0, 16),
    creePar: payload.creePar
  };

  // Éviter les doublons
  const idx = localUsers.findIndex(u => u.matricule.toUpperCase() === newUser.matricule.toUpperCase());
  if (idx >= 0) {
    localUsers[idx] = newUser;
  } else {
    localUsers.unshift(newUser);
  }
  store.saveUsers(localUsers);

  addAuditLog(
    'CREATION_COLLABORATEUR',
    `Ajout de l'utilisateur ${newUser.prenom} ${newUser.nom} (${newUser.matricule}) avec rôle "${newUser.role}"`,
    'admin'
  );

  return res || { status: 'success', user: newUser };
}

export async function updateUserRoleApi(matricule, newRole, newStatus, departement, fonction) {
  const currentUser = store.getCurrentUser();
  const payload = {
    role: newRole,
    statut: newStatus,
    departement,
    fonction,
    modifiePar: currentUser ? currentUser.matricule : 'ADMIN'
  };

  const res = await apiFetch(`/api/users/${encodeURIComponent(matricule)}/role`, {
    method: 'PUT',
    body: JSON.stringify(payload)
  });

  // Mise à jour locale
  const localUsers = store.getUsers();
  const user = localUsers.find(u => (u.matricule || '').toUpperCase() === matricule.toUpperCase());
  if (user) {
    if (newRole) user.role = newRole;
    if (newStatus) user.statut = newStatus;
    if (departement) user.departement = departement;
    if (fonction) user.fonction = fonction;
    store.saveUsers(localUsers);

    addAuditLog(
      'ATTRIBUTION_ROLE',
      `Attribution du rôle "${newRole}" (statut: ${newStatus || user.statut}) à ${user.prenom} ${user.nom} (${matricule})`,
      'admin'
    );
  }

  return res || { status: 'success', user };
}

export async function deleteUserApi(matricule) {
  const res = await apiFetch(`/api/users/${encodeURIComponent(matricule)}`, {
    method: 'DELETE'
  });

  const localUsers = store.getUsers();
  const user = localUsers.find(u => (u.matricule || '').toUpperCase() === matricule.toUpperCase());
  const nomComplet = user ? `${user.prenom} ${user.nom}` : matricule;

  const filtered = localUsers.filter(u => (u.matricule || '').toUpperCase() !== matricule.toUpperCase());
  store.saveUsers(filtered);

  addAuditLog('SUPPRESSION_COLLABORATEUR', `Suppression du compte de ${nomComplet} (${matricule})`, 'admin');

  return res || { status: 'success' };
}

// ==========================================================================
// 6. GESTION DES CONSEILLERS MARKETING (Table employes_mkt / PostgreSQL)
// ==========================================================================
export async function createEmployeMktApi(employeData) {
  const res = await apiFetch('/api/employes-mkt', {
    method: 'POST',
    body: JSON.stringify(employeData)
  });

  // Synchronise aussi dans les utilisateurs
  return await createUserApi({
    ...employeData,
    role: employeData.role || 'agent_mkt',
    departement: employeData.departement || 'Relation Clientèle',
    fonction: employeData.fonction || 'Conseiller Commercial'
  });
}

export async function fetchEmployesMktApi() {
  const remote = await apiFetch('/api/employes-mkt');
  return remote || store.getUsers().filter(u => u.role === 'agent_mkt' || u.role === 'directeur_mkt');
}

// ==========================================================================
// 7. GESTION DES COLLABORATEURS DSI (Table service_dsi / PostgreSQL)
// ==========================================================================
export async function createServiceDsiApi(dsiData) {
  const res = await apiFetch('/api/service-dsi', {
    method: 'POST',
    body: JSON.stringify(dsiData)
  });

  // Synchronise aussi dans les utilisateurs
  return await createUserApi({
    ...dsiData,
    role: dsiData.role || 'super_admin_dsi',
    departement: dsiData.specialite || dsiData.departement || 'DSI & Sécurité',
    fonction: dsiData.nom || dsiData.fonction || 'Service DSI & Supervision'
  });
}

export async function fetchServiceDsiApi() {
  const remote = await apiFetch('/api/service-dsi');
  return remote || store.getUsers().filter(u => ['super_admin_dsi', 'admin_dsi', 'employe_dsi'].includes(u.role));
}


