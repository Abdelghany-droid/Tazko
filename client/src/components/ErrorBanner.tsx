import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing, typography } from '../theme';
import { Button } from './Button';

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <View style={styles.wrap} accessibilityLiveRegion="assertive">
      <Text style={styles.text}>{message}</Text>
      {onRetry ? (
        <Button title="Retry" onPress={onRetry} variant="secondary" style={styles.btn} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  text: { ...typography.body, color: colors.danger },
  btn: { alignSelf: 'flex-start', minHeight: 40 },
});
