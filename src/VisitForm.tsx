import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button } from './Button';
import { colors } from './theme';
import { OUTCOMES, type Outcome } from './visits';

export type VisitInput = { shopName: string; outcome: Outcome; note: string };

type Props = {
  onSave: (input: VisitInput) => Promise<void>;
  onCancel: () => void;
};

export function VisitForm({ onSave, onCancel }: Props) {
  const [shopName, setShopName] = useState('');
  const [outcome, setOutcome] = useState<Outcome>();
  const [note, setNote] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  async function save() {
    if (!shopName.trim() || !outcome) {
      setMessage('Add a shop name and pick an outcome.');
      return;
    }
    setSaving(true);
    try {
      await onSave({ shopName: shopName.trim(), outcome, note: note.trim() });
    } catch {
      // Keep the form open so nothing the agent typed is lost.
      setMessage('Could not save on this phone. Please try again.');
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Log a visit</Text>

        <Text style={styles.label}>Shop name</Text>
        <TextInput
          accessibilityLabel="Shop name"
          value={shopName}
          onChangeText={setShopName}
          selectionColor={colors.black}
          style={styles.input}
        />

        <Text style={styles.label}>Outcome</Text>
        <View style={styles.outcomes}>
          {OUTCOMES.map((option) => (
            <Button
              key={option}
              label={option}
              filled={option === outcome}
              selected={option === outcome}
              onPress={() => setOutcome(option)}
            />
          ))}
        </View>

        <Text style={styles.label}>Note (optional)</Text>
        <TextInput
          accessibilityLabel="Note"
          value={note}
          onChangeText={setNote}
          multiline
          selectionColor={colors.black}
          style={[styles.input, styles.note]}
        />

        {message !== '' && (
          <Text accessibilityRole="alert" style={styles.message}>
            {message}
          </Text>
        )}

        <Button label={saving ? 'Saving...' : 'Save visit'} filled disabled={saving} onPress={save} />
        <Button label="Cancel" disabled={saving} onPress={onCancel} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { padding: 20, gap: 12 },
  title: { color: colors.black, fontSize: 28, fontWeight: '700' },
  label: { color: colors.black, fontSize: 16, fontWeight: '600', marginTop: 8 },
  input: {
    color: colors.black,
    fontSize: 16,
    minHeight: 48,
    borderWidth: 2,
    borderColor: colors.black,
    borderRadius: 8,
    padding: 12,
  },
  note: { minHeight: 96, textAlignVertical: 'top' },
  outcomes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  message: { color: colors.black, fontSize: 16, fontWeight: '700' },
});
