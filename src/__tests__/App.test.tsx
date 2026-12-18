import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import App from '../../App';
import { receivedVisits, sendVisit } from '../fakeServer';
import { addVisit, getTodaysVisits, markSynced, updateVisit } from '../db';

// Runs the app's real SQL, using the SQLite that ships with Node instead of the phone's.
jest.mock('expo-sqlite', () => ({
  openDatabaseSync: () => {
    const { DatabaseSync } = require('node:sqlite');
    const db = new DatabaseSync(':memory:');
    return {
      execSync: (sql: string) => db.exec(sql),
      runAsync: async (sql: string, ...params: unknown[]) => db.prepare(sql).run(...params),
      getAllSync: (sql: string) => db.prepare(sql).all(),
      getAllAsync: async (sql: string, ...params: unknown[]) => db.prepare(sql).all(...params),
    };
  },
}));
jest.mock('expo-crypto', () => ({ randomUUID: () => require('node:crypto').randomUUID() }));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

// The photo library returns a temporary file. Copies are recorded instead of written.
const mockCopied: string[] = [];
jest.mock('expo-device', () => ({ isDevice: false }));
const mockLaunchCamera = jest.fn();
jest.mock('expo-image-picker', () => ({
  launchCameraAsync: () => mockLaunchCamera(),
  launchImageLibraryAsync: async () => ({ canceled: false, assets: [{ uri: 'file:///tmp/shop.jpg' }] }),
  requestCameraPermissionsAsync: async () => ({ granted: true }),
}));
jest.mock('expo-file-system', () => ({
  Paths: { document: 'file:///documents' },
  File: class {
    uri: string;
    extension = '.jpg';
    constructor(...parts: string[]) {
      this.uri = parts.join('/');
    }
    async copy(to: { uri: string }) {
      mockCopied.push(to.uri);
    }
  },
}));

let mockOnline = true;
const mockListeners = new Set<(state: { isInternetReachable: boolean }) => void>();
jest.mock('expo-network', () => ({
  getNetworkStateAsync: async () => ({ isInternetReachable: mockOnline }),
  addNetworkStateListener: (listener: (state: { isInternetReachable: boolean }) => void) => {
    mockListeners.add(listener);
    return { remove: () => mockListeners.delete(listener) };
  },
}));

function setOnline(online: boolean) {
  mockOnline = online;
  mockListeners.forEach((listener) => listener({ isInternetReachable: online }));
}

const wait = { timeout: 4_000 };

async function logVisit(shopName: string) {
  await fireEvent.press(screen.getByText('Log a visit'));
  await fireEvent.changeText(screen.getByLabelText('Shop name'), shopName);
  await fireEvent.press(screen.getByText('Order placed'));
  await fireEvent.press(screen.getByText('Save'));
  await waitFor(() => expect(screen.getByText(shopName)).toBeTruthy(), wait);
}

test('a visit logged with no internet survives a restart and syncs when it returns', async () => {
  setOnline(false);
  const firstRun = await render(<App />);
  await logVisit('Corner Store');
  expect(screen.getByText('1 not synced yet')).toBeTruthy();

  // Close the app and open it again. Only the database carries over.
  await firstRun.unmount();
  await render(<App />);
  await waitFor(() => expect(screen.getByText('Corner Store')).toBeTruthy(), wait);
  expect(screen.getAllByLabelText('Not synced')).toHaveLength(2); // the summary and the visit
  expect(receivedVisits()).toHaveLength(0);

  await act(async () => setOnline(true));
  await waitFor(() => expect(screen.queryByLabelText('Not synced')).toBeNull(), wait);
  expect(screen.getByText('Corner Store')).toBeTruthy();
  expect(receivedVisits()).toHaveLength(1);

  // A resend after a lost reply must not create a duplicate on the server.
  const [visit] = await getTodaysVisits();
  await sendVisit(visit);
  expect(receivedVisits()).toHaveLength(1);
}, 20_000);

