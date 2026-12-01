import fs from 'node:fs/promises';
import path from 'node:path';

const MAX_HISTORY_ITEMS = 200;

export class HistoryStore {
  constructor(filePath) {
    this.filePath = filePath;
  }

  async readAll() {
    try {
      const raw = await fs.readFile(this.filePath, 'utf8');
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  async append(entry) {
    const items = await this.readAll();
    const record = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      waktu: new Date().toISOString(),
      ...entry,
    };
    const updated = [record, ...items].slice(0, MAX_HISTORY_ITEMS);
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    await fs.writeFile(this.filePath, JSON.stringify(updated, null, 2), 'utf8');
    return record;
  }
}
