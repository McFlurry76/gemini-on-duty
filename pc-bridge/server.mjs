import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { executeAction, getSpecialFolders } from './actions.mjs';
import { HistoryStore } from './history.mjs';
import { McpManager } from './mcp-client.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = 38471;
const HOST = '127.0.0.1';
const TOKEN_FILE = path.join(__dirname, 'pairing.json');
const HISTORY_FILE = path.join(__dirname, 'history.json');
const MCP_CONFIG_FILE = path.join(__dirname, 'mcp-servers.json');

async function loadOrCreateToken(tokenFile = TOKEN_FILE) {
  try {
    const raw = await fs.readFile(tokenFile, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed?.token && typeof parsed.token === 'string') {
      return parsed.token;
    }
  } catch {
    // Buat kode pasangan baru jika file belum ada.
  }

  const token = crypto.randomBytes(16).toString('hex');
  await fs.writeFile(tokenFile, JSON.stringify({ token }, null, 2), 'utf8');
  return token;
}

function isAllowedOrigin(origin) {
  if (!origin) return true;
  if (process.env.ALLOW_TEST_UI === '1' && (origin === 'http://127.0.0.1:4173' || origin === 'http://127.0.0.1:4174')) {
    return true;
  }
  return (
    origin.startsWith('chrome-extension://') ||
    origin.startsWith('extension://') ||
    origin === `http://${HOST}:${PORT}` ||
    origin === `http://localhost:${PORT}`
  );
}

function sendJson(res, statusCode, body, origin) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
  };
  if (origin && isAllowedOrigin(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Headers'] = 'Content-Type, X-Bridge-Token';
    headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
  }
  res.writeHead(statusCode, headers);
  res.end(JSON.stringify(body));
}

async function readJsonBody(req) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > 2 * 1024 * 1024) {
      throw new Error('Ukuran permintaan terlalu besar.');
    }
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks).toString('utf8');
  if (!text) return {};
  return JSON.parse(text);
}

function copyTokenToClipboard(token) {
  return new Promise((resolve) => {
    if (process.platform !== 'win32') {
      resolve(false);
      return;
    }
    const child = execFile('clip', [], { timeout: 3000 }, (err) => {
      resolve(!err);
    });
    if (child.stdin) {
      child.stdin.end(token);
    } else {
      resolve(false);
    }
  });
}

