import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import App from '../../App';
import { receivedCount, sendVisit } from '../fakeServer';
import { getTodaysVisits } from '../db';

// Runs the app's real SQL, using the SQLite that ships with Node instead of the phone's.
jest.mock('expo-sqlite', () => ({
  openDatabaseSync: () => {
    const { DatabaseSync } = require('node:sqlite');
    const db = new DatabaseSync(':memory:');
    return {
      execSync: (sql: string) => db.exec(sql),
      runAsync: async (sql: string, ...params: unknown[]) => db.prepare(sql).run(...params),
      getAllAsync: async (sql: string, ...params: unknown[]) => db.prepare(sql).all(...params),
    };
  },
}));
jest.mock('expo-crypto', () => ({ randomUUID: () => require('node:crypto').randomUUID() }));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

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
  await fireEvent.press(screen.getByText('Save visit'));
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
  expect(receivedCount()).toBe(0);

  await act(async () => setOnline(true));
  await waitFor(() => expect(screen.queryByLabelText('Not synced')).toBeNull(), wait);
  expect(screen.getByText('Corner Store')).toBeTruthy();
  expect(receivedCount()).toBe(1);

  // A resend after a lost reply must not create a duplicate on the server.
  const [visit] = await getTodaysVisits();
  await sendVisit(visit);
  expect(receivedCount()).toBe(1);
}, 20_000);

test('the form asks for a shop name and outcome', async () => {
  await render(<App />);
  await fireEvent.press(screen.getByText('Log a visit'));
  await fireEvent.press(screen.getByText('Save visit'));
  expect(screen.getByText('Add a shop name and pick an outcome.')).toBeTruthy();
});
