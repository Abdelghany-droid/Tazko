import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Task } from '../types';
import { formatDateTime } from '../utils/validation';
import { colors, radii, spacing, typography } from '../theme';

interface Props {
  task: Task;
  onPress: () => void;
  onToggle: () => void;
  onDelete: () => void;
}

export function TaskCard({ task, onPress, onToggle, onDelete }: Props) {
  const opacity = useRef(new Animated.Value(task.completed ? 0.7 : 1)).current;
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: task.completed ? 0.65 : 1,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.timing(scale, { toValue: 0.98, duration: 90, useNativeDriver: true }),
        Animated.timing(scale, { toValue: 1, duration: 120, useNativeDriver: true }),
      ]),
    ]).start();
  }, [task.completed, opacity, scale]);

  return (
    <Animated.View style={[styles.card, { opacity, transform: [{ scale }] }]}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`Open task ${task.title}`}
        style={styles.main}
      >
        <Pressable
          onPress={onToggle}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: task.completed }}
          accessibilityLabel={task.completed ? 'Mark incomplete' : 'Mark complete'}
          hitSlop={8}
          style={[styles.checkbox, task.completed && styles.checkboxDone]}
        >
          {task.completed ? <Text style={styles.checkMark}>✓</Text> : null}
        </Pressable>
        <View style={styles.content}>
          <Text
            style={[styles.title, task.completed && styles.titleDone]}
            numberOfLines={2}
          >
            {task.title}
          </Text>
          {task.notes ? (
            <Text style={styles.notes} numberOfLines={2}>
              {task.notes}
            </Text>
          ) : null}
          <Text style={styles.meta}>{formatDateTime(task.created_at)}</Text>
        </View>
      </Pressable>
      <Pressable
        onPress={onDelete}
        accessibilityRole="button"
        accessibilityLabel={`Delete ${task.title}`}
        hitSlop={8}
        style={styles.deleteBtn}
      >
        <Text style={styles.deleteText}>Delete</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm,
    overflow: 'hidden',
  },
  main: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing.md,
    gap: spacing.md,
  },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkboxDone: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  checkMark: { color: colors.textInverse, fontWeight: '700', fontSize: 14 },
  content: { flex: 1, gap: 4 },
  title: { ...typography.bodyBold, color: colors.text },
  titleDone: {
    textDecorationLine: 'line-through',
    color: colors.completed,
    fontWeight: '500',
  },
  notes: { ...typography.caption, color: colors.textMuted },
  meta: { ...typography.caption, color: colors.textMuted, marginTop: 4 },
  deleteBtn: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
  },
  deleteText: { color: colors.danger, fontWeight: '600' },
});
