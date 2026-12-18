import type { SyncStatus, Visit } from './visits';

const FIRST_RETRY_MS = 2_000;
const MAX_RETRY_MS = 60_000;
export const SEND_TIMEOUT_MS = 10_000;

type Deps = {
  getUnsynced: () => Promise<Visit[]>;
  setStatus: (id: string, status: SyncStatus) => Promise<void>;
  send: (visit: Visit) => Promise<void>;
  onChange: () => void;
};

/** 2s, 4s, 8s... up to one minute. */
export function retryDelay(failedRuns: number): number {
  return Math.min(FIRST_RETRY_MS * 2 ** failedRuns, MAX_RETRY_MS);
}

export function createSync({ getUnsynced, setStatus, send, onChange }: Deps) {
  let running = false;
  let runAgain = false;
  let stopped = false;
  let failedRuns = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  /** Tries every unsynced visit once. One failure does not block the others. */
  async function sendAll(): Promise<boolean> {
    let allSent = true;
    for (const visit of await getUnsynced()) {
      let status: SyncStatus = 'synced';
      try {
        await withTimeout(send(visit));
      } catch {
        status = 'failed';
        allSent = false;
      }
      await setStatus(visit.id, status);
      onChange();
    }
    return allSent;
  }

  async function syncNow(): Promise<void> {
    clearTimeout(timer);
    // Only one run at a time. A visit logged during a run is picked up by one more pass.
    if (running) {
      runAgain = true;
      return;
    }
    running = true;
    let allSent = false;
    try {
      do {
        runAgain = false;
        allSent = await sendAll();
      } while (runAgain && !stopped);
    } catch (error) {
      // Reading or writing the phone's storage failed. Visits stay unsynced and are retried.
      console.warn('Sync run failed', error);
    } finally {
      running = false;
    }

    if (stopped) return;
    if (allSent) {
      failedRuns = 0;
    } else {
      timer = setTimeout(syncNow, retryDelay(failedRuns));
      failedRuns += 1;
    }
  }

  function stop(): void {
    stopped = true;
    clearTimeout(timer);
  }

  return { syncNow, stop };
}

/** A weak signal can leave a request hanging forever, which would block every later visit. */
function withTimeout(request: Promise<void>): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Timed out')), SEND_TIMEOUT_MS);
    request.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}
