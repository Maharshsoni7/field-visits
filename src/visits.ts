export const OUTCOMES = ['Order placed', 'No order', 'Follow up', 'Shop closed'] as const;
export type Outcome = (typeof OUTCOMES)[number];

// waiting: saved, not sent yet. failed: last try failed, will be retried. synced: server has it.
export type SyncStatus = 'waiting' | 'failed' | 'synced';

export type Visit = {
  id: string; // made on the phone, so the server can spot a visit it already has
  shopName: string;
  outcome: Outcome;
  note: string;
  createdAt: number; // epoch milliseconds
  status: SyncStatus;
};

/** Start and end of the local calendar day, as epoch milliseconds. The end is exclusive. */
export function dayRange(now: Date): { start: number; end: number } {
  const year = now.getFullYear();
  const month = now.getMonth();
  const day = now.getDate();
  return {
    start: new Date(year, month, day).getTime(),
    end: new Date(year, month, day + 1).getTime(),
  };
}
