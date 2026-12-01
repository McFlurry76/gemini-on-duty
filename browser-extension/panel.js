import { TRANSLATIONS } from './i18n.js';
import { PROMPTS, SKILL_MD_CONTENT } from './prompts.js';

const state = {
  lang: 'en',
  autoInject: true,
  alwaysAllow: false,
  token: '',
  theme: 'light',
  pendingRequest: null,
  lastGeminiReplyText: '',
  historyItems: [],
};

const els = {
  root: document.documentElement,
  connectionBadge: document.getElementById('connection-badge'),
  geminiBadge: document.getElementById('gemini-badge'),
  langToggle: document.getElementById('lang-toggle'),
  themeToggle: document.getElementById('theme-toggle'),
  settingsToggle: document.getElementById('settings-toggle'),
  settingsPanel: document.getElementById('settings-panel'),
  pairingForm: document.getElementById('pairing-form'),
  tokenInput: document.getElementById('token-input'),
  toggleTokenVisibility: document.getElementById('toggle-token-visibility'),
  settingsFeedback: document.getElementById('settings-feedback'),
  autoInjectToggle: document.getElementById('auto-inject-toggle'),
  installSkillBtn: document.getElementById('install-skill-btn'),
  downloadSkillBtn: document.getElementById('download-skill-btn'),
  copyGemBtn: document.getElementById('copy-gem-btn'),
  sendOpeningBtn: document.getElementById('send-opening-btn'),
  sendReminderBtn: document.getElementById('send-reminder-btn'),
  copyOpeningBtn: document.getElementById('copy-opening-btn'),
  copyFeedback: document.getElementById('copy-feedback'),
  simMenuToggle: document.getElementById('sim-menu-toggle'),
  simDrawer: document.getElementById('sim-drawer'),
  alwaysAllowToggle: document.getElementById('always-allow-toggle'),
  alwaysAllowNote: document.getElementById('always-allow-note'),
  approvalEmpty: document.getElementById('approval-empty'),
  approvalLoading: document.getElementById('approval-loading'),
  approvalError: document.getElementById('approval-error'),
  approvalErrorMessage: document.getElementById('approval-error-message'),
  clearErrorBtn: document.getElementById('clear-error-btn'),
  approvalCard: document.getElementById('approval-card'),
  riskBadge: document.getElementById('risk-badge'),
  actionLabel: document.getElementById('action-label'),
  approvalSummary: document.getElementById('approval-summary'),
  approvalTarget: document.getElementById('approval-target'),
  approveBtn: document.getElementById('approve-btn'),
  alwaysAllowBtn: document.getElementById('always-allow-btn'),
  rejectBtn: document.getElementById('reject-btn'),
  resultBox: document.getElementById('result-box'),
  resultDeliveryNote: document.getElementById('result-delivery-note'),
  resultOutput: document.getElementById('result-output'),
  resendResultBtn: document.getElementById('resend-result-btn'),
  copyResultBtn: document.getElementById('copy-result-btn'),
  refreshHistoryBtn: document.getElementById('refresh-history-btn'),
  historyLoading: document.getElementById('history-loading'),
  historyError: document.getElementById('history-error'),
  historyErrorMessage: document.getElementById('history-error-message'),
  historyEmpty: document.getElementById('history-empty'),
  historyList: document.getElementById('history-list'),
};

const isExtensionContext = typeof chrome !== 'undefined' && Boolean(chrome.runtime?.id);

function t() {
  return TRANSLATIONS[state.lang] || TRANSLATIONS.en;
}

function getPrompts() {
  return PROMPTS[state.lang] || PROMPTS.en;
}

function getSimulation(key) {
  const dict = t();
  const map = {
    desktop: {
      aksi: 'lihat_folder',
      ringkasan: dict.simDesktopSummary,
      risiko: 'rendah',
      isSimulation: true,
      data: { lokasi: 'Desktop' },
    },
    windows_lock: {
      aksi: 'tulis_file',
      ringkasan: dict.simWinLockSummary,
      risiko: 'sedang',
      isSimulation: true,
      data: { lokasi: 'C:\\Windows\\uji-kunci.txt', isi: 'Safety test' },
    },
    command: {
      aksi: 'jalankan_perintah',
      ringkasan: dict.simCommandSummary,
      risiko: 'tinggi',
      isSimulation: true,
      data: {
        perintah: "Get-Date -Format 'yyyy-MM-dd HH:mm:ss'",
        alasan: dict.simCommandReason,
      },
    },
  };
  return map[key] || null;
}

