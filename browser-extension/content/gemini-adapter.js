(function initGeminiAdapter() {
  const parser = globalThis.GeminiPcParser;
  if (!parser) return;

  const SELECTORS = {
    responseContainers: [
      'model-response',
      '.model-response-text',
      '[data-message-author-role="model"]',
      '.response-container-content',
    ],
    codeBlocks: ['pre code', 'code-block code', 'pre'],
    inputBoxes: [
      'rich-textarea div[contenteditable="true"]',
      'div[role="textbox"][contenteditable="true"]',
      'div.ql-editor[contenteditable="true"]',
      'textarea',
    ],
    sendButtons: [
      'button[data-test-id="send-button"]',
      'button.send-button',
      'button[aria-label*="Send"]',
      'button[aria-label*="Kirim"]',
      'button[mattooltip*="Send"]',
      'button[mattooltip*="Kirim"]',
    ],
    stopButtons: [
      'button[aria-label*="Stop"]',
      'button[aria-label*="Hentikan"]',
      'button[data-test-id="stop-button"]',
    ],
  };

  const seenIds = new Set();
  const injectedChats = new Set();
  let autoInjectEnabled = true;
  let activeLang = 'en';
  let activeMcpServers = [];
  let candidateTimer = null;
  let lastCandidateKey = '';

  const AUTO_RULES = {
    en: `[Gemini on Duty - Windows PC Rules]
You are connected to the user's Windows PC via the Gemini on Duty browser extension.
1. Never guess file contents or folder listings; always request an action.
2. Submit at most ONE action per reply, then wait for the result.
3. Write one short sentence explaining what you will do before the action block.
4. Allowed actions: lihat_folder (data: lokasi), baca_file (data: lokasi), tulis_file (data: lokasi, isi), buka_aplikasi (data: target), jalankan_perintah (data: perintah, alasan).
5. Set risiko: rendah (lihat_folder, baca_file), sedang (tulis_file, buka_aplikasi), tinggi (jalankan_perintah).
6. End your reply with:
\`\`\`gemini-pc
{"aksi":"action_name","ringkasan":"short explanation","risiko":"rendah | sedang | tinggi","data":{"key":"value"}}
\`\`\`
If the user is just chatting normally and does not need computer access, reply normally without a gemini-pc block.`,
    id: `[Gemini on Duty - Aturan Komputer Windows]
Kamu terhubung ke komputer Windows milik pengguna lewat ekstensi Gemini on Duty.
1. Jangan mengarang isi file atau folder; selalu ajukan permintaan tindakan.
2. Ajukan maksimal SATU aksi per balasan, lalu tunggu hasilnya.
3. Tulis satu kalimat singkat penjelasan sebelum blok aksi.
4. Aksi yang diizinkan: lihat_folder (data: lokasi), baca_file (data: lokasi), tulis_file (data: lokasi, isi), buka_aplikasi (data: target), jalankan_perintah (data: perintah, alasan).
5. Isi risiko: rendah (lihat_folder, baca_file), sedang (tulis_file, buka_aplikasi), tinggi (jalankan_perintah).
6. Akhiri balasan dengan:
\`\`\`gemini-pc
{"aksi":"nama_aksi","ringkasan":"penjelasan singkat","risiko":"rendah | sedang | tinggi","data":{"kunci":"nilai"}}
\`\`\`
Jika pengguna hanya mengobrol biasa dan tidak butuh akses komputer, jawab biasa tanpa blok gemini-pc.`,
  };

  if (chrome.storage?.local) {
    chrome.storage.local.get(['autoInject', 'lang', 'activeMcpServers'], (res) => {
      if (typeof res?.autoInject === 'boolean') autoInjectEnabled = res.autoInject;
      if (res?.lang === 'id' || res?.lang === 'en') activeLang = res.lang;
      if (Array.isArray(res?.activeMcpServers)) activeMcpServers = res.activeMcpServers;
    });
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      if (changes.autoInject && typeof changes.autoInject.newValue === 'boolean') {
        autoInjectEnabled = changes.autoInject.newValue;
      }
      if (changes.lang && (changes.lang.newValue === 'id' || changes.lang.newValue === 'en')) {
        activeLang = changes.lang.newValue;
      }
      if (changes.activeMcpServers) {
        activeMcpServers = Array.isArray(changes.activeMcpServers.newValue)
          ? changes.activeMcpServers.newValue
          : [];
      }
    });
  }

  function findFirstVisible(selectors) {
    for (const selector of selectors) {
      const candidates = document.querySelectorAll(selector);
      for (const el of candidates) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          return el;
        }
      }
    }
    return null;
  }

  function isStreamingNow() {
    return Boolean(findFirstVisible(SELECTORS.stopButtons));
  }

  function collectLatestCandidate() {
    const responseNodes = document.querySelectorAll(SELECTORS.responseContainers.join(', '));
    const containers = responseNodes.length > 0 ? Array.from(responseNodes) : [document.body];
    if (!containers[0]) return null;

    let latestMatch = null;

    containers.forEach((container, containerIndex) => {
      const codeEls = container.querySelectorAll(SELECTORS.codeBlocks.join(', '));
      codeEls.forEach((codeEl, codeIndex) => {
        const parsed = parser.tryParseActionJson(codeEl.textContent || '');
        if (parsed) {
          const id = `${containerIndex}-${codeIndex}-${parser.hashSignature(parsed.rawJson)}`;
          latestMatch = { ...parsed, id };
        }
      });

      const fencedMatches = parser.extractFromFencedText(container.textContent || '');
      fencedMatches.forEach((parsed, idx) => {
        const id = `${containerIndex}-f-${idx}-${parser.hashSignature(parsed.rawJson)}`;
        latestMatch = { ...parsed, id };
      });
    });

    return latestMatch;
  }

  function evaluatePageForActions() {
    if (isStreamingNow()) return;

    const candidate = collectLatestCandidate();
    if (!candidate) return;
    if (seenIds.has(candidate.id)) return;

    const stabilityKey = `${candidate.id}:${candidate.rawJson}`;
    if (stabilityKey === lastCandidateKey && candidateTimer) return;

    lastCandidateKey = stabilityKey;
    clearTimeout(candidateTimer);

    candidateTimer = setTimeout(() => {
      candidateTimer = null;
      if (isStreamingNow()) return;

      const confirmed = collectLatestCandidate();
      if (!confirmed || confirmed.id !== candidate.id || seenIds.has(confirmed.id)) {
        return;
      }

      seenIds.add(confirmed.id);
      chrome.runtime.sendMessage({
        type: 'ACTION_DETECTED',
        payload: {
          id: confirmed.id,
          aksi: confirmed.aksi,
          ringkasan: confirmed.ringkasan,
          risiko: confirmed.risiko,
          data: confirmed.data,
          sumberUrl: location.href,
        },
      }).catch(() => {});
    }, 700);
  }

  function setInputText(inputEl, text) {
    inputEl.focus();

    if (inputEl.tagName === 'TEXTAREA' || inputEl.tagName === 'INPUT') {
      inputEl.value = text;
      inputEl.dispatchEvent(new Event('input', { bubbles: true }));
      inputEl.dispatchEvent(new Event('change', { bubbles: true }));
      return;
    }

    // Editor rich-text di Gemini Web merespons baik terhadap selectAll + insertText.
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(inputEl);
    selection?.removeAllRanges();
    selection?.addRange(range);

    let inserted = false;
    try {
      inserted = document.execCommand('insertText', false, text);
    } catch {
      inserted = false;
    }

    if (!inserted || !inputEl.textContent.trim()) {
      inputEl.textContent = text;
      inputEl.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
    }
  }

  function isButtonEnabled(btn) {
    if (!btn) return false;
    if (btn.disabled) return false;
    if (btn.getAttribute('aria-disabled') === 'true') return false;
    return true;
  }

  async function waitAndClickSend() {
    for (let attempt = 0; attempt < 15; attempt += 1) {
      const sendBtn = findFirstVisible(SELECTORS.sendButtons);
      if (isButtonEnabled(sendBtn)) {
        sendBtn.click();
        return true;
      }
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    return false;
  }

  async function fillAndSend(text, autoSend = true) {
    const inputEl = findFirstVisible(SELECTORS.inputBoxes);
    if (!inputEl) {
      return { ok: false, error: 'Kotak ketik di halaman gemini.google.com tidak ditemukan.' };
    }

    setInputText(inputEl, text);

    if (!autoSend) {
      return { ok: true, sent: false };
    }

    const sent = await waitAndClickSend();
    if (!sent) {
      return {
        ok: true,
        sent: false,
        warning: 'Teks sudah dimasukkan ke kotak ketik, silakan tekan Enter atau tombol Kirim.',
      };
    }

    return { ok: true, sent: true };
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type === 'SEND_TO_GEMINI') {
      fillAndSend(message.text, message.autoSend !== false)
        .then((res) => sendResponse(res))
        .catch((err) => sendResponse({ ok: false, error: err.message }));
      return true;
    }
    if (message?.type === 'PING_ADAPTER') {
      sendResponse({ ok: true, hasInput: Boolean(findFirstVisible(SELECTORS.inputBoxes)) });
      return false;
    }
    if (message?.type === 'INJECT_SKILL_FILE') {
      const res = injectSkillFileIntoDialog(message.content, message.filename);
      sendResponse(res);
      return false;
    }
    return false;
  });

  function isNewEmptyChat() {
    const responseNodes = document.querySelectorAll(SELECTORS.responseContainers.join(', '));
    return responseNodes.length === 0;
  }

  function tryAutoInjectBeforeSend() {
    if (!autoInjectEnabled) return;
    const chatKey = `${location.pathname}${location.search}`;
    if (injectedChats.has(chatKey) || !isNewEmptyChat()) return;

    const inputEl = findFirstVisible(SELECTORS.inputBoxes);
    if (!inputEl) return;

    const currentText = (inputEl.value ?? inputEl.innerText ?? inputEl.textContent ?? '').trim();
    if (!currentText || currentText.includes('gemini-pc')) return;

    const baseRules = AUTO_RULES[activeLang] || AUTO_RULES.en;
    const mcpRules = parser.buildMcpRulesText ? parser.buildMcpRulesText(activeMcpServers, activeLang) : '';
    const rules = `${baseRules}${mcpRules}`;
    const label = activeLang === 'id' ? 'Permintaan pengguna:' : 'User request:';
    const combined = `${rules}\n\n---\n${label}\n${currentText}`;
    injectedChats.add(chatKey);
    setInputText(inputEl, combined);
  }

  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Enter' && !event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey) {
        const inputEl = findFirstVisible(SELECTORS.inputBoxes);
        if (inputEl && (event.target === inputEl || inputEl.contains(event.target))) {
          tryAutoInjectBeforeSend();
        }
      }
    },
    true
  );

  document.addEventListener(
    'pointerdown',
    (event) => {
      const btn = event.target?.closest?.(SELECTORS.sendButtons.join(', '));
      if (btn && isButtonEnabled(btn)) {
        tryAutoInjectBeforeSend();
      }
    },
    true
  );

  function injectSkillFileIntoDialog(content, filename = 'SKILL.md') {
    const dialog = document.querySelector('[role="dialog"]');
    if (!dialog) {
      return { ok: false, errorCode: 'NO_DIALOG' };
    }

    const file = new File([content], filename, { type: 'text/markdown' });
    const dt = new DataTransfer();
    dt.items.add(file);

    const fileInput = dialog.querySelector('input[type="file"]') || document.querySelector('input[type="file"]');
    if (fileInput) {
      fileInput.files = dt.files;
      fileInput.dispatchEvent(new Event('input', { bubbles: true }));
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
      return { ok: true, method: 'input' };
    }

    const dropTarget = dialog.querySelector('[role="button"]') || dialog;
    ['dragenter', 'dragover', 'drop'].forEach((type) => {
      const evt = new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: dt });
      dropTarget.dispatchEvent(evt);
    });
    return { ok: true, method: 'drop' };
  }

  // Catat balasan yang sudah ada sebelum halaman dipantau agar chat lama tidak muncul ulang.
  const initialExisting = collectLatestCandidate();
  if (initialExisting) {
    seenIds.add(initialExisting.id);
  }

  const observer = new MutationObserver(() => {
    evaluatePageForActions();
  });

  if (document.body) {
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }
})();
