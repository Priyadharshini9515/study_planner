import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { SPACING } from '../theme/theme';

export function ScreenHeader({ title, showBack = false, rightIcon, onRightPress }) {
  const navigation = useNavigation();
  const { colors } = useTheme();

  return (
    <View style={[styles.header, { zIndex: 2 }]}>
      <View style={styles.side}>
        {showBack ? (
          <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </TouchableOpacity>
        ) : null}
      </View>

      <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
        {title}
      </Text>

      <View style={[styles.side, styles.rightSide]}>
        {rightIcon ? (
          <TouchableOpacity style={styles.iconBtn} onPress={onRightPress}>
            <Ionicons name={rightIcon} size={23} color={colors.primary} />
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  side: { width: 40, alignItems: 'flex-start' },
  rightSide: { alignItems: 'flex-end' },
  iconBtn: { padding: 4 },
  title: { flex: 1, textAlign: 'center', fontSize: 19, fontWeight: '800' },
});
