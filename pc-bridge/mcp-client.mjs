import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const DEFAULT_INIT_TIMEOUT_MS = 15000;
const DEFAULT_CALL_TIMEOUT_MS = 60000;
const MAX_MCP_RESULT_CHARS = 12000;

function quoteCmdArg(arg) {
  const s = String(arg).replace(/"/g, '');
  if (!/[\s&|<>^()]/.test(s)) return s;
  return `"${s}"`;
}

async function spawnMcpProcess(command, args, options) {
  if (process.platform !== 'win32') {
    return spawn(command, args, { ...options, shell: false });
  }

  let resolved = command;
  if (!path.isAbsolute(command) && !/\.(exe|cmd|bat)$/i.test(command)) {
    try {
      const { stdout } = await execFileAsync('where.exe', [command], { timeout: 3000 });
      const lines = stdout.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const preferred = lines.find((l) => /\.(exe|cmd|bat)$/i.test(l)) || lines[0];
      if (preferred) resolved = preferred;
    } catch {
      // Tetap gunakan nama perintah asli jika where.exe tidak menemukannya.
    }
  }

  if (/\.(cmd|bat)$/i.test(resolved)) {
    const cmdLine = `"${[resolved, ...args].map(quoteCmdArg).join(' ')}"`;
    return spawn(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', cmdLine], {
      ...options,
      shell: false,
      windowsVerbatimArguments: true,
    });
  }

  return spawn(resolved, args, { ...options, shell: false });
}

function formatToolResultContent(content) {
  if (!Array.isArray(content) || content.length === 0) {
    return '(Alat MCP selesai dijalankan tanpa keluaran teks.)';
  }

  const parts = [];
  for (const item of content) {
    if (!item || typeof item !== 'object') continue;
    if (item.type === 'text' && typeof item.text === 'string') {
      parts.push(item.text);
    } else if (item.type === 'resource' && item.resource) {
      const uri = item.resource.uri || '';
      const text = item.resource.text || '';
      parts.push(text ? `[Resource ${uri}]\n${text}` : `[Resource ${uri}]`);
    } else if (item.type === 'image') {
      parts.push(`[Gambar ${item.mimeType || 'image'}]`);
    } else {
      parts.push(JSON.stringify(item));
    }
  }

  let output = parts.join('\n\n').trim() || '(Alat MCP selesai dijalankan.)';
  if (output.length > MAX_MCP_RESULT_CHARS) {
    output = `${output.slice(0, MAX_MCP_RESULT_CHARS)}\n\n[Keluaran terpotong karena melebihi batas panjang obrolan.]`;
  }
  return output;
}

class McpStdioConnection {
  constructor(name, config) {
    this.name = name;
    this.config = config;
    this.proc = null;
    this.buffer = '';
    this.nextId = 1;
    this.pending = new Map();
    this.stderrLines = [];
    this.tools = [];
    this.ready = false;
    this.connectPromise = null;
  }

  async ensureConnected() {
    if (this.ready && this.proc && !this.proc.killed) {
      return;
    }
    if (this.connectPromise) {
      return this.connectPromise;
    }
    this.connectPromise = this._connect().finally(() => {
      this.connectPromise = null;
    });
    return this.connectPromise;
  }

