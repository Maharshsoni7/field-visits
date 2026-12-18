import { openDatabaseSync } from 'expo-sqlite';

import { dayRange, type Visit, type VisitInput } from './visits';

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

/** An edited visit goes back to waiting, so the change is sent too. */
export async function updateVisit(id: string, input: VisitInput): Promise<void> {
  await db.runAsync(
    "UPDATE visits SET shopName = ?, outcome = ?, note = ?, status = 'waiting' WHERE id = ?",
    input.shopName,
    input.outcome,
    input.note,
    id,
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

export async function countUnsyncedVisits(): Promise<number> {
  const [row] = await db.getAllAsync<{ total: number }>(
    "SELECT COUNT(*) AS total FROM visits WHERE status != 'synced'",
  );
  return row.total;
}

/**
 * Takes the visit as it was sent. If it was edited while sending, nothing matches here,
 * so it stays waiting and the new version is sent next.
 */
export async function markSynced(sent: Visit): Promise<void> {
  await db.runAsync(
    "UPDATE visits SET status = 'synced' WHERE id = ? AND shopName = ? AND outcome = ? AND note = ?",
    sent.id,
    sent.shopName,
    sent.outcome,
    sent.note,
  );
}
