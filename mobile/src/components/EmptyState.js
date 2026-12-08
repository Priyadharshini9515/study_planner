import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { SPACING } from '../theme/theme';

export function EmptyState({ icon = 'document-text-outline', title, message }) {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <Ionicons name={icon} size={42} color={colors.textLight} />
      <Text style={[styles.title, { color: colors.textMuted }]}>{title}</Text>
      {message ? <Text style={[styles.message, { color: colors.textLight }]}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xl,
    paddingHorizontal: SPACING.lg,
  },
  title: { fontSize: 15, fontWeight: '600', marginTop: SPACING.sm, textAlign: 'center' },
  message: { fontSize: 13, marginTop: 4, textAlign: 'center' },
});
