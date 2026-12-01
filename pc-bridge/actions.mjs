import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const MAX_LIST_ITEMS = 200;
const MAX_READ_BYTES = 1024 * 1024;
const MAX_READ_CHARS = 12000;
const MAX_CMD_CHARS = 8000;
const CMD_TIMEOUT_MS = 30000;

const PROTECTED_DIRS = [
  process.env.SystemRoot || 'C:\\Windows',
  process.env.ProgramFiles || 'C:\\Program Files',
  process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)',
  process.env.ProgramData || 'C:\\ProgramData',
  'C:\\$Recycle.Bin',
  'C:\\System Volume Information',
].map((dir) => path.resolve(dir).toLowerCase());

const DANGEROUS_COMMAND_PATTERNS = [
  /\bformat\s+[a-z]:/i,
  /\b(del|erase|rd|rmdir)\b.*\\windows\b/i,
  /\bremove-item\b.*\\windows\b/i,
  /\b(reg\s+delete)\b.*\\(hklm|hkey_local_machine)\\(system|software\\microsoft\\windows)/i,
  /\bbcdedit\b/i,
  /\bdiskpart\b/i,
  /\bshutdown\b/i,
];

let specialFoldersCache = null;

async function getSpecialFolders() {
  if (specialFoldersCache) return specialFoldersCache;

  const home = os.homedir();
  const fallback = {
    home,
    desktop: path.join(home, 'Desktop'),
    documents: path.join(home, 'Documents'),
    downloads: path.join(home, 'Downloads'),
    pictures: path.join(home, 'Pictures'),
    music: path.join(home, 'Music'),
    videos: path.join(home, 'Videos'),
  };

  try {
    const psScript = [
      "$d = [Environment]::GetFolderPath('Desktop')",
      "$m = [Environment]::GetFolderPath('MyDocuments')",
      "$p = [Environment]::GetFolderPath('MyPictures')",
      "$u = [Environment]::GetFolderPath('MyMusic')",
      "$v = [Environment]::GetFolderPath('MyVideos')",
      "$dl = (New-Object -ComObject Shell.Application).NameSpace('shell:Downloads').Self.Path",
      'Write-Output "$d|$m|$dl|$p|$u|$v"',
    ].join('; ');

    const { stdout } = await execFileAsync('powershell.exe', ['-NoProfile', '-Command', psScript], {
      timeout: 5000,
    });
    const parts = stdout.trim().split('|');
    if (parts.length >= 6) {
      if (parts[0]) fallback.desktop = parts[0];
      if (parts[1]) fallback.documents = parts[1];
      if (parts[2]) fallback.downloads = parts[2];
      if (parts[3]) fallback.pictures = parts[3];
      if (parts[4]) fallback.music = parts[4];
      if (parts[5]) fallback.videos = parts[5];
    }
  } catch {
    // Tetap gunakan alamat standar user jika PowerShell gagal membaca folder shell.
  }

  specialFoldersCache = fallback;
  return fallback;
}