  async _connect() {
    this.close();

    const command = this.config.command;
    if (!command || typeof command !== 'string' || /[\r\n;&|`$]/.test(command)) {
      throw new Error(`Perintah untuk server MCP "${this.name}" tidak valid.`);
    }

    const args = Array.isArray(this.config.args) ? this.config.args.map(String) : [];
    const env =
      this.config.env && typeof this.config.env === 'object'
        ? { ...process.env, ...this.config.env }
        : { ...process.env };
    const cwd = typeof this.config.cwd === 'string' && this.config.cwd.trim() ? this.config.cwd : undefined;

    this.proc = await spawnMcpProcess(command, args, {
      env,
      cwd,
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
    });

    this.proc.stdout.setEncoding('utf8');
    this.proc.stdout.on('data', (chunk) => this._onStdoutData(chunk));

    this.proc.stderr.setEncoding('utf8');
    this.proc.stderr.on('data', (chunk) => {
      const lines = chunk.split(/\r?\n/).filter(Boolean);
      for (const line of lines) {
        this.stderrLines.push(line);
        if (this.stderrLines.length > 20) this.stderrLines.shift();
      }
    });

    this.proc.on('error', (err) => {
      this._rejectAllPending(new Error(`Gagal menyalakan server MCP "${this.name}": ${err.message}`));
      this.ready = false;
    });

    this.proc.on('exit', (code) => {
      if (this.pending.size > 0) {
        const tail = this.stderrLines.slice(-3).join(' | ');
        const msg = tail
          ? `Server MCP "${this.name}" berhenti (kode ${code}): ${tail}`
          : `Server MCP "${this.name}" berhenti tak terduga (kode ${code}).`;
        this._rejectAllPending(new Error(msg));
      }
      this.ready = false;
      this.proc = null;
    });

    await this._request(
      'initialize',
      {
        protocolVersion: '2024-11-05',
        capabilities: {},
        clientInfo: {
          name: 'gemini-on-duty',
          version: '0.3.0',
        },
      },
      DEFAULT_INIT_TIMEOUT_MS
    );

    this._notify('notifications/initialized', {});
    this.tools = await this._fetchAllTools();
    this.ready = true;
  }

  async _fetchAllTools() {
    const collected = [];
    let cursor = undefined;

    for (let page = 0; page < 10; page += 1) {
      const params = cursor ? { cursor } : {};
      const res = await this._request('tools/list', params, DEFAULT_INIT_TIMEOUT_MS);
      const list = Array.isArray(res?.tools) ? res.tools : [];
      for (const tool of list) {
        if (!tool?.name) continue;
        collected.push({
          name: String(tool.name),
          description: typeof tool.description === 'string' ? tool.description : '',
          inputSchema: tool.inputSchema && typeof tool.inputSchema === 'object' ? tool.inputSchema : {},
        });
      }
      if (!res?.nextCursor) break;
      cursor = res.nextCursor;
    }

    return collected;
  }

  async callTool(toolName, args) {
    await this.ensureConnected();
    const timeoutMs =
      typeof this.config.timeoutMs === 'number' && this.config.timeoutMs > 0
        ? this.config.timeoutMs
        : DEFAULT_CALL_TIMEOUT_MS;

    const result = await this._request(
      'tools/call',
      {
        name: toolName,
        arguments: args && typeof args === 'object' ? args : {},
      },
      timeoutMs
    );

    const text = formatToolResultContent(result?.content);
    if (result?.isError) {
      throw new Error(text);
    }
    return text;
  }

  _notify(method, params) {
    if (!this.proc?.stdin?.writable) return;
    const msg = JSON.stringify({ jsonrpc: '2.0', method, params }) + '\n';
    this.proc.stdin.write(msg);
  }

  _request(method, params, timeoutMs) {
    if (!this.proc?.stdin?.writable) {
      return Promise.reject(new Error(`Saluran server MCP "${this.name}" belum siap.`));
    }

    const id = this.nextId++;
    const payload = JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n';

    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`Server MCP "${this.name}" melewati batas waktu (${Math.round(timeoutMs / 1000)} detik).`));
      }, timeoutMs);

      this.pending.set(id, { resolve, reject, timer });
      this.proc.stdin.write(payload, (err) => {
        if (err) {
          clearTimeout(timer);
          this.pending.delete(id);
          reject(new Error(`Gagal mengirim permintaan ke server MCP "${this.name}": ${err.message}`));
        }
      });
    });
  }

  _onStdoutData(chunk) {
    this.buffer += chunk;
    let newlineIdx;
    while ((newlineIdx = this.buffer.indexOf('\n')) !== -1) {
      const rawLine = this.buffer.slice(0, newlineIdx).trim();
      this.buffer = this.buffer.slice(newlineIdx + 1);
      if (!rawLine) continue;

      let parsed;
      try {
        parsed = JSON.parse(rawLine);
      } catch {
        // Abaikan baris non-JSON yang kadang ditulis server ke stdout.
        continue;
      }

      if (parsed?.id !== undefined && parsed.id !== null && this.pending.has(parsed.id)) {
        const entry = this.pending.get(parsed.id);
        this.pending.delete(parsed.id);
        clearTimeout(entry.timer);

        if (parsed.error) {
          entry.reject(new Error(parsed.error.message || `Kesalahan MCP pada "${this.name}".`));
        } else {
          entry.resolve(parsed.result);
        }
      }
    }
  }

  _rejectAllPending(err) {
    for (const [id, entry] of this.pending.entries()) {
      clearTimeout(entry.timer);
      entry.reject(err);
      this.pending.delete(id);
    }
  }

  close() {
    this._rejectAllPending(new Error(`Sambungan MCP "${this.name}" ditutup.`));
    this.ready = false;
    this.buffer = '';
    if (this.proc) {
      try {
        this.proc.kill();
      } catch {
        // Abaikan jika proses sudah berhenti.
      }
      this.proc = null;
    }
  }
}

export class McpManager {
  constructor(configFile) {
    this.configFile = configFile;
    this.connections = new Map();
    this.configs = {};
  }

  async loadConfig() {
    try {
      const raw = await fs.readFile(this.configFile, 'utf8');
      const parsed = JSON.parse(raw);
      const servers = parsed?.mcpServers && typeof parsed.mcpServers === 'object' ? parsed.mcpServers : {};
      this.configs = servers;
      return servers;
    } catch (err) {
      if (err?.code === 'ENOENT') {
        this.configs = {};
        return {};
      }
      throw new Error(`File konfigurasi MCP (${path.basename(this.configFile)}) tidak valid: ${err.message}`);
    }
  }

  async listServers() {
    await this.loadConfig();
    const results = [];

    for (const [name, cfg] of Object.entries(this.configs)) {
      if (!cfg || typeof cfg !== 'object') continue;
      const isEnabled = cfg.enabled !== false && cfg.disabled !== true;

      if (!isEnabled) {
        if (this.connections.has(name)) {
          this.connections.get(name).close();
          this.connections.delete(name);
        }
        results.push({
          name,
          enabled: false,
          status: 'nonaktif',
          tools: [],
        });
        continue;
      }

      let conn = this.connections.get(name);
      if (!conn) {
        conn = new McpStdioConnection(name, cfg);
        this.connections.set(name, conn);
      }

      try {
        await conn.ensureConnected();
        results.push({
          name,
          enabled: true,
          status: 'aktif',
          tools: conn.tools,
        });
      } catch (err) {
        results.push({
          name,
          enabled: true,
          status: 'gagal',
          error: err.message,
          tools: [],
        });
      }
    }

    for (const existingName of Array.from(this.connections.keys())) {
      if (!Object.prototype.hasOwnProperty.call(this.configs, existingName)) {
        this.connections.get(existingName).close();
        this.connections.delete(existingName);
      }
    }

    return results;
  }

  async callTool(serverName, toolName, args) {
    if (!serverName || typeof serverName !== 'string') {
      throw new Error('Nama server MCP belum diisi.');
    }
    if (!toolName || typeof toolName !== 'string') {
      throw new Error('Nama alat MCP yang ingin dijalankan belum diisi.');
    }

    if (Object.keys(this.configs).length === 0) {
      await this.loadConfig();
    }

    const cfg = this.configs[serverName];
    if (!cfg) {
      throw new Error(`Server MCP "${serverName}" tidak ditemukan di daftar konfigurasi.`);
    }
    if (cfg.enabled === false || cfg.disabled === true) {
      throw new Error(`Server MCP "${serverName}" sedang dinonaktifkan.`);
    }

    let conn = this.connections.get(serverName);
    if (!conn) {
      conn = new McpStdioConnection(serverName, cfg);
      this.connections.set(serverName, conn);
    }

    const text = await conn.callTool(toolName, args);
    return {
      server: serverName,
      tool: toolName,
      ringkasanHasil: text,
    };
  }

  async reload() {
    this.shutdownAll();
    return this.listServers();
  }

  shutdownAll() {
    for (const conn of this.connections.values()) {
      conn.close();
    }
    this.connections.clear();
  }
}
