import Ionicons from '@expo/vector-icons/Ionicons';
import { FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { photoUri } from './photos';
import { colors } from './theme';
import { UnsyncedIcon } from './UnsyncedIcon';
import type { Visit } from './visits';

type Props = { visits: Visit[]; emptyText: string; onEdit: (visit: Visit) => void };

// FlatList only draws the rows near the screen, so a very long list stays fast.
export function VisitList({ visits, emptyText, onEdit }: Props) {
  return (
    <FlatList
      data={visits}
      keyExtractor={(visit) => visit.id}
      renderItem={({ item }) => <VisitRow visit={item} onPress={() => onEdit(item)} />}
      ListEmptyComponent={<Text style={styles.empty}>{emptyText}</Text>}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      showsVerticalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.list}
    />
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
      {visit.photo !== '' && <Image source={{ uri: photoUri(visit.photo) }} style={styles.photo} />}
      {visit.note !== '' && <Text style={styles.text}>{visit.note}</Text>}
      <View style={styles.line}>
        <Text style={styles.text}>
          {visit.outcome}, {time}
        </Text>
        <Ionicons name="create-outline" size={24} color={colors.black} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, marginVertical: 16 },
  list: { gap: 12 },
  empty: { color: colors.black, fontSize: 16, textAlign: 'center', marginTop: 48 },
  row: { borderWidth: 1, borderColor: colors.black, borderRadius: 12, padding: 16, gap: 8 },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, minHeight: 24 },
  shop: { flex: 1, color: colors.black, fontSize: 18, fontWeight: '700' },
  photo: { width: '100%', height: 140, borderRadius: 8 },
  text: { flexShrink: 1, color: colors.black, fontSize: 15 },
});
