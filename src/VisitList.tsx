import { FlatList, StyleSheet, Text, View } from 'react-native';

import { colors } from './theme';
import { UnsyncedIcon } from './UnsyncedIcon';
import type { Visit } from './visits';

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
      <View style={styles.heading}>
        <Text style={styles.shop}>{visit.shopName}</Text>
        {visit.status !== 'synced' && <UnsyncedIcon />}
      </View>
      <Text style={styles.text}>
        {visit.outcome}, {time}
      </Text>
      {visit.note !== '' && <Text style={styles.text}>{visit.note}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 12, paddingVertical: 16 },
  row: { borderWidth: 2, borderColor: colors.black, borderRadius: 8, padding: 14, gap: 6 },
  heading: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  shop: { color: colors.black, fontSize: 18, fontWeight: '700', flexShrink: 1 },
  text: { color: colors.black, fontSize: 16 },
});
