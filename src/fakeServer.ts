import type { Visit } from './visits';

// Stands in for a real API. It lives in memory, so it forgets everything when the app restarts.
const received = new Map<string, Visit>();
let signal = true;

export function setSignal(on: boolean): void {
  signal = on;
}

/** Saving by id means sending the same visit twice does not create a duplicate. */
export async function sendVisit(visit: Visit): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 600));
  if (!signal) throw new Error('No signal');
  received.set(visit.id, visit);
}

export function receivedCount(): number {
  return received.size;
}
