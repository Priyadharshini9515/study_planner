import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { RADIUS, SPACING } from '../theme/theme';

export function SubjectPicker({ subjects = [], selectedId, onSelect, allowNone = true }) {
  const { colors } = useTheme();

  return (
    <View style={styles.wrap}>
      <Text style={[styles.label, { color: colors.text }]}>Subject</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {allowNone ? (
          <TouchableOpacity
            style={[
              styles.chip,
              { borderColor: colors.border, backgroundColor: colors.surface },
              !selectedId && { backgroundColor: colors.primary, borderColor: colors.primary },
            ]}
            onPress={() => onSelect(null)}
          >
            <Text style={[styles.chipText, { color: !selectedId ? '#FFFFFF' : colors.text }]}>
              General
            </Text>
          </TouchableOpacity>
        ) : null}
        {subjects.map((subject) => {
          const active = selectedId === subject._id;
          const accent = subject.color || colors.primary;
          return (
            <TouchableOpacity
              key={subject._id}
              style={[
                styles.chip,
                { borderColor: colors.border, backgroundColor: colors.surface },
                active && { backgroundColor: accent, borderColor: accent },
              ]}
              onPress={() => onSelect(subject._id)}
            >
              <View style={[styles.dot, { backgroundColor: active ? '#fff' : accent }]} />
              <Text style={[styles.chipText, { color: active ? '#FFFFFF' : colors.text }]}>
                {subject.code ? `${subject.code} · ${subject.name}` : subject.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: SPACING.md },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 6 },
  row: { flexDirection: 'row', gap: 8, paddingVertical: 2 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    gap: 6,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  chipText: { fontSize: 13, fontWeight: '500' },
});
