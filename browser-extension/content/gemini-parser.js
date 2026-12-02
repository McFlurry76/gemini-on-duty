(function initGeminiParser(globalScope) {
  const VALID_ACTIONS = new Set([
    'lihat_folder',
    'baca_file',
    'tulis_file',
    'buka_aplikasi',
    'jalankan_perintah',
    'mcp_tool',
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

      const data = parsed.data && typeof parsed.data === 'object' ? { ...parsed.data } : {};
      if (parsed.aksi === 'mcp_tool') {
        if (typeof data.server !== 'string' || !data.server.trim()) return null;
        if (typeof data.tool !== 'string' || !data.tool.trim()) return null;
        data.server = data.server.trim();
        data.tool = data.tool.trim();
        if (!data.arguments || typeof data.arguments !== 'object' || Array.isArray(data.arguments)) {
          data.arguments = {};
        }
      }

      return {
        aksi: parsed.aksi,
        ringkasan: typeof parsed.ringkasan === 'string' ? parsed.ringkasan.trim() : '',
        risiko: normalizeRisk(parsed.risiko),
        data,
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

  function formatToolArgsSummary(inputSchema) {
    const props = inputSchema?.properties;
    if (!props || typeof props !== 'object') return '';
    const keys = Object.keys(props);
    if (keys.length === 0) return '';
    const reqSet = new Set(Array.isArray(inputSchema.required) ? inputSchema.required : []);
    const formatted = keys.slice(0, 8).map((k) => (reqSet.has(k) ? `${k}*` : k));
    const suffix = keys.length > 8 ? ', ...' : '';
    return ` (args: ${formatted.join(', ')}${suffix})`;
  }

  function buildMcpRulesText(activeServers, lang = 'en') {
    if (!Array.isArray(activeServers) || activeServers.length === 0) {
      return '';
    }

    const lines = [];
    for (const srv of activeServers) {
      if (!srv?.name || !Array.isArray(srv.tools) || srv.tools.length === 0) continue;
      lines.push(`Server "${srv.name}":`);
      for (const tool of srv.tools) {
        if (!tool?.name) continue;
        const rawDesc = typeof tool.description === 'string' ? tool.description.replace(/\s+/g, ' ').trim() : '';
        const shortDesc = rawDesc.length > 110 ? `${rawDesc.slice(0, 107)}...` : rawDesc;
        const argsSummary = formatToolArgsSummary(tool.inputSchema);
        lines.push(`  - ${tool.name}${argsSummary}${shortDesc ? `: ${shortDesc}` : ''}`);
      }
    }

    if (lines.length === 0) return '';

    const isId = lang === 'id';
    const header = isId
      ? 'Alat MCP tambahan yang aktif (gunakan aksi "mcp_tool" bila cocok):'
      : 'Enabled MCP tools (use action "mcp_tool" when helpful):';
    const formatNote = isId
      ? `Format pemanggilan mcp_tool:
\`\`\`gemini-pc
{
  "aksi": "mcp_tool",
  "ringkasan": "penjelasan singkat dalam bahasa Indonesia",
  "risiko": "sedang",
  "data": {
    "server": "nama_server",
    "tool": "nama_alat",
    "arguments": {}
  }
}
\`\`\``
      : `Format for calling mcp_tool:
\`\`\`gemini-pc
{
  "aksi": "mcp_tool",
  "ringkasan": "short explanation for the user",
  "risiko": "sedang",
  "data": {
    "server": "server_name",
    "tool": "tool_name",
    "arguments": {}
  }
}
\`\`\``;

    return `\n\n${header}\n${lines.join('\n')}\n\n${formatNote}`;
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
    buildMcpRulesText,
    hashSignature,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  globalScope.GeminiPcParser = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
