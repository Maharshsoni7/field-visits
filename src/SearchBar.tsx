import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { colors } from './theme';

type Props = { value: string; onChange: (text: string) => void };

export function SearchBar({ value, onChange }: Props) {
  return (
    <View style={styles.bar}>
      <Ionicons name="search" size={20} color={colors.black} />
      <TextInput
        accessibilityLabel="Search by shop name"
        placeholder="Search by shop name"
        placeholderTextColor={colors.black}
        value={value}
        onChangeText={onChange}
        autoCorrect={false}
        returnKeyType="search"
        selectionColor={colors.black}
        style={styles.input}
      />
      {value !== '' && (
        <Pressable accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={12} onPress={() => onChange('')}>
          <Ionicons name="close" size={20} color={colors.black} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.black,
    borderRadius: 12,
  },
  input: { flex: 1, minHeight: 48, color: colors.black, fontSize: 16 },
});
