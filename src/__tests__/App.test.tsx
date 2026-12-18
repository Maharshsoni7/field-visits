import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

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

const wait = { timeout: 4_000 };

test('a visit logged with no signal survives a restart and syncs when signal returns', async () => {
  const firstRun = await render(<App />);
  await fireEvent.press(screen.getByText('Signal: on'));
  await fireEvent.press(screen.getByText('Log a visit'));

  await fireEvent.press(screen.getByText('Save visit'));
  expect(screen.getByText('Add a shop name and pick an outcome.')).toBeTruthy();

  await fireEvent.changeText(screen.getByLabelText('Shop name'), 'Corner Store');
  await fireEvent.press(screen.getByText('Order placed'));
  await fireEvent.press(screen.getByText('Save visit'));
  await waitFor(() => expect(screen.getByText('Failed, will retry')).toBeTruthy(), wait);
  expect(receivedCount()).toBe(0);

  // Close the app and open it again. Only the database carries over.
  await firstRun.unmount();
  await render(<App />);
  await waitFor(() => expect(screen.getByText('Corner Store')).toBeTruthy(), wait);

  await fireEvent.press(screen.getByText('Signal: on'));
  await fireEvent.press(screen.getByText('Signal: off'));
  await waitFor(() => expect(screen.getByText('Synced')).toBeTruthy(), wait);
  expect(screen.getByText('Everything is synced.')).toBeTruthy();

  // A resend after a lost reply must not create a duplicate on the server.
  const [visit] = await getTodaysVisits();
  await sendVisit(visit);
  expect(receivedCount()).toBe(1);
}, 20_000);
