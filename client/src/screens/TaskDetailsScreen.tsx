import React, { useEffect, useState } from 'react';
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
import { api, ApiClientError } from '../api/client';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ErrorBanner } from '../components/ErrorBanner';
import { LoadingState } from '../components/LoadingState';
import { TextField } from '../components/TextField';
import { NOTES_MAX, TITLE_MAX } from '../constants/config';
import { useAuth } from '../context/AuthContext';
import { useTasks } from '../context/TasksContext';
import { AppStackParamList } from '../navigation/types';
import { Task } from '../types';
import { colors, spacing, typography } from '../theme';
import {
  formatDateTime,
  friendlyError,
  validateTaskNotes,
  validateTaskTitle,
} from '../utils/validation';

type Props = NativeStackScreenProps<AppStackParamList, 'TaskDetails'>;

export function TaskDetailsScreen({ navigation, route }: Props) {
  const { taskId } = route.params;
  const { getAccessToken } = useAuth();
  const { updateTask, toggleComplete, deleteTask, getTaskById } = useTasks();
  const { width } = useWindowDimensions();
  const cached = getTaskById(taskId);
  const [task, setTask] = useState<Task | null>(cached || null);
  const [title, setTitle] = useState(cached?.title || '');
  const [notes, setNotes] = useState(cached?.notes || '');
  const [loading, setLoading] = useState(!cached);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const maxWidth = Math.min(640, width - spacing.lg * 2);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const token = getAccessToken();
      if (!token) {
        setError('Not authenticated');
        setLoading(false);
        return;
      }
      try {
        const data = await api.getTask(token, taskId);
        if (!mounted) return;
        setTask(data.task);
        setTitle(data.task.title);
        setNotes(data.task.notes || '');
      } catch (err) {
        if (!mounted) return;
        if (!cached) {
          setError(
            err instanceof ApiClientError
              ? err.message
              : friendlyError(err, 'Failed to load task'),
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [getAccessToken, taskId]);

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
    setSaving(true);
    setError(null);
    try {
      const updated = await updateTask(taskId, {
        title: title.trim(),
        notes: notes.trim() || null,
      });
      setTask(updated);
      navigation.goBack();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : friendlyError(err, 'Failed to update task'),
      );
    } finally {
      setSaving(false);
    }
  };

  const onToggle = async () => {
    if (!task) return;
    setSaving(true);
    setError(null);
    try {
      await toggleComplete(task);
      setTask((prev) => (prev ? { ...prev, completed: !prev.completed } : prev));
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : friendlyError(err, 'Failed to update task'),
      );
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async () => {
    setDeleting(true);
    try {
      await deleteTask(taskId);
      setConfirmDelete(false);
      navigation.goBack();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : friendlyError(err, 'Failed to delete task'),
      );
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <LoadingState message="Loading task..." />
      </SafeAreaView>
    );
  }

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
            {error ? <ErrorBanner message={error} /> : null}
            {task ? (
              <Text style={styles.meta}>Created {formatDateTime(task.created_at)}</Text>
            ) : null}
            <TextField
              label={`Title (${title.trim().length}/${TITLE_MAX})`}
              value={title}
              onChangeText={setTitle}
              maxLength={TITLE_MAX}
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
                title={task?.completed ? 'Mark incomplete' : 'Mark complete'}
                onPress={onToggle}
                variant="secondary"
                disabled={saving || deleting}
                style={styles.btn}
              />
              <Button
                title="Save changes"
                onPress={onSave}
                loading={saving}
                disabled={saving || deleting}
                style={styles.btn}
              />
            </View>
            <Button
              title="Delete task"
              onPress={() => setConfirmDelete(true)}
              variant="danger"
              disabled={saving || deleting}
              style={styles.delete}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <ConfirmDialog
        visible={confirmDelete}
        title="Delete task?"
        message="This cannot be undone."
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={onDelete}
      />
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
  meta: { ...typography.caption, color: colors.textMuted, marginBottom: spacing.md },
  notes: { minHeight: 120, textAlignVertical: 'top' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
  btn: { flexGrow: 1, minWidth: 140 },
  delete: { marginTop: spacing.lg },
});
