import { FlatList, StyleSheet, Text, View } from 'react-native';

import { colors } from './theme';
import type { SyncStatus, Visit } from './visits';

const STATUS_LABEL: Record<SyncStatus, string> = {
  waiting: 'Waiting to sync',
  failed: 'Failed, will retry',
  synced: 'Synced',
};

export function VisitList({ visits }: { visits: Visit[] }) {
  return (
    <FlatList
      data={visits}
      keyExtractor={(visit) => visit.id}
      contentContainerStyle={styles.list}
      ListEmptyComponent={<Text style={styles.text}>No visits yet today.</Text>}
      renderItem={({ item }) => <VisitRow visit={item} />}
    />
  );
}

function VisitRow({ visit }: { visit: Visit }) {
  const time = new Date(visit.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return (
    <View style={styles.row}>
      <Text style={styles.shop}>{visit.shopName}</Text>
      <Text style={styles.text}>
        {visit.outcome}, {time}
      </Text>
      {visit.note !== '' && <Text style={styles.text}>{visit.note}</Text>}
      <View style={[styles.badge, visit.status === 'synced' && styles.syncedBadge]}>
        <Text style={[styles.badgeText, visit.status === 'synced' && styles.syncedText]}>
          {STATUS_LABEL[visit.status]}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 12, paddingVertical: 16 },
  row: { borderWidth: 2, borderColor: colors.black, borderRadius: 8, padding: 14, gap: 6 },
  shop: { color: colors.black, fontSize: 18, fontWeight: '700' },
  text: { color: colors.black, fontSize: 16 },
  badge: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: colors.black,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  syncedBadge: { backgroundColor: colors.black },
  badgeText: { color: colors.black, fontSize: 14, fontWeight: '600' },
  syncedText: { color: colors.white },
});