export async function resolveUserPath(rawInput) {
  if (!rawInput || typeof rawInput !== 'string') {
    throw new Error('Lokasi folder atau file belum diisi.');
  }

  const trimmed = rawInput.trim().replace(/^["']|["']$/g, '');
  const folders = await getSpecialFolders();

  const aliasMap = {
    home: folders.home,
    '~': folders.home,
    desktop: folders.desktop,
    documents: folders.documents,
    dokumen: folders.documents,
    downloads: folders.downloads,
    unduhan: folders.downloads,
    pictures: folders.pictures,
    gambar: folders.pictures,
    music: folders.music,
    musik: folders.music,
    videos: folders.videos,
    video: folders.videos,
  };

  const normalizedSlashes = trimmed.replace(/\//g, '\\');
  const firstSlash = normalizedSlashes.indexOf('\\');
  const head = (firstSlash === -1 ? normalizedSlashes : normalizedSlashes.slice(0, firstSlash)).toLowerCase();
  const tail = firstSlash === -1 ? '' : normalizedSlashes.slice(firstSlash + 1);

  if (aliasMap[head]) {
    return path.resolve(tail ? path.join(aliasMap[head], tail) : aliasMap[head]);
  }

  return path.resolve(trimmed);
}

export function isProtectedWritePath(targetPath) {
  const normalized = path.resolve(targetPath).toLowerCase();
  return PROTECTED_DIRS.some(
    (protectedDir) => normalized === protectedDir || normalized.startsWith(protectedDir + path.sep)
  );
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function listFolder(data) {
  const resolved = await resolveUserPath(data?.lokasi);
  const entries = await fs.readdir(resolved, { withFileTypes: true });

  const items = [];
  for (const entry of entries.slice(0, MAX_LIST_ITEMS)) {
    const fullPath = path.join(resolved, entry.name);
    let sizeText = '';
    if (entry.isFile()) {
      try {
        const stat = await fs.stat(fullPath);
        sizeText = ` (${formatBytes(stat.size)})`;
      } catch {
        sizeText = '';
      }
    }
    const label = entry.isDirectory() ? '[Folder]' : '[File]';
    items.push(`${label} ${entry.name}${sizeText}`);
  }

  const truncatedNote =
    entries.length > MAX_LIST_ITEMS
      ? `\n...dan ${entries.length - MAX_LIST_ITEMS} item lainnya tidak ditampilkan.`
      : '';

  return {
    lokasi: resolved,
    ringkasanHasil: `Isi folder ${resolved} (${entries.length} item):\n${items.join('\n') || '(Folder kosong)'}${truncatedNote}`,
  };
}

async function readFileContent(data) {
  const resolved = await resolveUserPath(data?.lokasi);
  const stat = await fs.stat(resolved);

  if (!stat.isFile()) {
    throw new Error('Alamat yang diminta bukan berupa file.');
  }
  if (stat.size > MAX_READ_BYTES) {
    throw new Error(`Ukuran file terlalu besar (${formatBytes(stat.size)}). Batas baca adalah 1 MB.`);
  }

  const buffer = await fs.readFile(resolved);
  if (buffer.includes(0)) {
    throw new Error('File ini bukan file teks (kemungkinan file program, gambar, atau dokumen biner).');
  }

  let text = buffer.toString('utf8');
  let note = '';
  if (text.length > MAX_READ_CHARS) {
    text = text.slice(0, MAX_READ_CHARS);
    note = '\n\n[Catatan: Isi file terpotong karena melebihi batas panjang obrolan.]';
  }

  return {
    lokasi: resolved,
    ringkasanHasil: `Isi file ${resolved}:\n\n${text}${note}`,
  };
}

async function writeFileContent(data) {
  const resolved = await resolveUserPath(data?.lokasi);
  if (isProtectedWritePath(resolved)) {
    throw new Error(`Ditolak oleh pengaman: folder sistem Windows (${resolved}) tidak boleh diubah.`);
  }
  if (typeof data?.isi !== 'string') {
    throw new Error('Isi teks yang akan ditulis ke file belum disertakan.');
  }

  await fs.mkdir(path.dirname(resolved), { recursive: true });
  await fs.writeFile(resolved, data.isi, 'utf8');

  return {
    lokasi: resolved,
    ringkasanHasil: `Berhasil menyimpan file ke ${resolved} (${data.isi.length} karakter).`,
  };
}

async function openApplication(data) {
  const rawTarget = data?.target;
  if (!rawTarget || typeof rawTarget !== 'string') {
    throw new Error('Nama aplikasi atau alamat file yang ingin dibuka belum diisi.');
  }

  let target = rawTarget.trim();
  if (/[\r\n;&|`$]/.test(target)) {
    throw new Error('Target aplikasi mengandung karakter yang tidak diizinkan.');
  }

  // Jika tampak seperti pintasan folder atau alamat file, selesaikan lokasinya terlebih dulu.
  if (target.includes('\\') || target.includes('/') || /^(desktop|documents|downloads|pictures|music|videos|home)$/i.test(target)) {
    target = await resolveUserPath(target);
  }

  await execFileAsync(
    'powershell.exe',
    ['-NoProfile', '-Command', 'Start-Process', '-FilePath', target],
    { timeout: 10000 }
  );

  return {
    target,
    ringkasanHasil: `Berhasil membuka: ${target}`,
  };
}

async function runWindowsCommand(data) {
  const command = data?.perintah;
  if (!command || typeof command !== 'string' || !command.trim()) {
    throw new Error('Perintah Windows yang ingin dijalankan masih kosong.');
  }

  if (DANGEROUS_COMMAND_PATTERNS.some((pattern) => pattern.test(command))) {
    throw new Error('Ditolak oleh pengaman: perintah terdeteksi berisiko merusak sistem Windows.');
  }

  const { stdout, stderr } = await execFileAsync(
    'powershell.exe',
    ['-NoProfile', '-Command', command],
    { timeout: CMD_TIMEOUT_MS, maxBuffer: 1024 * 1024 }
  );

  let output = [stdout?.trim(), stderr?.trim() ? `Pesan error:\n${stderr.trim()}` : '']
    .filter(Boolean)
    .join('\n\n');

  if (!output) {
    output = '(Perintah selesai dijalankan tanpa keluaran teks.)';
  }
  if (output.length > MAX_CMD_CHARS) {
    output = `${output.slice(0, MAX_CMD_CHARS)}\n\n[Keluaran terpotong karena terlalu panjang.]`;
  }

  return {
    ringkasanHasil: output,
  };
}

const ACTION_HANDLERS = {
  lihat_folder: listFolder,
  baca_file: readFileContent,
  tulis_file: writeFileContent,
  buka_aplikasi: openApplication,
  jalankan_perintah: runWindowsCommand,
};

export async function executeAction(payload) {
  const aksi = payload?.aksi;
  const handler = ACTION_HANDLERS[aksi];
  if (!handler) {
    throw new Error(`Nama aksi "${aksi || ''}" tidak dikenal.`);
  }
  return handler(payload.data || {});
}

export { getSpecialFolders };