async function storageGet(keys) {
  if (isExtensionContext && chrome.storage?.local) {
    return chrome.storage.local.get(keys);
  }
  const out = {};
  for (const key of keys) {
    const val = localStorage.getItem(`gemini_pc_${key}`);
    if (val !== null) out[key] = val;
  }
  return out;
}

async function storageSet(values) {
  if (isExtensionContext && chrome.storage?.local) {
    return chrome.storage.local.set(values);
  }
  for (const [k, v] of Object.entries(values)) {
    localStorage.setItem(`gemini_pc_${k}`, v);
  }
}

async function callBridge(path, method = 'GET', body = undefined) {
  if (isExtensionContext) {
    const res = await chrome.runtime.sendMessage({
      type: 'BRIDGE_REQUEST',
      payload: { path, method, body, token: state.token },
    });
    if (!res) throw new Error('No response from browser service.');
    if (!res.ok) throw new Error(res.data?.error || res.error || 'Windows request failed.');
    return res.data;
  }

  const headers = {};
  if (state.token) headers['X-Bridge-Token'] = state.token;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  try {
    const response = await fetch(`http://127.0.0.1:38471${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data?.error || `Failed to reach Windows program (${response.status}).`);
    }
    return data;
  } catch (err) {
    if (err instanceof TypeError || /fetch|network/i.test(err?.message || '')) {
      throw new Error(t().historyOffline);
    }
    throw err;
  }
}

async function sendToGeminiTab(text) {
  if (!isExtensionContext) {
    return {
      ok: false,
      error: t().previewNoExtension,
    };
  }
  return chrome.runtime.sendMessage({
    type: 'SEND_TO_GEMINI_TAB',
    text,
    autoSend: true,
  });
}

async function clearStoredPendingAction() {
  if (!isExtensionContext) return;
  await chrome.runtime.sendMessage({ type: 'CLEAR_PENDING_ACTION' }).catch(() => {});
}

function applyTheme(theme) {
  state.theme = theme === 'dark' ? 'dark' : 'light';
  els.root.setAttribute('data-theme', state.theme);
  const dict = t();
  els.themeToggle.textContent = state.theme === 'dark' ? dict.themeLight : dict.themeDark;
}

function applyLanguage(lang) {
  state.lang = lang === 'id' ? 'id' : 'en';
  const dict = t();

  els.root.lang = state.lang;
  document.title = dict.pageTitle;
  els.langToggle.textContent = dict.langToggle;
  els.themeToggle.textContent = state.theme === 'dark' ? dict.themeLight : dict.themeDark;
  els.tokenInput.placeholder = dict.tokenPlaceholder;
  els.toggleTokenVisibility.textContent =
    els.tokenInput.type === 'password' ? dict.showToken : dict.hideToken;

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (typeof dict[key] === 'string') {
      el.textContent = dict[key];
    }
  });

  document.querySelectorAll('[data-i18n-html]').forEach((el) => {
    const key = el.getAttribute('data-i18n-html');
    if (typeof dict[key] === 'string') {
      el.innerHTML = dict[key];
    }
  });

  if (state.pendingRequest) {
    renderPendingRequest(state.pendingRequest);
  }
  if (state.historyItems.length > 0) {
    renderHistory(state.historyItems);
  }
}

function setStatusBadge(el, online, note) {
  el.className = `status-pill ${online ? 'status-online' : 'status-offline'}`;
  el.textContent = note;
}

function formatTargetDetails(req) {
  const d = req.data || {};
  if (req.aksi === 'lihat_folder' || req.aksi === 'baca_file') {
    return d.lokasi || '-';
  }
  if (req.aksi === 'tulis_file') {
    const preview = (d.isi || '').slice(0, 140);
    return `Location: ${d.lokasi || '-'}\nPreview: ${preview}${(d.isi || '').length > 140 ? '...' : ''}`;
  }
  if (req.aksi === 'buka_aplikasi') {
    return d.target || '-';
  }
  if (req.aksi === 'jalankan_perintah') {
    return `Command: ${d.perintah || '-'}\nReason: ${d.alasan || '-'}`;
  }
  return JSON.stringify(d, null, 2);
}

function showApprovalState(view) {
  els.approvalEmpty.hidden = view !== 'empty';
  els.approvalLoading.hidden = view !== 'loading';
  els.approvalError.hidden = view !== 'error';
  els.approvalCard.hidden = view !== 'card';
}

function renderPendingRequest(req) {
  state.pendingRequest = req;
  if (!req) {
    showApprovalState('empty');
    return;
  }

  const dict = t();
  const risk = dict.risks[req.risiko] ? req.risiko : 'sedang';
  els.riskBadge.className = `risk-badge risk-${risk}`;
  els.riskBadge.textContent = dict.risks[risk];
  els.actionLabel.textContent = dict.actions[req.aksi] || req.aksi;
  els.approvalSummary.textContent = req.ringkasan || dict.actionDefaultSummary;
  els.approvalTarget.textContent = formatTargetDetails(req);
  showApprovalState('card');
}

function formatTime(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const locale = state.lang === 'id' ? 'id-ID' : 'en-US';
  return d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
}

function renderHistory(items) {
  state.historyItems = items || [];
  els.historyLoading.hidden = true;
  els.historyError.hidden = true;

  if (!items || items.length === 0) {
    els.historyList.hidden = true;
    els.historyEmpty.hidden = false;
    return;
  }

  const dict = t();
  els.historyEmpty.hidden = true;
  els.historyList.hidden = false;
  els.historyList.innerHTML = '';

  for (const item of items.slice(0, 15)) {
    const li = document.createElement('li');
    li.className = 'history-item';

    const head = document.createElement('div');
    head.className = 'history-item-head';

    const title = document.createElement('strong');
    title.textContent = dict.actions[item.aksi] || item.aksi;

    const status = document.createElement('span');
    const st = item.status === 'berhasil' || item.status === 'ditolak' ? item.status : 'gagal';
    status.className = `history-status status-${st}`;
    status.textContent =
      st === 'berhasil' ? dict.historyStatusOk : st === 'ditolak' ? dict.historyStatusRejected : dict.historyStatusFailed;

    const time = document.createElement('span');
    time.className = 'history-time';
    time.textContent = formatTime(item.waktu);

    const rightGroup = document.createElement('div');
    rightGroup.style.display = 'flex';
    rightGroup.style.alignItems = 'center';
    rightGroup.style.gap = '8px';
    rightGroup.append(status, time);

    head.append(title, rightGroup);

    const summary = document.createElement('p');
    summary.className = 'history-summary';
    summary.textContent = item.ringkasan || item.hasilRingkas || '-';

    li.append(head, summary);
    els.historyList.appendChild(li);
  }
}

async function checkGeminiTabConnection() {
  const dict = t();
  if (!isExtensionContext) {
    setStatusBadge(els.geminiBadge, false, dict.geminiPreview);
    return;
  }
  try {
    const res = await chrome.runtime.sendMessage({ type: 'CHECK_GEMINI_TAB' });
    if (res?.connected) {
      setStatusBadge(els.geminiBadge, true, dict.geminiReady);
    } else {
      setStatusBadge(els.geminiBadge, false, res?.reason || dict.geminiOpenPrompt);
    }
  } catch {
    setStatusBadge(els.geminiBadge, false, dict.geminiNotReady);
  }
}

async function checkConnectionAndLoadHistory() {
  const dict = t();
  await checkGeminiTabConnection();

  try {
    await callBridge('/status', 'GET');
    if (!state.token) {
      setStatusBadge(els.connectionBadge, false, dict.connNeedToken);
      els.historyLoading.hidden = true;
      els.historyEmpty.hidden = true;
      els.historyError.hidden = false;
      els.historyErrorMessage.textContent = dict.historyNeedToken;
      return;
    }

    els.historyLoading.hidden = false;
    els.historyError.hidden = true;
    const historyData = await callBridge('/history', 'GET');
    setStatusBadge(els.connectionBadge, true, dict.connOnline);
    renderHistory(historyData.items || []);
  } catch (err) {
    setStatusBadge(els.connectionBadge, false, dict.connOffline);
    els.historyLoading.hidden = true;
    els.historyList.hidden = true;
    els.historyEmpty.hidden = true;
    els.historyError.hidden = false;
    els.historyErrorMessage.textContent = err.message || dict.historyOffline;
  }
}

async function copyText(text, label, targetFeedbackEl = els.copyFeedback) {
  const dict = t();
  try {
    await navigator.clipboard.writeText(text);
    targetFeedbackEl.className = 'feedback-text';
    targetFeedbackEl.textContent = dict.copiedLabel(label);
  } catch {
    targetFeedbackEl.className = 'feedback-text is-error';
    targetFeedbackEl.textContent = dict.copyError;
  }
}

async function handleSendPromptToGemini(promptText, label) {
  const dict = t();
  els.copyFeedback.className = 'feedback-text';
  els.copyFeedback.textContent = dict.sendingPrompt(label);

  const res = await sendToGeminiTab(promptText);
  if (res?.ok && res.sent) {
    els.copyFeedback.className = 'feedback-text';
    els.copyFeedback.textContent = dict.sentPrompt(label);
    return;
  }

  if (res?.ok && res.warning) {
    els.copyFeedback.className = 'feedback-text';
    els.copyFeedback.textContent = res.warning;
    return;
  }

  await copyText(promptText, label);
  if (res?.error) {
    els.copyFeedback.className = 'feedback-text is-error';
    els.copyFeedback.textContent = dict.sentFallbackCopy(res.error);
  }
}

async function deliverReplyToGemini(replyText) {
  const dict = t();
  state.lastGeminiReplyText = replyText;
  const res = await sendToGeminiTab(replyText);

  if (res?.ok && res.sent) {
    els.resultDeliveryNote.className = 'feedback-text';
    els.resultDeliveryNote.textContent = dict.resultSentAuto;
    return;
  }

  if (res?.ok && res.warning) {
    els.resultDeliveryNote.className = 'feedback-text';
    els.resultDeliveryNote.textContent = res.warning;
    return;
  }

  els.resultDeliveryNote.className = 'feedback-text is-error';
  els.resultDeliveryNote.textContent = res?.error || dict.resultNotSentAuto;
}

function bindEvents() {
  els.langToggle.addEventListener('click', async () => {
    const next = state.lang === 'en' ? 'id' : 'en';
    applyLanguage(next);
    await storageSet({ lang: next });
    await checkConnectionAndLoadHistory();
  });

  els.themeToggle.addEventListener('click', async () => {
    const next = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    await storageSet({ theme: next });
  });

  els.settingsToggle.addEventListener('click', () => {
    const isHidden = els.settingsPanel.hidden;
    els.settingsPanel.hidden = !isHidden;
    els.settingsToggle.setAttribute('aria-expanded', String(isHidden));
    if (isHidden && !els.tokenInput.value.trim()) {
      els.tokenInput.focus();
    }
  });

  els.toggleTokenVisibility.addEventListener('click', () => {
    const dict = t();
    const isPassword = els.tokenInput.type === 'password';
    els.tokenInput.type = isPassword ? 'text' : 'password';
    els.toggleTokenVisibility.textContent = isPassword ? dict.hideToken : dict.showToken;
  });

  els.pairingForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const entered = els.tokenInput.value.trim();
    if (!entered) return;

    const dict = t();
    state.token = entered;
    await storageSet({ token: entered });
    els.settingsFeedback.className = 'feedback-text';
    els.settingsFeedback.textContent = dict.settingsChecking;

    await checkConnectionAndLoadHistory();
    if (els.connectionBadge.classList.contains('status-online')) {
      els.settingsFeedback.className = 'feedback-text';
      els.settingsFeedback.textContent = dict.settingsSuccess;
    } else {
      els.settingsFeedback.className = 'feedback-text is-error';
      els.settingsFeedback.textContent = dict.settingsFailed;
    }
  });

  els.autoInjectToggle.addEventListener('change', async () => {
    state.autoInject = els.autoInjectToggle.checked;
    await storageSet({ autoInject: state.autoInject });
    els.copyFeedback.className = 'feedback-text';
    els.copyFeedback.textContent = state.autoInject ? t().autoInjectOn : t().autoInjectOff;
  });

  els.installSkillBtn.addEventListener('click', async () => {
    const dict = t();
    if (!isExtensionContext) {
      els.copyFeedback.className = 'feedback-text is-error';
      els.copyFeedback.textContent = dict.previewNoExtension;
      return;
    }
    const res = await chrome.runtime.sendMessage({
      type: 'INJECT_SKILL_TO_GEMINI',
      content: SKILL_MD_CONTENT,
      filename: 'SKILL.md',
    });
    if (res?.ok) {
      els.copyFeedback.className = 'feedback-text';
      els.copyFeedback.textContent = dict.skillInstalled;
    } else {
      els.copyFeedback.className = 'feedback-text is-error';
      els.copyFeedback.textContent = dict.skillNoDialog;
    }
  });

  els.downloadSkillBtn.addEventListener('click', () => {
    const blob = new Blob([SKILL_MD_CONTENT], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'SKILL.md';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    els.copyFeedback.className = 'feedback-text';
    els.copyFeedback.textContent = t().skillDownloaded;
  });

  els.copyGemBtn.addEventListener('click', () =>
    copyText(getPrompts().gemInstructions, t().gemRulesLabel)
  );
  els.sendOpeningBtn.addEventListener('click', () =>
    handleSendPromptToGemini(getPrompts().openingPrompt, t().openingPromptLabel)
  );
  els.sendReminderBtn.addEventListener('click', () =>
    handleSendPromptToGemini(getPrompts().reminderPrompt, t().reminderLabel)
  );
  els.copyOpeningBtn.addEventListener('click', () =>
    copyText(getPrompts().openingPrompt, t().openingPromptLabel)
  );

  els.simMenuToggle.addEventListener('click', () => {
    const isHidden = els.simDrawer.hidden;
    els.simDrawer.hidden = !isHidden;
    els.simMenuToggle.setAttribute('aria-expanded', String(isHidden));
  });

  els.simDrawer.addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-sim]');
    if (!btn) return;
    const sim = getSimulation(btn.dataset.sim);
    if (!sim) return;
    els.resultBox.hidden = true;
    renderPendingRequest(sim);
  });

  let isExecutingRequest = false;

  async function executePendingRequest(req) {
    if (!req || isExecutingRequest) return;
    isExecutingRequest = true;
    const dict = t();
    showApprovalState('loading');
    els.resultBox.hidden = true;

    try {
      const res = await callBridge('/execute', 'POST', {
        ...req,
        disetujui: true,
      });
      await clearStoredPendingAction();
      state.pendingRequest = null;
      showApprovalState('empty');

      const resultText = res.ringkasanHasil || 'Done.';
      els.resultOutput.textContent = resultText;
      els.resultBox.hidden = false;

      if (req.isSimulation) {
        els.resultDeliveryNote.className = 'feedback-text';
        els.resultDeliveryNote.textContent = dict.simResultNote;
      } else {
        await deliverReplyToGemini(dict.replySuccess(req.aksi, resultText));
      }

      await checkConnectionAndLoadHistory();
    } catch (err) {
      await clearStoredPendingAction();
      els.approvalErrorMessage.textContent = err.message || dict.approvalErrorTitle;
      showApprovalState('error');

      if (!req.isSimulation) {
        const errReply = dict.replyError(req.aksi, err.message);
        state.lastGeminiReplyText = errReply;
        await sendToGeminiTab(errReply);
      }

      await checkConnectionAndLoadHistory();
    } finally {
      isExecutingRequest = false;
    }
  }

  function handleIncomingAction(req) {
    if (!req) return;
    els.resultBox.hidden = true;
    if (state.alwaysAllow && !req.isSimulation) {
      state.pendingRequest = req;
      executePendingRequest(req);
      return;
    }
    renderPendingRequest(req);
  }

  els.alwaysAllowToggle.addEventListener('change', async () => {
    state.alwaysAllow = els.alwaysAllowToggle.checked;
    await storageSet({ alwaysAllow: state.alwaysAllow });
    els.alwaysAllowNote.className = 'feedback-text';
    els.alwaysAllowNote.textContent = state.alwaysAllow ? t().alwaysAllowOn : t().alwaysAllowOff;
    if (state.alwaysAllow && state.pendingRequest && !state.pendingRequest.isSimulation) {
      await executePendingRequest(state.pendingRequest);
    }
  });

  els.approveBtn.addEventListener('click', () => executePendingRequest(state.pendingRequest));

  els.alwaysAllowBtn.addEventListener('click', async () => {
    if (!state.pendingRequest) return;
    state.alwaysAllow = true;
    els.alwaysAllowToggle.checked = true;
    await storageSet({ alwaysAllow: true });
    els.alwaysAllowNote.className = 'feedback-text';
    els.alwaysAllowNote.textContent = t().alwaysAllowOn;
    await executePendingRequest(state.pendingRequest);
  });

  els.rejectBtn.addEventListener('click', async () => {
    if (!state.pendingRequest) return;
    const req = state.pendingRequest;
    const dict = t();
    showApprovalState('loading');

    try {
      await callBridge('/reject', 'POST', req);
      await clearStoredPendingAction();
      state.pendingRequest = null;
      showApprovalState('empty');
      els.resultOutput.textContent = dict.rejectedOutput;
      els.resultBox.hidden = false;

      if (req.isSimulation) {
        els.resultDeliveryNote.className = 'feedback-text';
        els.resultDeliveryNote.textContent = dict.simRejectNote;
      } else {
        await deliverReplyToGemini(dict.replyReject(req.ringkasan || req.aksi));
      }

      await checkConnectionAndLoadHistory();
    } catch (err) {
      els.approvalErrorMessage.textContent = err.message || dict.approvalErrorTitle;
      showApprovalState('error');
    }
  });

  els.clearErrorBtn.addEventListener('click', () => {
    state.pendingRequest = null;
    showApprovalState('empty');
  });

  els.resendResultBtn.addEventListener('click', async () => {
    const textToSend = state.lastGeminiReplyText || els.resultOutput.textContent;
    if (!textToSend) return;
    await deliverReplyToGemini(textToSend);
  });

  els.copyResultBtn.addEventListener('click', async () => {
    await copyText(els.resultOutput.textContent, t().resultLabel, els.resultDeliveryNote);
  });

  els.refreshHistoryBtn.addEventListener('click', checkConnectionAndLoadHistory);

  if (isExtensionContext) {
    chrome.runtime.onMessage.addListener((message) => {
      if (message?.type === 'PENDING_ACTION_UPDATED' && message.pendingAction) {
        handleIncomingAction(message.pendingAction);
        checkGeminiTabConnection();
      }
    });

    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== 'local') return;
      if (changes.pendingAction?.newValue) {
        handleIncomingAction(changes.pendingAction.newValue);
      }
    });
  }
}

async function init() {
  const saved = await storageGet(['lang', 'autoInject', 'alwaysAllow', 'token', 'theme', 'pendingAction']);
  applyTheme(saved.theme || 'light');
  applyLanguage(saved.lang || 'en');

  if (typeof saved.autoInject === 'boolean') {
    state.autoInject = saved.autoInject;
  } else if (typeof saved.autoInject === 'string') {
    state.autoInject = saved.autoInject !== 'false';
  }
  els.autoInjectToggle.checked = state.autoInject;

  if (typeof saved.alwaysAllow === 'boolean') {
    state.alwaysAllow = saved.alwaysAllow;
  } else if (typeof saved.alwaysAllow === 'string') {
    state.alwaysAllow = saved.alwaysAllow === 'true';
  }
  els.alwaysAllowToggle.checked = state.alwaysAllow;

  if (saved.token) {
    state.token = saved.token;
    els.tokenInput.value = saved.token;
  }

  bindEvents();
  if (saved.pendingAction && typeof saved.pendingAction === 'object') {
    renderPendingRequest(saved.pendingAction);
  }
  await checkConnectionAndLoadHistory();
  if (state.alwaysAllow && state.pendingRequest && !state.pendingRequest.isSimulation) {
    els.approveBtn.click();
  }
}

init();
