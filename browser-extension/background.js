chrome.runtime.onInstalled.addListener(() => {
  if (chrome.sidePanel?.setPanelBehavior) {
    chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
  }
});

async function handleBridgeRequest({ path, method = 'GET', body, token }) {
  const headers = {};
  if (token) headers['X-Bridge-Token'] = token;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  try {
    const response = await fetch(`http://127.0.0.1:38471${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const data = await response.json().catch(() => ({}));
    return { ok: response.ok, status: response.status, data };
  } catch (err) {
    if (err instanceof TypeError || /fetch|network/i.test(err?.message || '')) {
      throw new Error('Program pendamping Windows belum menyala atau tidak dapat dihubungi.');
    }
    throw err;
  }
}

async function setPendingBadge(hasPending) {
  if (!chrome.action?.setBadgeText) return;
  await chrome.action.setBadgeText({ text: hasPending ? '1' : '' });
  if (hasPending && chrome.action.setBadgeBackgroundColor) {
    await chrome.action.setBadgeBackgroundColor({ color: '#1E40AF' });
  }
}

async function findTargetGeminiTab() {
  const activeTabs = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  const activeGemini = activeTabs.find((t) => t.url?.startsWith('https://gemini.google.com/'));
  if (activeGemini) return activeGemini;

  const { lastGeminiTabId } = await chrome.storage.local.get(['lastGeminiTabId']);
  if (lastGeminiTabId) {
    try {
      const savedTab = await chrome.tabs.get(lastGeminiTabId);
      if (savedTab?.url?.startsWith('https://gemini.google.com/')) {
        return savedTab;
      }
    } catch {
      // Tab lama sudah ditutup.
    }
  }

  const allGeminiTabs = await chrome.tabs.query({ url: 'https://gemini.google.com/*' });
  return allGeminiTabs[0] || null;
}

async function sendTextToGeminiTab(text, autoSend = true) {
  const tab = await findTargetGeminiTab();
  if (!tab?.id) {
    return { ok: false, error: 'Tab gemini.google.com belum terbuka di browser ini.' };
  }

  try {
    const res = await chrome.tabs.sendMessage(tab.id, {
      type: 'SEND_TO_GEMINI',
      text,
      autoSend,
    });
    return res || { ok: false, error: 'Halaman gemini.google.com tidak merespons. Coba muat ulang tab Gemini.' };
  } catch {
    return {
      ok: false,
      error: 'Pembaca halaman Gemini belum aktif di tab itu. Coba muat ulang halaman gemini.google.com.',
    };
  }
}

async function checkGeminiTabStatus() {
  const tab = await findTargetGeminiTab();
  if (!tab?.id) {
    return { ok: true, connected: false, reason: 'Tab gemini.google.com belum terbuka' };
  }
  try {
    const res = await chrome.tabs.sendMessage(tab.id, { type: 'PING_ADAPTER' });
    return { ok: true, connected: Boolean(res?.ok), hasInput: Boolean(res?.hasInput), title: tab.title || '' };
  } catch {
    return { ok: true, connected: false, reason: 'Muat ulang tab gemini.google.com' };
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'BRIDGE_REQUEST') {
    handleBridgeRequest(message.payload)
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (message?.type === 'ACTION_DETECTED') {
    const tabId = sender?.tab?.id;
    const pendingAction = {
      ...message.payload,
      tabId,
      terimaPada: new Date().toISOString(),
    };
    chrome.storage.local
      .set({ pendingAction, lastGeminiTabId: tabId || null })
      .then(() => setPendingBadge(true))
      .then(() => {
        chrome.runtime.sendMessage({ type: 'PENDING_ACTION_UPDATED', pendingAction }).catch(() => {});
        sendResponse({ ok: true });
      })
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (message?.type === 'CLEAR_PENDING_ACTION') {
    chrome.storage.local
      .remove(['pendingAction'])
      .then(() => setPendingBadge(false))
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (message?.type === 'SEND_TO_GEMINI_TAB') {
    sendTextToGeminiTab(message.text, message.autoSend !== false)
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (message?.type === 'CHECK_GEMINI_TAB') {
    checkGeminiTabStatus()
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (message?.type === 'INJECT_SKILL_TO_GEMINI') {
    findTargetGeminiTab()
      .then(async (tab) => {
        if (!tab?.id) {
          return { ok: false, errorCode: 'NO_TAB' };
        }
        return chrome.tabs.sendMessage(tab.id, {
          type: 'INJECT_SKILL_FILE',
          content: message.content,
          filename: message.filename || 'SKILL.md',
        });
      })
      .then((res) => sendResponse(res || { ok: false, errorCode: 'NO_RESPONSE' }))
      .catch(() => sendResponse({ ok: false, errorCode: 'NO_ADAPTER' }));
    return true;
  }

  return false;
});