export async function startServer(options = {}) {
  const listenPort = options.port ?? PORT;
  const tokenFile = options.tokenFile || TOKEN_FILE;
  const historyFile = options.historyFile || HISTORY_FILE;
  const mcpConfigFile = options.mcpConfigFile || MCP_CONFIG_FILE;

  const history = new HistoryStore(historyFile);
  const mcpManager = new McpManager(mcpConfigFile);

  const token = await loadOrCreateToken(tokenFile);
  const folders = await getSpecialFolders();

  async function runApprovedAction(body) {
    if (body?.aksi === 'mcp_tool') {
      const serverName = body?.data?.server || body?.server;
      const toolName = body?.data?.tool || body?.tool;
      const toolArgs = body?.data?.arguments ?? body?.arguments ?? {};
      return mcpManager.callTool(serverName, toolName, toolArgs);
    }
    return executeAction(body);
  }

  const server = http.createServer(async (req, res) => {
    const origin = req.headers.origin;
    if (!isAllowedOrigin(origin)) {
      return sendJson(res, 403, { ok: false, error: 'Akses dari situs luar ditolak.' }, origin);
    }

    if (req.method === 'OPTIONS') {
      return sendJson(res, 204, {}, origin);
    }

    const urlPath = (req.url || '/').split('?')[0];

    if (req.method === 'GET' && urlPath === '/status') {
      return sendJson(res, 200, { ok: true, aktif: true, folderUmum: folders }, origin);
    }

    const reqToken = req.headers['x-bridge-token'];
    if (reqToken !== token) {
      return sendJson(res, 401, { ok: false, error: 'Kode pasangan tidak cocok.' }, origin);
    }

    if (req.method === 'GET' && urlPath === '/history') {
      const items = await history.readAll();
      return sendJson(res, 200, { ok: true, items }, origin);
    }

    if (req.method === 'GET' && urlPath === '/mcp/servers') {
      try {
        const servers = await mcpManager.listServers();
        return sendJson(res, 200, { ok: true, servers }, origin);
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message }, origin);
      }
    }

    if (req.method === 'POST' && urlPath === '/mcp/reload') {
      try {
        const servers = await mcpManager.reload();
        return sendJson(res, 200, { ok: true, servers }, origin);
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message }, origin);
      }
    }

    if (req.method === 'POST' && urlPath === '/mcp/execute') {
      let body;
      try {
        body = await readJsonBody(req);
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message }, origin);
      }

      if (body?.disetujui !== true) {
        return sendJson(
          res,
          403,
          { ok: false, error: 'Permintaan ditolak karena belum disetujui pengguna.' },
          origin
        );
      }

      const serverName = body?.server || body?.data?.server;
      const toolName = body?.tool || body?.data?.tool;
      const toolArgs = body?.arguments ?? body?.data?.arguments ?? {};

      try {
        const result = await mcpManager.callTool(serverName, toolName, toolArgs);
        await history.append({
          aksi: `mcp:${serverName}/${toolName}`,
          ringkasan: body.ringkasan || '',
          risiko: body.risiko || 'sedang',
          status: 'berhasil',
          hasilRingkas: (result.ringkasanHasil || '').slice(0, 300),
        });
        return sendJson(res, 200, { ok: true, ...result }, origin);
      } catch (err) {
        await history.append({
          aksi: `mcp:${serverName || 'unknown'}/${toolName || 'unknown'}`,
          ringkasan: body.ringkasan || '',
          risiko: body.risiko || 'sedang',
          status: 'gagal',
          hasilRingkas: err.message,
        });
        return sendJson(res, 400, { ok: false, error: err.message }, origin);
      }
    }

    if (req.method === 'POST' && urlPath === '/execute') {
      let body;
      try {
        body = await readJsonBody(req);
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message }, origin);
      }

      if (body?.disetujui !== true) {
        return sendJson(
          res,
          403,
          { ok: false, error: 'Permintaan ditolak karena belum disetujui pengguna.' },
          origin
        );
      }

      try {
        const result = await runApprovedAction(body);
        const historyAction =
          body.aksi === 'mcp_tool'
            ? `mcp:${body?.data?.server || body?.server}/${body?.data?.tool || body?.tool}`
            : body.aksi;
        await history.append({
          aksi: historyAction,
          ringkasan: body.ringkasan || '',
          risiko: body.risiko || 'sedang',
          status: 'berhasil',
          hasilRingkas: (result.ringkasanHasil || '').slice(0, 300),
        });
        return sendJson(res, 200, { ok: true, ...result }, origin);
      } catch (err) {
        await history.append({
          aksi: body.aksi || 'tidak_dikenal',
          ringkasan: body.ringkasan || '',
          risiko: body.risiko || 'sedang',
          status: 'gagal',
          hasilRingkas: err.message,
        });
        return sendJson(res, 400, { ok: false, error: err.message }, origin);
      }
    }

    if (req.method === 'POST' && urlPath === '/reject') {
      try {
        const body = await readJsonBody(req);
        await history.append({
          aksi: body?.aksi || 'tidak_dikenal',
          ringkasan: body?.ringkasan || '',
          risiko: body?.risiko || 'sedang',
          status: 'ditolak',
          hasilRingkas: 'Ditolak oleh pengguna.',
        });
        return sendJson(res, 200, { ok: true }, origin);
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message }, origin);
      }
    }

    return sendJson(res, 404, { ok: false, error: 'Alamat layanan tidak ditemukan.' }, origin);
  });

  server.on('close', () => {
    mcpManager.shutdownAll();
  });

  await new Promise((resolve) => server.listen(listenPort, HOST, resolve));
  const actualPort = server.address()?.port ?? listenPort;
  const copied = options.skipClipboard ? false : await copyTokenToClipboard(token);

  if (!options.quiet) {
    console.log('==============================================');
    console.log('           Gemini on Duty is ACTIVE           ');
    console.log('==============================================');
    console.log(`Local address : http://${HOST}:${actualPort}`);
    console.log(`Pairing code  : ${token}`);
    if (copied) {
      console.log('Pairing code copied to clipboard (press Ctrl+V in the browser).');
    }
    console.log('');
    console.log('Keep this window open while using Gemini on Duty.');
    console.log('Press Ctrl+C or close this window to stop.');
  }

  return { server, token, port: actualPort, host: HOST, mcpManager };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { server, mcpManager } = await startServer();
  const shutdown = () => {
    mcpManager.shutdownAll();
    server.close(() => process.exit(0));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
