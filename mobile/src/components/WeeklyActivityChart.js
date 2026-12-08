import React, { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { NavigationContext } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { formatMinutes } from '../utils/dateUtils';
import { RADIUS, SPACING } from '../theme/theme';

const DEFAULT_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => ({
  day,
  date: '',
  isToday: false,
  focusMinutes: 0,
  scheduleMinutes: 0,
  totalMinutes: 0,
}));

const BAR_AREA_HEIGHT = 128;

function AnimatedBar({ height, color, delay = 0 }) {
  const navigation = useContext(NavigationContext);
  const animHeight = useRef(new Animated.Value(0)).current;

  const animateBar = useCallback(() => {
    animHeight.setValue(0);
    Animated.timing(animHeight, {
      toValue: height,
      duration: 560,
      delay,
      easing: Easing.out(Easing.back(1.2)),
      useNativeDriver: false,
    }).start();
  }, [animHeight, delay, height]);

  useEffect(() => {
    animateBar();
    if (!navigation || typeof navigation.addListener !== 'function') {
      return undefined;
    }
    return navigation.addListener('focus', animateBar);
  }, [animateBar, navigation]);

  return <Animated.View style={[styles.barFill, { height: animHeight, backgroundColor: color }]} />;
}

export function WeeklyActivityChart({
  data,
  title = 'Study Hours',
  periodLabel = 'This Week',
}) {
  const { colors, isDark } = useTheme();
  const days = Array.isArray(data) && data.length > 0 ? data : DEFAULT_DAYS;
  const [selectedDay, setSelectedDay] = useState(null);

  const totalMinutes = days.reduce((sum, d) => sum + (d.totalMinutes || 0), 0);
  const maxMinutes = Math.max(60, ...days.map((d) => d.totalMinutes || 0));
  const activeDay = selectedDay
    ? days.find((d) => d.day === selectedDay)
    : days.find((d) => d.isToday) || days[days.length - 1];

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
        <View style={[styles.totalBadge, { backgroundColor: colors.successLight }]}>
          <Text style={[styles.totalBadgeText, { color: colors.success }]}>
            {formatMinutes(totalMinutes)} · {periodLabel}
          </Text>
        </View>
      </View>

      <View style={styles.chartArea}>
        {days.map((item, idx) => {
          const mins = item.totalMinutes || 0;
          const barHeight =
            mins > 0 ? Math.max(12, Math.round((mins / maxMinutes) * BAR_AREA_HEIGHT)) : 6;
          const isSelected = activeDay?.day === item.day;
          const barColor =
            mins === 0
              ? colors.barMuted
              : item.isToday
                ? isDark
                  ? colors.accentRed
                  : colors.primary
                : isSelected
                  ? colors.primary
                  : colors.barNormal;

          return (
            <TouchableOpacity
              key={item.day}
              style={styles.barColumn}
              activeOpacity={0.75}
              onPress={() => setSelectedDay(item.day)}
            >
              <Text
                style={[
                  styles.valueLabel,
                  { color: mins > 0 ? colors.textMuted : colors.textLight },
                ]}
                numberOfLines={1}
              >
                {mins > 0 ? formatMinutes(mins) : '0m'}
              </Text>
              <View style={[styles.barTrack, { backgroundColor: colors.surface }]}>
                <AnimatedBar height={barHeight} color={barColor} delay={idx * 55} />
              </View>
              <Text
                style={[
                  styles.dayLabel,
                  {
                    color:
                      item.isToday || isSelected ? colors.primary : colors.textMuted,
                    fontWeight: item.isToday || isSelected ? '800' : '600',
                  },
                ]}
                numberOfLines={1}
              >
                {item.day}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    marginBottom: SPACING.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  title: { fontSize: 16, fontWeight: '800' },
  totalBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.full },
  totalBadgeText: { fontSize: 11, fontWeight: '700' },
  chartArea: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
  barColumn: { flex: 1, alignItems: 'center' },
  valueLabel: { fontSize: 10, fontWeight: '600', marginBottom: 6 },
  barTrack: {
    height: BAR_AREA_HEIGHT,
    width: '56%',
    maxWidth: 26,
    borderRadius: RADIUS.full,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: { width: '100%', borderRadius: RADIUS.full },
  dayLabel: { fontSize: 11, marginTop: 8 },
});