test('the form asks for a shop name and outcome', async () => {
  await render(<App />);
  await fireEvent.press(screen.getByText('Log a visit'));
  await fireEvent.press(screen.getByText('Save'));
  expect(screen.getByText('Add a shop name and pick an outcome.')).toBeTruthy();
});

test('editing a synced visit sends the change without creating a second visit', async () => {
  setOnline(true);
  await render(<App />);
  await logVisit('Old Name');
  await waitFor(() => expect(screen.queryByLabelText('Not synced')).toBeNull(), wait);
  const before = receivedVisits().length;

  await fireEvent.press(screen.getByText('Old Name'));
  expect(screen.getByText('Edit visit')).toBeTruthy();
  expect(screen.getByLabelText('Shop name').props.value).toBe('Old Name');
  await fireEvent.changeText(screen.getByLabelText('Shop name'), 'New Name');
  await fireEvent.press(screen.getByText('Save'));

  await waitFor(() => expect(receivedVisits().map((visit) => visit.shopName)).toContain('New Name'), wait);
  expect(receivedVisits()).toHaveLength(before);
  expect(screen.queryByText('Old Name')).toBeNull();
}, 20_000);

test('a visit edited while it is being sent stays unsynced', async () => {
  const input = { shopName: 'Before', outcome: 'No order', note: '', photo: '' } as const;
  const sent = { ...input, id: 'edited-mid-send', createdAt: Date.now(), status: 'waiting' } as const;
  await addVisit(sent);
  await updateVisit(sent.id, { ...input, shopName: 'After' });
  await markSynced(sent); // the reply for the old version arrives late

  const saved = (await getTodaysVisits()).find((visit) => visit.id === sent.id);
  expect(saved).toMatchObject({ shopName: 'After', status: 'waiting' });
});

test('search filters by shop name, and clearing it shows everything again', async () => {
  const visit = { outcome: 'No order', note: '', photo: '', createdAt: Date.now(), status: 'synced' } as const;
  await addVisit({ ...visit, id: 'search-1', shopName: 'Green Bakery' });
  await addVisit({ ...visit, id: 'search-2', shopName: 'City Books' });
  await render(<App />);
  await waitFor(() => expect(screen.getByText('City Books')).toBeTruthy(), wait);

  const search = screen.getByLabelText('Search by shop name');
  await fireEvent.changeText(search, ' bakery ');
  expect(screen.getByText('Green Bakery')).toBeTruthy();
  expect(screen.queryByText('City Books')).toBeNull();

  await fireEvent.changeText(search, 'zzz');
  expect(screen.getByText('No shops match your search.')).toBeTruthy();

  await fireEvent.press(screen.getByLabelText('Clear search'));
  expect(screen.getByText('City Books')).toBeTruthy();
});

test('a photo is copied to permanent storage, and only its file name is saved', async () => {
  await render(<App />);
  await fireEvent.press(screen.getByText('Log a visit'));
  await fireEvent.press(screen.getByText('Camera')); // opening it on the iOS simulator would crash the app
  expect(await screen.findByText(/Camera not available/)).toBeTruthy();
  expect(mockLaunchCamera).not.toHaveBeenCalled();

  await fireEvent.press(screen.getByText('Library'));
  expect(await screen.findByLabelText('Shop front photo')).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('Shop name'), 'Photo Shop');
  await fireEvent.press(screen.getByText('Order placed'));
  await fireEvent.press(screen.getByText('Save'));
  await waitFor(() => expect(screen.getByText('Photo Shop')).toBeTruthy(), wait);

  const saved = (await getTodaysVisits()).find((visit) => visit.shopName === 'Photo Shop');
  expect(saved?.photo).toMatch(/^[\w-]+\.jpg$/);
  expect(mockCopied).toEqual([`file:///documents/${saved?.photo}`]);
});
