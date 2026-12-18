import { randomUUID } from 'expo-crypto';
import { addNetworkStateListener } from 'expo-network';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Modal, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { Button } from './src/Button';
import { addVisit, countUnsyncedVisits, getTodaysVisits, getUnsyncedVisits, markSynced, updateVisit } from './src/db';
import { isOnline, sendVisit } from './src/fakeServer';
import { keepPhoto } from './src/photos';
import { SearchBar } from './src/SearchBar';
import { createSync } from './src/sync';
import { colors } from './src/theme';
import { UnsyncedIcon } from './src/UnsyncedIcon';
import { VisitForm } from './src/VisitForm';
import { VisitList } from './src/VisitList';
import type { Visit, VisitInput } from './src/visits';

export default function App() {
  const [visits, setVisits] = useState<Visit[]>([]);
  const [unsyncedCount, setUnsyncedCount] = useState(0);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Visit>(); // undefined means a new visit
  const [syncNow, setSyncNow] = useState<() => Promise<void>>();

  // The database is the source of truth. The screen only shows what is saved there.
  const refresh = useCallback(async () => {
    try {
      const [today, unsynced] = await Promise.all([getTodaysVisits(), countUnsyncedVisits()]);
      setVisits(today);
      setUnsyncedCount(unsynced);
    } catch (error) {
      console.warn('Could not read saved visits', error);
    }
  }, []);

  useEffect(() => {
    const sync = createSync({
      isOnline,
      getUnsynced: getUnsyncedVisits,
      markSynced,
      send: sendVisit,
      onChange: refresh,
    });
    setSyncNow(() => sync.syncNow);
    refresh();
    sync.syncNow();

    // Send as soon as the internet comes back, without waiting for the next retry.
    const network = addNetworkStateListener((state) => {
      if (state.isInternetReachable) sync.syncNow();
    });
    // Timers pause in the background, so try again whenever the agent reopens the app.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      refresh();
      sync.syncNow();
    });
    return () => {
      network.remove();
      subscription.remove();
      sync.stop();
    };
  }, [refresh]);

  function openForm(visit?: Visit) {
    setEditing(visit);
    setFormOpen(true);
  }

  async function saveVisit(formInput: VisitInput) {
    // Save on the phone first. Sending happens afterwards and may fail safely.
    const input = { ...formInput, photo: await keepPhoto(formInput.photo) };
    if (editing) {
      await updateVisit(editing.id, input);
    } else {
      await addVisit({ ...input, id: randomUUID(), createdAt: Date.now(), status: 'waiting' });
      setSearch(''); // otherwise an active search could hide the new visit
    }
    setFormOpen(false);
    refresh();
    syncNow?.();
  }

  const query = search.trim().toLowerCase();
  const matches = visits.filter((visit) => visit.shopName.toLowerCase().includes(query));

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <SafeAreaView style={styles.screen}>
        <Text style={styles.title}>Today's visits</Text>
        {unsyncedCount > 0 && (
          <View style={styles.unsynced}>
            <UnsyncedIcon />
            <Text style={styles.unsyncedText}>{unsyncedCount} not synced yet</Text>
            <Button label="Retry now" onPress={() => syncNow?.()} />
          </View>
        )}
        <SearchBar value={search} onChange={setSearch} />
        <VisitList
          visits={matches}
          emptyText={query ? 'No shops match your search.' : 'No visits yet today.'}
          onEdit={openForm}
        />
        <Button label="Log a visit" filled onPress={() => openForm()} />
      </SafeAreaView>

      <Modal visible={formOpen} animationType="slide" onRequestClose={() => setFormOpen(false)}>
        <SafeAreaProvider>
          <SafeAreaView style={styles.form}>
            <VisitForm initial={editing} onSave={saveVisit} onCancel={() => setFormOpen(false)} />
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
  unsynced: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  unsyncedText: { color: colors.black, fontSize: 16, flex: 1 },
});
