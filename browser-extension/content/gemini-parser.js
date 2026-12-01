(function initGeminiParser(globalScope) {
  const VALID_ACTIONS = new Set([
    'lihat_folder',
    'baca_file',
    'tulis_file',
    'buka_aplikasi',
    'jalankan_perintah',
  ]);

  function normalizeRisk(value) {
    if (value === 'rendah' || value === 'sedang' || value === 'tinggi') {
      return value;
    }
    return 'sedang';
  }

  function tryParseActionJson(rawText) {
    if (!rawText || typeof rawText !== 'string') return null;
    const trimmed = rawText.trim();
    if (!trimmed.startsWith('{') || !trimmed.endsWith('}')) return null;

    try {
      const parsed = JSON.parse(trimmed);
      if (!parsed || typeof parsed !== 'object') return null;
      if (!VALID_ACTIONS.has(parsed.aksi)) return null;

      return {
        aksi: parsed.aksi,
        ringkasan: typeof parsed.ringkasan === 'string' ? parsed.ringkasan.trim() : '',
        risiko: normalizeRisk(parsed.risiko),
        data: parsed.data && typeof parsed.data === 'object' ? parsed.data : {},
        rawJson: trimmed,
      };
    } catch {
      return null;
    }
  }

  function extractFromFencedText(text) {
    if (!text || typeof text !== 'string') return [];
    const results = [];
    const fenceRegex = /```(?:gemini-pc|json)?\s*([\s\S]*?)```/gi;
    let match;
    while ((match = fenceRegex.exec(text)) !== null) {
      const parsed = tryParseActionJson(match[1]);
      if (parsed) results.push(parsed);
    }
    return results;
  }

  function hashSignature(text) {
    let hash = 2166136261;
    for (let i = 0; i < text.length; i += 1) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(16);
  }

  const api = {
    VALID_ACTIONS,
    tryParseActionJson,
    extractFromFencedText,
    hashSignature,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  globalScope.GeminiPcParser = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
