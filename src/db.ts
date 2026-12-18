import { openDatabaseSync } from 'expo-sqlite';

import { dayRange, type SyncStatus, type Visit } from './visits';

const db = openDatabaseSync('visits.db');

db.execSync(`
  CREATE TABLE IF NOT EXISTS visits (
    id TEXT PRIMARY KEY NOT NULL,
    shopName TEXT NOT NULL,
    outcome TEXT NOT NULL,
    note TEXT NOT NULL,
    createdAt INTEGER NOT NULL,
    status TEXT NOT NULL
  );
`);

export async function addVisit(visit: Visit): Promise<void> {
  await db.runAsync(
    'INSERT INTO visits (id, shopName, outcome, note, createdAt, status) VALUES (?, ?, ?, ?, ?, ?)',
    visit.id,
    visit.shopName,
    visit.outcome,
    visit.note,
    visit.createdAt,
    visit.status,
  );
}

export function getTodaysVisits(): Promise<Visit[]> {
  const { start, end } = dayRange(new Date());
  return db.getAllAsync<Visit>(
    'SELECT * FROM visits WHERE createdAt >= ? AND createdAt < ? ORDER BY createdAt DESC',
    start,
    end,
  );
}

/** Everything not synced yet, from any day, so yesterday's unsent visits still go out. */
export function getUnsyncedVisits(): Promise<Visit[]> {
  return db.getAllAsync<Visit>("SELECT * FROM visits WHERE status != 'synced' ORDER BY createdAt");
}

export async function setStatus(id: string, status: SyncStatus): Promise<void> {
  await db.runAsync('UPDATE visits SET status = ? WHERE id = ?', status, id);
}
