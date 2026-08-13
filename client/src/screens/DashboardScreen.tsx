import React, { useCallback, useLayoutEffect, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { ErrorBanner } from '../components/ErrorBanner';
import { LoadingState } from '../components/LoadingState';
import { TaskCard } from '../components/TaskCard';
import { APP_NAME } from '../constants/config';
import { useAuth } from '../context/AuthContext';
import { useTasks } from '../hooks/useTasks';
import { AppStackParamList } from '../navigation/types';
import { Task, TaskFilter } from '../types';
import { colors, radii, spacing, typography } from '../theme';

type Props = NativeStackScreenProps<AppStackParamList, 'Dashboard'>;

const FILTERS: { key: TaskFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'completed', label: 'Done' },
];

export function DashboardScreen({ navigation }: Props) {
  const { user, logout } = useAuth();
  const {
    filteredTasks: tasks,
    stats,
    filter,
    setFilter,
    isLoading,
    error,
    fetchTasks,
    toggleComplete,
    deleteTask,
  } = useTasks();
  const { width } = useWindowDimensions();
  const [loggingOut, setLoggingOut] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState(false);
  const isWide = width >= 768;

  useLayoutEffect(() => {
    navigation.setOptions({
      headerShown: false,
    });
  }, [navigation]);

  const onLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await deleteTask(pendingDelete.id);
      setPendingDelete(null);
    } catch {
      // error banner from hook
    } finally {
      setDeleting(false);
    }
  };

  const renderItem = useCallback(
    ({ item }: { item: Task }) => (
      <TaskCard
        task={item}
        onPress={() => navigation.navigate('TaskDetails', { taskId: item.id })}
        onToggle={() => toggleComplete(item)}
        onDelete={() => setPendingDelete(item)}
      />
    ),
    [navigation, toggleComplete],
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <View style={[styles.container, isWide && styles.containerWide]}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.brand}>{APP_NAME}</Text>
            <Text style={styles.welcome}>
              Welcome, {user?.fullName || 'there'}
            </Text>
          </View>
          <Button
            title="Logout"
            onPress={onLogout}
            variant="secondary"
            loading={loggingOut}
            style={styles.logoutBtn}
          />
        </View>

        <View style={styles.statsRow}>
          <Stat label="Total" value={stats.total} />
          <Stat label="Completed" value={stats.completed} />
          <Stat label="Remaining" value={stats.remaining} />
        </View>

        <View style={styles.toolbar}>
          <View style={styles.filters}>
            {FILTERS.map((f) => (
              <Pressable
                key={f.key}
                onPress={() => setFilter(f.key)}
                style={[styles.filterChip, filter === f.key && styles.filterActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: filter === f.key }}
              >
                <Text
                  style={[
                    styles.filterText,
                    filter === f.key && styles.filterTextActive,
                  ]}
                >
                  {f.label}
                </Text>
              </Pressable>
            ))}
          </View>
          <Button
            title="Add Task"
            onPress={() => navigation.navigate('AddTask')}
            style={styles.addBtn}
          />
        </View>

        {error ? <ErrorBanner message={error} onRetry={fetchTasks} /> : null}

        {isLoading && tasks.length === 0 ? (
          <LoadingState message="Loading tasks..." />
        ) : (
          <FlatList
            data={tasks}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            contentContainerStyle={
              tasks.length === 0 ? styles.emptyList : styles.listContent
            }
            refreshControl={
              <RefreshControl refreshing={isLoading} onRefresh={fetchTasks} />
            }
            ListEmptyComponent={
              <EmptyState
                onAction={() => navigation.navigate('AddTask')}
              />
            }
            initialNumToRender={12}
            windowSize={8}
            removeClippedSubviews
          />
        )}
      </View>

      <ConfirmDialog
        visible={Boolean(pendingDelete)}
        title="Delete task?"
        message="This cannot be undone."
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onCancel={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
      />
    </SafeAreaView>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, paddingHorizontal: spacing.md, paddingTop: spacing.sm },
  containerWide: { maxWidth: 900, alignSelf: 'center', width: '100%' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  headerText: { flex: 1 },
  brand: { ...typography.h1, color: colors.primary },
  welcome: { ...typography.body, color: colors.textMuted, marginTop: 2 },
  logoutBtn: { minWidth: 100 },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  stat: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  statValue: { ...typography.h2, color: colors.text },
  statLabel: { ...typography.caption, color: colors.textMuted },
  toolbar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  filters: { flexDirection: 'row', gap: spacing.xs, flexWrap: 'wrap' },
  filterChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 40,
    justifyContent: 'center',
  },
  filterActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  filterText: { color: colors.textMuted, fontWeight: '600' },
  filterTextActive: { color: colors.primary },
  addBtn: { minWidth: 120 },
  listContent: { paddingBottom: spacing.xxl },
  emptyList: { flexGrow: 1, justifyContent: 'center' },
});
