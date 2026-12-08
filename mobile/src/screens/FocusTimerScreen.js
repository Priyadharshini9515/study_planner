import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  AppState,
  Easing,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { apiRequest } from '../services/apiClient';
import { useTheme } from '../context/ThemeContext';
import { useFocusLock } from '../context/FocusLockContext';
import { AnimatedBackground } from '../components/AnimatedBackground';
import { CircularProgress } from '../components/CircularProgress';
import { ScreenHeader } from '../components/ScreenHeader';
import { FormModal } from '../components/FormModal';
import { FormField } from '../components/FormField';
import { showAlert } from '../utils/dialogs';
import { RADIUS, SPACING } from '../theme/theme';

const QUICK_MINUTES = [10, 15, 20, 25, 30, 45, 60, 90];

export function FocusTimerScreen() {
  const { colors, isDark } = useTheme();
  const { isFocusLocked, startFocusLock, stopFocusLock } = useFocusLock();

  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);

  const [durations, setDurations] = useState({
    focus: 25,
    short_break: 5,
    long_break: 15,
    custom: 40,
  });
  const [activeMode, setActiveMode] = useState('focus');
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [strictLock, setStrictLock] = useState(true);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [customMinutesInput, setCustomMinutesInput] = useState('25');
  const [shortBreakInput, setShortBreakInput] = useState('5');
  const [longBreakInput, setLongBreakInput] = useState('15');

  const endTimeRef = useRef(null);
  const intervalRef = useRef(null);
  const pulseScale = useRef(new Animated.Value(1)).current;
  const rippleProgress = useRef(new Animated.Value(0)).current;
  const rippleProgress2 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!running) {
      rippleProgress.setValue(0);
      rippleProgress2.setValue(0);
      const idleLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseScale, {
            toValue: 1.02,
            duration: 1800,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: Platform.OS !== 'web',
          }),
          Animated.timing(pulseScale, {
            toValue: 1,
            duration: 1800,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: Platform.OS !== 'web',
          }),
        ])
      );
      idleLoop.start();
      return () => idleLoop.stop();
    }

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseScale, {
          toValue: 1.045,
          duration: 1000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(pulseScale, {
          toValue: 1,
          duration: 1000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== 'web',
        }),
      ])
    );

    const rippleLoop = Animated.loop(
      Animated.timing(rippleProgress, {
        toValue: 1,
        duration: 2200,
        easing: Easing.out(Easing.quad),
        useNativeDriver: Platform.OS !== 'web',
      })
    );

    const rippleLoop2 = Animated.loop(
      Animated.sequence([
        Animated.delay(1100),
        Animated.timing(rippleProgress2, {
          toValue: 1,
          duration: 2200,
          easing: Easing.out(Easing.quad),
          useNativeDriver: Platform.OS !== 'web',
        }),
      ])
    );

    pulseLoop.start();
    rippleLoop.start();
    rippleLoop2.start();
    return () => {
      pulseLoop.stop();
      rippleLoop.stop();
      rippleLoop2.stop();
    };
  }, [pulseScale, rippleProgress, rippleProgress2, running]);

  const loadSubjects = useCallback(async () => {
    try {
      const subjRes = await apiRequest('/subjects');
      setSubjects(subjRes);
    } catch (err) {
      console.warn('Focus subjects load error:', err.message);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadSubjects();
    }, [loadSubjects])
  );

  const currentTotalMinutes = durations[activeMode] || 25;
  const backendMode =
    activeMode === 'short_break' || activeMode === 'long_break' ? activeMode : 'focus';

  const recordSession = useCallback(
    async (minutes, mode) => {
      try {
        await apiRequest('/focus', {
          method: 'POST',
          body: {
            subject: selectedSubject,
            durationMinutes: Math.max(1, Math.round(minutes)),
            mode,
          },
        });
      } catch (err) {
        showAlert('Save Error', err.message || 'Could not record focus session.');
      }
    },
    [selectedSubject]
  );

  const completeSession = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    endTimeRef.current = null;
    setRunning(false);
    stopFocusLock();
    setSecondsLeft(currentTotalMinutes * 60);
    recordSession(currentTotalMinutes, backendMode);
    showAlert(
      'Timer Completed',
      `Recorded ${currentTotalMinutes} minutes. Focus Lock is now unlocked!`
    );
  }, [backendMode, currentTotalMinutes, recordSession, stopFocusLock]);

  useEffect(() => {
    if (!running) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }

    if (!endTimeRef.current) {
      endTimeRef.current = Date.now() + secondsLeft * 1000;
    }

    const syncRemaining = () => {
      if (!endTimeRef.current) return;
      const remaining = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
      if (remaining <= 0) {
        completeSession();
      } else {
        setSecondsLeft(remaining);
      }
    };

    intervalRef.current = setInterval(syncRemaining, 500);
    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        syncRemaining();
      }
    });

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      appStateSub.remove();
    };
  }, [completeSession, running, secondsLeft]);

  function startOrPauseTimer() {
    if (running) {
      if (isFocusLocked) {
        showAlert(
          'Focus Lock Active',
          'Strict Focus Lock is enabled. The app unlocks automatically when the timer ends (incoming calls can still be answered).'
        );
        return;
      }
      if (endTimeRef.current) {
        const remaining = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
        setSecondsLeft(remaining);
      }
      endTimeRef.current = null;
      setRunning(false);
      return;
    }

    endTimeRef.current = Date.now() + secondsLeft * 1000;
    if (strictLock) {
      startFocusLock();
    }
    setRunning(true);
  }

  function switchMode(modeKey) {
    if (isFocusLocked || running) return;
    setActiveMode(modeKey);
    setSecondsLeft((durations[modeKey] || 25) * 60);
  }

  function adjustMinutes(delta) {
    if (running || isFocusLocked) return;
    const nextMins = Math.max(1, Math.min(240, currentTotalMinutes + delta));
    setDurations((prev) => ({ ...prev, [activeMode]: nextMins }));
    setSecondsLeft(nextMins * 60);
  }

  function openTimerSetup() {
    if (running || isFocusLocked) return;
    setCustomMinutesInput(String(currentTotalMinutes));
    setShortBreakInput(String(durations.short_break));
    setLongBreakInput(String(durations.long_break));
    setSettingsOpen(true);
  }

  function applyTimerSetup() {
    const targetMins = parseInt(customMinutesInput, 10);
    const shortMins = parseInt(shortBreakInput, 10);
    const longMins = parseInt(longBreakInput, 10);

    if (Number.isNaN(targetMins) || targetMins < 1 || targetMins > 240) {
      showAlert('Invalid Timer', 'Please enter between 1 and 240 minutes.');
      return;
    }

    const updated = {
      ...durations,
      [activeMode]: targetMins,
      short_break:
        !Number.isNaN(shortMins) && shortMins >= 1 && shortMins <= 60
          ? shortMins
          : durations.short_break,
      long_break:
        !Number.isNaN(longMins) && longMins >= 1 && longMins <= 90
          ? longMins
          : durations.long_break,
    };
    setDurations(updated);
    endTimeRef.current = null;
    setRunning(false);
    setSecondsLeft(targetMins * 60);
    setSettingsOpen(false);
  }

  function resetTimer() {
    if (isFocusLocked) return;
    endTimeRef.current = null;
    setRunning(false);
    setSecondsLeft(currentTotalMinutes * 60);
  }

  async function finishEarly() {
    if (isFocusLocked) return;
    const elapsedMinutes = Math.floor((currentTotalMinutes * 60 - secondsLeft) / 60);
    if (elapsedMinutes < 1) {
      showAlert('Too Short', 'Study for at least 1 minute before saving an early session.');
      return;
    }
    endTimeRef.current = null;
    setRunning(false);
    setSecondsLeft(currentTotalMinutes * 60);
    await recordSession(elapsedMinutes, backendMode);
    showAlert('Session Saved', `Recorded ${elapsedMinutes} minutes to your study progress.`);
  }

  function showAppPinningTip() {
    showAlert(
      'App Lock & Incoming Calls',
      Platform.OS === 'android'
        ? 'Strict Focus Lock locks all tabs and the Back button until the timer ends.\n\nTo also lock the Android Home/Recents buttons in Expo Go, enable App Pinning in Android Settings → Security → App pinning and pin Expo Go. Incoming phone calls can still be answered anytime.'
        : 'Strict Focus Lock locks all tabs and navigation until the timer ends. Incoming phone calls can still be answered normally.'
    );
  }

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const totalSecs = Math.max(1, currentTotalMinutes * 60);
  const progressPct = Math.round(((totalSecs - secondsLeft) / totalSecs) * 100);
  const activeSubjectObj = subjects.find((s) => s._id === selectedSubject);

  const isBreak = activeMode === 'short_break' || activeMode === 'long_break';
  const ringColor = isBreak && isDark ? colors.accentRed : colors.primary;
  const rippleScale = rippleProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.32],
  });
  const rippleOpacity = rippleProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.55, 0],
  });
  const rippleScale2 = rippleProgress2.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.32],
  });
  const rippleOpacity2 = rippleProgress2.interpolate({
    inputRange: [0, 1],
    outputRange: [0.45, 0],
  });

  const modeTabs = [
    { key: 'focus', label: 'Pomodoro' },
    { key: 'short_break', label: 'Short Break' },
    { key: 'long_break', label: 'Long Break' },
    { key: 'custom', label: 'Custom' },
  ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
      <AnimatedBackground intense={running} />
      <ScreenHeader
        title="Focus Timer"
        rightIcon={isFocusLocked ? 'lock-closed' : 'settings-outline'}
        onRightPress={isFocusLocked ? showAppPinningTip : openTimerSetup}
      />

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.container}>
        {isFocusLocked ? (
          <View
            style={[
              styles.lockBanner,
              { backgroundColor: colors.dangerLight, borderColor: colors.danger },
            ]}
          >
            <Ionicons name="lock-closed" size={18} color={colors.danger} />
            <View style={styles.lockBannerBody}>
              <Text style={[styles.lockBannerTitle, { color: colors.danger }]}>
                Focus Lock Active
              </Text>
              <Text style={[styles.lockBannerSub, { color: colors.text }]}>
                Locked until {mins}:{secs} completes · Incoming calls allowed
              </Text>
            </View>
          </View>
        ) : null}

        <View
          style={[
            styles.modeTabs,
            { backgroundColor: colors.card, borderColor: colors.border },
            (isFocusLocked || running) && styles.stepDisabled,
          ]}
        >
          {modeTabs.map((tab) => {
            const active = activeMode === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                style={[styles.modePill, active && { backgroundColor: colors.primary }]}
                onPress={() => switchMode(tab.key)}
                disabled={isFocusLocked || running}
              >
                <Text
                  style={[
                    styles.modePillText,
                    { color: active ? '#FFFFFF' : colors.textMuted },
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.ringSection}>
          <View style={styles.ringWrap}>
            {running ? (
              <>
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.rippleRing,
                    {
                      borderColor: isFocusLocked ? colors.danger : ringColor,
                      opacity: rippleOpacity,
                      transform: [{ scale: rippleScale }],
                    },
                  ]}
                />
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.rippleRing,
                    {
                      borderColor: isFocusLocked ? colors.danger : ringColor,
                      opacity: rippleOpacity2,
                      transform: [{ scale: rippleScale2 }],
                    },
                  ]}
                />
              </>
            ) : null}
            <Animated.View style={{ transform: [{ scale: pulseScale }] }}>
              <TouchableOpacity
                activeOpacity={isFocusLocked || running ? 1 : 0.85}
                onPress={openTimerSetup}
              >
                <CircularProgress
                  size={224}
                  strokeWidth={14}
                  percent={progressPct === 0 && !running ? 72 : progressPct}
                  color={isFocusLocked ? colors.danger : ringColor}
                >
                  <Text style={[styles.clock, { color: colors.text }]}>
                    {mins}:{secs}
                  </Text>
                  <Text style={[styles.clockSub, { color: colors.textMuted }]}>
                    {isBreak ? 'Break Time' : 'Focus Time'}
                  </Text>
                  <Text style={[styles.tapHint, { color: isFocusLocked ? colors.danger : colors.primary }]}>
                    {isFocusLocked ? 'Locked until 00:00' : 'Tap to set timer'}
                  </Text>
                </CircularProgress>
              </TouchableOpacity>
            </Animated.View>
          </View>

          {!isFocusLocked && !running ? (
            <View style={styles.stepperRow}>
              <TouchableOpacity
                style={[
                  styles.stepPill,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
                onPress={() => adjustMinutes(-5)}
              >
                <Text style={[styles.stepText, { color: colors.text }]}>-5m</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.stepPill,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
                onPress={() => adjustMinutes(-1)}
              >
                <Text style={[styles.stepText, { color: colors.text }]}>-1m</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.customSetPill, { backgroundColor: colors.primaryLight }]}
                onPress={openTimerSetup}
              >
                <Ionicons name="create-outline" size={14} color={colors.primary} />
                <Text style={[styles.customSetText, { color: colors.primary }]}>Set Timer</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.stepPill,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
                onPress={() => adjustMinutes(1)}
              >
                <Text style={[styles.stepText, { color: colors.text }]}>+1m</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.stepPill,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
                onPress={() => adjustMinutes(5)}
              >
                <Text style={[styles.stepText, { color: colors.text }]}>+5m</Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </View>

        <View style={styles.controlsRow}>
          {!isFocusLocked ? (
            <TouchableOpacity
              style={[
                styles.circleSmallBtn,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
              onPress={resetTimer}
            >
              <Ionicons name="refresh" size={22} color={colors.danger} />
            </TouchableOpacity>
          ) : (
            <View
              style={[
                styles.circleSmallBtn,
                { backgroundColor: colors.card, borderColor: colors.border, opacity: 0.4 },
              ]}
            >
              <Ionicons name="lock-closed" size={20} color={colors.danger} />
            </View>
          )}

          <TouchableOpacity
            style={[
              styles.playCircleBtn,
              {
                backgroundColor: isFocusLocked ? colors.danger : colors.primary,
                shadowColor: colors.primaryDark,
              },
            ]}
            onPress={startOrPauseTimer}
          >
            <Ionicons
              name={isFocusLocked ? 'lock-closed' : running ? 'pause' : 'play'}
              size={30}
              color="#FFFFFF"
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.circleSmallBtn,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
            onPress={isFocusLocked || running ? showAppPinningTip : openTimerSetup}
          >
            <Ionicons
              name={isFocusLocked || running ? 'call-outline' : 'settings-outline'}
              size={22}
              color={isFocusLocked || running ? colors.success : colors.textMuted}
            />
          </TouchableOpacity>
        </View>

        {!isFocusLocked && secondsLeft < currentTotalMinutes * 60 ? (
          <TouchableOpacity
            style={[styles.finishEarlyBtn, { backgroundColor: colors.successLight }]}
            onPress={finishEarly}
          >
            <Ionicons name="checkmark-circle-outline" size={18} color={colors.success} />
            <Text style={[styles.finishEarlyText, { color: colors.success }]}>
              Save Elapsed Study Time
            </Text>
          </TouchableOpacity>
        ) : null}

        <View
          style={[
            styles.lockCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={[styles.lockIconBox, { backgroundColor: colors.dangerLight }]}>
            <Ionicons name="shield-checkmark-outline" size={20} color={colors.danger} />
          </View>
          <View style={styles.subjectCardBody}>
            <Text style={[styles.subjectName, { color: colors.text }]}>Strict Focus Lock</Text>
            <Text style={[styles.subjectSmall, { color: colors.textMuted }]}>
              Locks app until timer closes · Calls allowed
            </Text>
          </View>
          <Switch
            value={strictLock}
            onValueChange={setStrictLock}
            disabled={running || isFocusLocked}
            trackColor={{ false: colors.border, true: colors.danger }}
            thumbColor={strictLock ? '#FFFFFF' : '#f4f3f4'}
          />
        </View>

        <TouchableOpacity
          style={[
            styles.subjectCard,
            { backgroundColor: colors.card, borderColor: colors.border },
            (isFocusLocked || running) && styles.stepDisabled,
          ]}
          disabled={isFocusLocked || running}
          onPress={() => setSubjectModalOpen(true)}
        >
          <View style={[styles.subjectIconBox, { backgroundColor: colors.primaryLight }]}>
            <Ionicons
              name="book-outline"
              size={20}
              color={activeSubjectObj?.color || colors.primary}
            />
          </View>
          <View style={styles.subjectCardBody}>
            <Text style={[styles.subjectSmall, { color: colors.textMuted }]}>Studying</Text>
            <Text style={[styles.subjectName, { color: colors.text }]}>
              {activeSubjectObj ? activeSubjectObj.name : 'General Study'}
            </Text>
          </View>
          <Ionicons name="chevron-down" size={20} color={colors.textMuted} />
        </TouchableOpacity>
      </ScrollView>

      <FormModal
        visible={settingsOpen}
        title="Set Focus Timer"
        saveLabel="Apply Timer"
        onClose={() => setSettingsOpen(false)}
        onSave={applyTimerSetup}
      >
        <Text style={[styles.presetHeading, { color: colors.text }]}>Quick Duration</Text>
        <View style={styles.quickGrid}>
          {QUICK_MINUTES.map((m) => {
            const active = Number(customMinutesInput) === m;
            return (
              <TouchableOpacity
                key={m}
                style={[
                  styles.quickChip,
                  { borderColor: colors.border, backgroundColor: colors.surface },
                  active && { backgroundColor: colors.primary, borderColor: colors.primary },
                ]}
                onPress={() => setCustomMinutesInput(String(m))}
              >
                <Text
                  style={[
                    styles.quickChipText,
                    { color: active ? '#FFFFFF' : colors.textMuted },
                  ]}
                >
                  {m} min
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <FormField
          label={`Current Timer Duration (${activeMode.replace('_', ' ')}) in minutes`}
          value={customMinutesInput}
          onChangeText={setCustomMinutesInput}
          keyboardType="numeric"
          placeholder="25"
        />

        <View style={styles.twoCol}>
          <View style={styles.col}>
            <FormField
              label="Short Break (min)"
              value={shortBreakInput}
              onChangeText={setShortBreakInput}
              keyboardType="numeric"
              placeholder="5"
            />
          </View>
          <View style={styles.col}>
            <FormField
              label="Long Break (min)"
              value={longBreakInput}
              onChangeText={setLongBreakInput}
              keyboardType="numeric"
              placeholder="15"
            />
          </View>
        </View>
      </FormModal>

      <Modal
        visible={subjectModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setSubjectModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Select Subject</Text>
              <TouchableOpacity onPress={() => setSubjectModalOpen(false)}>
                <Ionicons name="close" size={22} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <ScrollView>
              <TouchableOpacity
                style={[styles.subjectOption, { borderTopColor: colors.border }]}
                onPress={() => {
                  setSelectedSubject(null);
                  setSubjectModalOpen(false);
                }}
              >
                <Text style={[styles.subjectOptionText, { color: colors.text }]}>General Study</Text>
                {!selectedSubject ? (
                  <Ionicons name="checkmark" size={20} color={colors.primary} />
                ) : null}
              </TouchableOpacity>
              {subjects.map((subj) => (
                <TouchableOpacity
                  key={subj._id}
                  style={[styles.subjectOption, { borderTopColor: colors.border }]}
                  onPress={() => {
                    setSelectedSubject(subj._id);
                    setSubjectModalOpen(false);
                  }}
                >
                  <View style={styles.subjectOptionLeft}>
                    <View
                      style={[styles.dot, { backgroundColor: subj.color || colors.primary }]}
                    />
                    <Text style={[styles.subjectOptionText, { color: colors.text }]}>
                      {subj.name}
                    </Text>
                  </View>
                  {selectedSubject === subj._id ? (
                    <Ionicons name="checkmark" size={20} color={colors.primary} />
                  ) : null}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scrollView: { flex: 1, zIndex: 1 },
  container: { padding: SPACING.md, paddingBottom: SPACING.xl, alignItems: 'center' },
  lockBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    width: '100%',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: SPACING.md,
  },
  lockBannerBody: { flex: 1 },
  lockBannerTitle: { fontSize: 13, fontWeight: '800' },
  lockBannerSub: { fontSize: 12, marginTop: 1 },
  modeTabs: {
    flexDirection: 'row',
    borderRadius: RADIUS.full,
    padding: 4,
    borderWidth: 1,
    width: '100%',
    marginBottom: SPACING.lg,
  },
  modePill: { flex: 1, paddingVertical: 9, borderRadius: RADIUS.full, alignItems: 'center' },
  modePillText: { fontSize: 12, fontWeight: '700' },
  ringSection: { alignItems: 'center', marginBottom: SPACING.lg },
  ringWrap: { alignItems: 'center', justifyContent: 'center', position: 'relative' },
  rippleRing: {
    position: 'absolute',
    width: 224,
    height: 224,
    borderRadius: 112,
    borderWidth: 3,
  },
  clock: { fontSize: 44, fontWeight: '800', fontVariant: ['tabular-nums'] },
  clockSub: { fontSize: 13, fontWeight: '600', marginTop: 2 },
  tapHint: { fontSize: 11, fontWeight: '600', marginTop: 6 },
  stepperRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: SPACING.md },
  stepPill: { borderWidth: 1, paddingHorizontal: 11, paddingVertical: 7, borderRadius: RADIUS.full },
  stepDisabled: { opacity: 0.45 },
  stepText: { fontSize: 12, fontWeight: '700' },
  customSetPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
  },
  customSetText: { fontSize: 12, fontWeight: '700' },
  controlsRow: { flexDirection: 'row', alignItems: 'center', gap: 26, marginBottom: SPACING.md },
  circleSmallBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playCircleBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  finishEarlyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    marginBottom: SPACING.md,
  },
  finishEarlyText: { fontSize: 13, fontWeight: '700' },
  lockCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    width: '100%',
    gap: 12,
    marginBottom: SPACING.sm,
  },
  lockIconBox: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subjectCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    width: '100%',
    gap: 12,
  },
  subjectIconBox: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subjectCardBody: { flex: 1 },
  subjectSmall: { fontSize: 12, fontWeight: '600' },
  subjectName: { fontSize: 15, fontWeight: '700', marginTop: 1 },
  presetHeading: { fontSize: 13, fontWeight: '700', marginBottom: 8 },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: SPACING.md },
  quickChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  quickChipText: { fontSize: 12, fontWeight: '700' },
  twoCol: { flexDirection: 'row', gap: 10 },
  col: { flex: 1 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  modalSheet: {
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
    padding: SPACING.lg,
    maxHeight: '65%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  modalTitle: { fontSize: 17, fontWeight: '800' },
  subjectOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 13,
    borderTopWidth: 1,
  },
  subjectOptionLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  subjectOptionText: { fontSize: 15, fontWeight: '600' },
});
