import { randomUUID } from 'expo-crypto';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Modal, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { Button } from './src/Button';
import { addVisit, getTodaysVisits, getUnsyncedVisits, setStatus } from './src/db';
import { sendVisit, setSignal } from './src/fakeServer';
import { createSync } from './src/sync';
import { colors } from './src/theme';
import { VisitForm, type VisitInput } from './src/VisitForm';
import { VisitList } from './src/VisitList';
import type { Visit } from './src/visits';

export default function App() {
  const [visits, setVisits] = useState<Visit[]>([]);
  const [unsyncedCount, setUnsyncedCount] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [signalOn, setSignalOn] = useState(true);
  const [syncNow, setSyncNow] = useState<() => Promise<void>>();

  // The database is the source of truth. The screen only shows what is saved there.
  const refresh = useCallback(async () => {
    try {
      const [today, unsynced] = await Promise.all([getTodaysVisits(), getUnsyncedVisits()]);
      setVisits(today);
      setUnsyncedCount(unsynced.length);
    } catch (error) {
      console.warn('Could not read saved visits', error);
    }
  }, []);

  useEffect(() => {
    const sync = createSync({
      getUnsynced: getUnsyncedVisits,
      setStatus,
      send: sendVisit,
      onChange: refresh,
    });
    setSyncNow(() => sync.syncNow);
    refresh();
    sync.syncNow();

    // Timers pause in the background, so try again whenever the agent reopens the app.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      refresh();
      sync.syncNow();
    });
    return () => {
      subscription.remove();
      sync.stop();
    };
  }, [refresh]);

  async function saveVisit(input: VisitInput) {
    // Save on the phone first. Sending happens afterwards and may fail safely.
    await addVisit({ ...input, id: randomUUID(), createdAt: Date.now(), status: 'waiting' });
    setFormOpen(false);
    refresh();
    syncNow?.();
  }

  function toggleSignal() {
    const next = !signalOn;
    setSignalOn(next);
    setSignal(next);
    if (next) syncNow?.();
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <SafeAreaView style={styles.screen}>
        <Text style={styles.title}>Today's visits</Text>
        <Text style={styles.summary}>
          {unsyncedCount === 0 ? 'Everything is synced.' : `${unsyncedCount} saved on phone, not synced yet.`}
        </Text>
        <View style={styles.actions}>
          <Button
            label={signalOn ? 'Signal: on' : 'Signal: off'}
            filled={signalOn}
            onPress={toggleSignal}
          />
          {unsyncedCount > 0 && <Button label="Retry now" onPress={() => syncNow?.()} />}
        </View>
        <VisitList visits={visits} />
        <Button label="Log a visit" filled onPress={() => setFormOpen(true)} />
      </SafeAreaView>

      <Modal visible={formOpen} animationType="slide" onRequestClose={() => setFormOpen(false)}>
        <SafeAreaProvider>
          <SafeAreaView style={styles.form}>
            <VisitForm onSave={saveVisit} onCancel={() => setFormOpen(false)} />
          </SafeAreaView>
        </SafeAreaProvider>
      </Modal>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white, paddingHorizontal: 20, paddingBottom: 12 },
  form: { flex: 1, backgroundColor: colors.white },
  title: { color: colors.black, fontSize: 28, fontWeight: '700', marginTop: 16 },
  summary: { color: colors.black, fontSize: 16, marginTop: 4 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 12 },
});
