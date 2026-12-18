import { Pressable, StyleSheet, Text } from 'react-native';

import { colors } from './theme';

type Props = {
  label: string;
  onPress: () => void;
  filled?: boolean;
  disabled?: boolean;
  selected?: boolean;
};

export function Button({ label, onPress, filled = false, disabled = false, selected }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, filled && styles.filled]}
    >
      <Text style={[styles.label, filled && styles.filledLabel]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: colors.black,
    borderRadius: 12,
    backgroundColor: colors.white,
  },
  filled: { backgroundColor: colors.black },
  label: { color: colors.black, fontSize: 16, fontWeight: '600' },
  filledLabel: { color: colors.white },
});
