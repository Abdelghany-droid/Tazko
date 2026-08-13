import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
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
import { APP_NAME } from '../constants/config';
import { useAuth } from '../context/AuthContext';
import { AuthStackParamList } from '../navigation/types';
import { colors, radii, spacing, typography } from '../theme';
import { validateLogin } from '../utils/validation';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export function LoginScreen({ navigation }: Props) {
  const { login, error, clearError } = useAuth();
  const { width } = useWindowDimensions();
  const [emailOrUsername, setEmailOrUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const maxWidth = Math.min(480, width - spacing.lg * 2);

  const onSubmit = async () => {
    clearError();
    const validation = validateLogin(emailOrUsername, password);
    if (validation) {
      setFieldError(validation);
      return;
    }
    setFieldError(null);
    setSubmitting(true);
    try {
      await login(emailOrUsername.trim(), password);
    } catch {
      // error surfaced via AuthContext
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.card, { maxWidth }]}>
            <Text style={styles.brand} accessibilityRole="header">
              {APP_NAME}
            </Text>
            <Text style={styles.subtitle}>Sign in to manage your tasks</Text>

            {(fieldError || error) && (
              <ErrorBanner message={fieldError || error || ''} />
            )}

            <TextField
              label="Email or username"
              value={emailOrUsername}
              onChangeText={setEmailOrUsername}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="username"
              returnKeyType="next"
            />
            <TextField
              label="Password"
              value={password}
              onChangeText={setPassword}
              isPassword
              textContentType="password"
              returnKeyType="done"
              onSubmitEditing={onSubmit}
            />

            <Button
              title="Log in"
              onPress={onSubmit}
              loading={submitting}
              disabled={submitting}
            />

            <Pressable
              onPress={() => {
                clearError();
                navigation.navigate('Register');
              }}
              accessibilityRole="link"
              style={styles.linkWrap}
            >
              <Text style={styles.link}>
                Need an account? <Text style={styles.linkStrong}>Register</Text>
              </Text>
            </Pressable>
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
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  card: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  brand: { ...typography.brand, color: colors.primary, marginBottom: spacing.xs },
  subtitle: { ...typography.body, color: colors.textMuted, marginBottom: spacing.lg },
  linkWrap: { marginTop: spacing.lg, alignItems: 'center' },
  link: { ...typography.body, color: colors.textMuted },
  linkStrong: { color: colors.primary, fontWeight: '700' },
});
