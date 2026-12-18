import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, type ScrollViewInstance, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button } from './Button';
import { PhotoField } from './PhotoField';
import { colors } from './theme';
import { OUTCOMES, type Outcome, type VisitInput } from './visits';

type Props = {
  initial?: VisitInput; // set when editing
  onSave: (input: VisitInput) => Promise<void>;
  onCancel: () => void;
};

export function VisitForm({ initial, onSave, onCancel }: Props) {
  const [shopName, setShopName] = useState(initial?.shopName ?? '');
  const [outcome, setOutcome] = useState<Outcome | undefined>(initial?.outcome);
  const [note, setNote] = useState(initial?.note ?? '');
  const [photo, setPhoto] = useState(initial?.photo ?? '');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  // The keyboard would hide the note, the last field, so scroll it into view.
  const scroll = useRef<ScrollViewInstance>(null);
  const noteFocused = useRef(false);
  function showNote() {
    if (noteFocused.current) scroll.current?.scrollToEnd();
  }

  async function save() {
    if (!shopName.trim() || !outcome) {
      setMessage('Add a shop name and pick an outcome.');
      return;
    }
    setSaving(true);
    try {
      await onSave({ shopName: shopName.trim(), outcome, note: note.trim(), photo });
    } catch {
      // Keep the form open so nothing the agent typed is lost.
      setMessage('Could not save on this phone. Please try again.');
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        ref={scroll}
        showsVerticalScrollIndicator={false}
        style={styles.fill}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        onLayout={showNote} // runs when the keyboard opens and shrinks this area
      >
        <Text style={styles.title}>{initial ? 'Edit visit' : 'Log a visit'}</Text>

        <Text style={styles.label}>Shop name</Text>
        <TextInput
          accessibilityLabel="Shop name"
          value={shopName}
          onChangeText={setShopName}
          returnKeyType="done"
          selectionColor={colors.black}
          style={styles.input}
        />

        <Text style={styles.label}>Outcome</Text>
        <View style={styles.outcomes}>
          {OUTCOMES.map((option) => (
            <View key={option} style={styles.outcome}>
              <Button
                label={option}
                filled={option === outcome}
                selected={option === outcome}
                onPress={() => setOutcome(option)}
              />
            </View>
          ))}
        </View>

        <Text style={styles.label}>Shop front photo (optional)</Text>
        <PhotoField photo={photo} onChange={setPhoto} onError={setMessage} />

        <Text style={styles.label}>Note (optional)</Text>
        <TextInput
          accessibilityLabel="Note"
          value={note}
          onChangeText={setNote}
          onFocus={() => {
            noteFocused.current = true;
            showNote();
          }}
          onBlur={() => {
            noteFocused.current = false;
          }}
          multiline
          selectionColor={colors.black}
          style={[styles.input, styles.note]}
        />
      </ScrollView>

      <View style={styles.footer}>
        {message !== '' && (
          <Text accessibilityRole="alert" style={styles.message}>
            {message}
          </Text>
        )}

        <View style={styles.actions}>
          <View style={styles.fill}>
            <Button label="Cancel" disabled={saving} onPress={onCancel} />
          </View>
          <View style={styles.fill}>
            <Button label="Save" filled disabled={saving} onPress={save} />
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 20 },
  title: { color: colors.black, fontSize: 28, fontWeight: '700' },
  label: { color: colors.black, fontSize: 16, fontWeight: '600', marginTop: 24, marginBottom: 8 },
  input: {
    color: colors.black,
    fontSize: 16,
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.black,
    borderRadius: 12,
    padding: 12,
  },
  // Fixed height: a long note scrolls inside the box, so the line being typed stays visible.
  note: { height: 130, textAlignVertical: 'top' },
  outcomes: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  outcome: { flexBasis: '40%', flexGrow: 1 }, // two equal columns
  footer: { paddingHorizontal: 20, paddingVertical: 12, gap: 12 },
  actions: { flexDirection: 'row', gap: 12 },
  message: { color: colors.black, fontSize: 16, fontWeight: '700' },
});
