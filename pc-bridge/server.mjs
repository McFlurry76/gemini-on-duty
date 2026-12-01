import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { executeAction, getSpecialFolders } from './actions.mjs';
import { HistoryStore } from './history.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = 38471;
const HOST = '127.0.0.1';
const TOKEN_FILE = path.join(__dirname, 'pairing.json');
const HISTORY_FILE = path.join(__dirname, 'history.json');

const history = new HistoryStore(HISTORY_FILE);

async function loadOrCreateToken() {
  try {
    const raw = await fs.readFile(TOKEN_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed?.token && typeof parsed.token === 'string') {
      return parsed.token;
    }
  } catch {
    // Buat kode pasangan baru jika file belum ada.
  }

  const token = crypto.randomBytes(16).toString('hex');
  await fs.writeFile(TOKEN_FILE, JSON.stringify({ token }, null, 2), 'utf8');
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

export async function startServer() {
  const token = await loadOrCreateToken();
  const folders = await getSpecialFolders();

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
        const result = await executeAction(body);
        await history.append({
          aksi: body.aksi,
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

  await new Promise((resolve) => server.listen(PORT, HOST, resolve));
  const copied = await copyTokenToClipboard(token);

  console.log('==============================================');
  console.log('           Gemini on Duty is ACTIVE           ');
  console.log('==============================================');
  console.log(`Local address : http://${HOST}:${PORT}`);
  console.log(`Pairing code  : ${token}`);
  if (copied) {
    console.log('Pairing code copied to clipboard (press Ctrl+V in the browser).');
  }
  console.log('');
  console.log('Keep this window open while using Gemini on Duty.');
  console.log('Press Ctrl+C or close this window to stop.');

  return { server, token, port: PORT, host: HOST };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  startServer();
}
