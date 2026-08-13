import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { ErrorBanner } from '../components/ErrorBanner';
import { TextField } from '../components/TextField';
import { NOTES_MAX, TITLE_MAX } from '../constants/config';
import { useTasks } from '../hooks/useTasks';
import { AppStackParamList } from '../navigation/types';
import { colors, spacing, typography } from '../theme';
import { validateTaskNotes, validateTaskTitle } from '../utils/validation';

type Props = NativeStackScreenProps<AppStackParamList, 'AddTask'>;

export function AddTaskScreen({ navigation }: Props) {
  const { createTask } = useTasks();
  const { width } = useWindowDimensions();
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const maxWidth = Math.min(640, width - spacing.lg * 2);

  const onSave = async () => {
    const titleError = validateTaskTitle(title);
    if (titleError) {
      setError(titleError);
      return;
    }
    const notesError = validateTaskNotes(notes);
    if (notesError) {
      setError(notesError);
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await createTask({
        title: title.trim(),
        notes: notes.trim() || null,
      });
      navigation.goBack();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save task');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom', 'left', 'right']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.form, { maxWidth }]}>
            <Text style={styles.hint}>Title is required. Notes are optional.</Text>
            {error ? <ErrorBanner message={error} /> : null}
            <TextField
              label={`Title (${title.trim().length}/${TITLE_MAX})`}
              value={title}
              onChangeText={setTitle}
              maxLength={TITLE_MAX}
              autoFocus
            />
            <TextField
              label={`Notes (${notes.length}/${NOTES_MAX})`}
              value={notes}
              onChangeText={setNotes}
              maxLength={NOTES_MAX}
              multiline
              style={styles.notes}
            />
            <View style={styles.actions}>
              <Button
                title="Cancel"
                onPress={() => navigation.goBack()}
                variant="secondary"
                disabled={saving}
                style={styles.btn}
              />
              <Button
                title="Save"
                onPress={onSave}
                loading={saving}
                disabled={saving}
                style={styles.btn}
              />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    alignItems: 'center',
    padding: spacing.lg,
  },
  form: { width: '100%' },
  hint: { ...typography.body, color: colors.textMuted, marginBottom: spacing.md },
  notes: { minHeight: 120, textAlignVertical: 'top' },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  btn: { flex: 1 },
});
