export const OUTCOMES = ['Order placed', 'No order', 'Follow up', 'Shop closed'] as const;
export type Outcome = (typeof OUTCOMES)[number];

// waiting: saved on the phone, server does not have it yet. synced: server has it.
export type SyncStatus = 'waiting' | 'synced';

export type VisitInput = {
  shopName: string;
  outcome: Outcome;
  note: string;
  photo: string; // file name, or empty when there is no photo
};

export type Visit = VisitInput & {
  id: string; // made on the phone, so the server can spot a visit it already has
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
