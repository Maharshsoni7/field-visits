import { BATCH_SIZE, createSync, retryDelay, SEND_TIMEOUT_MS } from '../sync';
import { dayRange, type Visit } from '../visits';

function makeVisit(id: string): Visit {
  return { id, shopName: `Shop ${id}`, outcome: 'No order', note: '', photo: '', createdAt: 0, status: 'waiting' };
}

function setup(send: (visit: Visit) => Promise<void>, ids = ['a'], isOnline = async () => true) {
  const visits = ids.map(makeVisit);
  const sync = createSync({
    isOnline,
    getUnsynced: async () => visits.filter((visit) => visit.status !== 'synced'),
    markSynced: async (sent) => {
      visits.find((visit) => visit.id === sent.id)!.status = 'synced';
    },
    send,
    onChange: () => {},
  });
  const statuses = () => visits.map((visit) => visit.status);
  return { visits, sync, statuses };
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test('a failed visit is kept and retried until it syncs', async () => {
  const send = jest.fn().mockRejectedValueOnce(new Error('No signal')).mockResolvedValue(undefined);
  const { sync, statuses } = setup(send);

  await sync.syncNow();
  expect(statuses()).toEqual(['waiting']);

  await jest.advanceTimersByTimeAsync(retryDelay(0));
  expect(statuses()).toEqual(['synced']);
  expect(send).toHaveBeenCalledTimes(2);
});

test('one failing visit does not block the others', async () => {
  const { sync, statuses } = setup(
    async (visit) => {
      if (visit.id === 'a') throw new Error('Rejected');
    },
    ['a', 'b'],
  );

  await sync.syncNow();
  expect(statuses()).toEqual(['waiting', 'synced']);
  sync.stop();
});

test('a request that never answers times out and stays unsynced', async () => {
  const { sync, statuses } = setup(() => new Promise(() => {}));

  const run = sync.syncNow();
  await jest.advanceTimersByTimeAsync(SEND_TIMEOUT_MS);
  await run;
  expect(statuses()).toEqual(['waiting']);
  sync.stop();
});

test('a visit logged during a sync is sent too, and nothing is sent twice', async () => {
  let finishFirst = () => {};
  const send = jest
    .fn()
    .mockImplementationOnce(() => new Promise<void>((resolve) => (finishFirst = resolve)))
    .mockResolvedValue(undefined);
  const { visits, sync, statuses } = setup(send);

  const run = sync.syncNow();
  await jest.advanceTimersByTimeAsync(0);
  visits.push(makeVisit('b'));
  await sync.syncNow(); // returns at once because a run is in progress
  finishFirst();
  await run;

  expect(statuses()).toEqual(['synced', 'synced']);
  expect(send.mock.calls.map(([visit]) => visit.id)).toEqual(['a', 'b']);
});

test('a backlog of 1000 visits all syncs, only a few at a time', async () => {
  let sending = 0;
  let mostAtOnce = 0;
  const ids = Array.from({ length: 1000 }, (_, i) => String(i));
  const { sync, statuses } = setup(async () => {
    sending += 1;
    mostAtOnce = Math.max(mostAtOnce, sending);
    await Promise.resolve();
    sending -= 1;
  }, ids);

  await sync.syncNow();
  expect(statuses().every((status) => status === 'synced')).toBe(true);
  expect(mostAtOnce).toBe(BATCH_SIZE);
});

test('nothing is sent while offline', async () => {
  const send = jest.fn();
  const { sync, statuses } = setup(send, ['a', 'b'], async () => false);

  await sync.syncNow();
  expect(send).not.toHaveBeenCalled();
  expect(statuses()).toEqual(['waiting', 'waiting']);
  sync.stop();
});

test('retry gaps grow and stop at one minute', () => {
  expect([0, 1, 2, 10].map(retryDelay)).toEqual([2_000, 4_000, 8_000, 60_000]);
});

test('today runs from local midnight to the next midnight', () => {
  const { start, end } = dayRange(new Date(2026, 11, 31, 18, 30));
  expect(new Date(start)).toEqual(new Date(2026, 11, 31));
  expect(new Date(end)).toEqual(new Date(2027, 0, 1));
});
