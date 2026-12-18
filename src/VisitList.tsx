import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { colors } from './theme';
import { UnsyncedIcon } from './UnsyncedIcon';
import type { Visit } from './visits';

type Props = { visits: Visit[]; onEdit: (visit: Visit) => void };

// One day of visits is a short list, so a plain ScrollView is enough.
export function VisitList({ visits, onEdit }: Props) {
  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.list}>
      {visits.length === 0 && <Text style={styles.empty}>No visits yet today.</Text>}
      {visits.map((visit) => (
        <VisitRow key={visit.id} visit={visit} onPress={() => onEdit(visit)} />
      ))}
    </ScrollView>
  );
}

function VisitRow({ visit, onPress }: { visit: Visit; onPress: () => void }) {
  const synced = visit.status === 'synced';
  const time = new Date(visit.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Edit ${visit.shopName}, ${visit.outcome}, ${time}${synced ? '' : ', not synced'}`}
      onPress={onPress}
      style={styles.row}
    >
      <View style={styles.line}>
        <Text style={styles.shop}>{visit.shopName}</Text>
        {!synced && <UnsyncedIcon />}
      </View>
      {visit.note !== '' && <Text style={styles.text}>{visit.note}</Text>}
      <View style={styles.line}>
        <Text style={styles.text}>
          {visit.outcome}, {time}
        </Text>
        <Text style={styles.edit}>Edit</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, marginVertical: 16 },
  list: { flexGrow: 1, gap: 12 },
  empty: { color: colors.black, fontSize: 16, textAlign: 'center', marginTop: 48 },
  row: { borderWidth: 1, borderColor: colors.black, borderRadius: 12, padding: 16, gap: 8 },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, minHeight: 24 },
  shop: { flex: 1, color: colors.black, fontSize: 18, fontWeight: '700' },
  text: { flexShrink: 1, color: colors.black, fontSize: 15 },
  edit: { color: colors.black, fontSize: 15, fontWeight: '600', textDecorationLine: 'underline' },
});
