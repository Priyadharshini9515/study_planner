import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { AnimatedBackground } from '../components/AnimatedBackground';
import { FadeInView } from '../components/FadeInView';
import { RADIUS, SPACING } from '../theme/theme';

function IconInput({
  icon,
  value,
  onChangeText,
  placeholder,
  secureTextEntry = false,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  rightIcon,
  onRightPress,
}) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <View
      style={[
        styles.inputBox,
        {
          borderColor: focused ? colors.primary : colors.border,
          backgroundColor: colors.surface,
        },
      ]}
    >
      <Ionicons
        name={icon}
        size={19}
        color={focused ? colors.primary : colors.textMuted}
        style={styles.inputIcon}
      />
      <TextInput
        style={[
          styles.inputField,
          { color: colors.text },
          Platform.OS === 'web' ? { outlineStyle: 'none' } : null,
        ]}
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={placeholder}
        placeholderTextColor={colors.textLight}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
      />
      {rightIcon ? (
        <TouchableOpacity onPress={onRightPress} style={styles.eyeBtn}>
          <Ionicons name={rightIcon} size={19} color={colors.textMuted} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function AuthScreen() {
  const { login, register } = useAuth();
  const { colors, isDark, toggleTheme } = useTheme();
  const [step, setStep] = useState('welcome');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [course, setCourse] = useState('');
  const [semester, setSemester] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: -8,
          duration: 1600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 1600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== 'web',
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [floatAnim]);

  async function handleSubmit() {
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }
    if (step === 'register') {
      if (!name.trim()) {
        setError('Please enter your full name.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (step === 'login') {
        await login(email.trim(), password);
      } else {
        await register({
          name: name.trim(),
          email: email.trim(),
          password,
          course: course.trim(),
          semester: semester.trim(),
        });
      }
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  }

  if (step === 'welcome') {
    return (
      <SafeAreaView style={[styles.welcomeSafe, { backgroundColor: colors.headerBg }]}>
        <AnimatedBackground variant="hero" />
        <View style={styles.welcomeWrap}>
          <View style={styles.welcomeTopBar}>
            <TouchableOpacity style={styles.themeChip} onPress={toggleTheme}>
              <Ionicons
                name={isDark ? 'sunny-outline' : 'moon-outline'}
                size={16}
                color="#FFFFFF"
              />
              <Text style={styles.themeChipText}>{isDark ? 'Light' : 'Dark'}</Text>
            </TouchableOpacity>
          </View>

          <FadeInView style={styles.welcomeHero}>
            <Animated.View
              style={[styles.heroIconOuter, { transform: [{ translateY: floatAnim }] }]}
            >
              <View style={[styles.heroIconInner, isDark && { backgroundColor: colors.primaryLight }]}>
                <Ionicons name="school" size={56} color={isDark ? colors.primary : '#FFFFFF'} />
              </View>
            </Animated.View>
            <Text style={styles.welcomeBrand}>StudyFlow</Text>
            <Text style={[styles.welcomeTagline, { color: colors.headerSub }]}>
              Student Study Planner
            </Text>

            <View style={styles.featureRow}>
              <View style={styles.featureItem}>
                <View style={styles.featureBubble}>
                  <Ionicons name="calendar-outline" size={22} color="#FFFFFF" />
                </View>
                <Text style={styles.featureLabel}>Plan{'\n'}Your Study</Text>
              </View>
              <View style={styles.featureItem}>
                <View style={styles.featureBubble}>
                  <Ionicons name="bar-chart-outline" size={22} color="#FFFFFF" />
                </View>
                <Text style={styles.featureLabel}>Track{'\n'}Progress</Text>
              </View>
              <View style={styles.featureItem}>
                <View style={styles.featureBubble}>
                  <Ionicons name="radio-button-on-outline" size={22} color="#FFFFFF" />
                </View>
                <Text style={styles.featureLabel}>Achieve{'\n'}Your Goals</Text>
              </View>
            </View>
          </FadeInView>

          <View style={styles.welcomeFooter}>
            <TouchableOpacity
              style={[
                styles.getStartedBtn,
                { backgroundColor: isDark ? colors.primary : '#FFFFFF' },
              ]}
              onPress={() => setStep('login')}
            >
              <Text
                style={[
                  styles.getStartedText,
                  { color: isDark ? '#FFFFFF' : colors.primary },
                ]}
              >
                Get Started
              </Text>
              <Ionicons
                name="arrow-forward"
                size={18}
                color={isDark ? '#FFFFFF' : colors.primary}
              />
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <AnimatedBackground />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.topRow}>
            <TouchableOpacity style={styles.backRow} onPress={() => setStep('welcome')}>
              <Ionicons name="chevron-back" size={22} color={colors.text} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.backRow} onPress={toggleTheme}>
              <Ionicons
                name={isDark ? 'sunny-outline' : 'moon-outline'}
                size={20}
                color={colors.primary}
              />
            </TouchableOpacity>
          </View>

          <FadeInView delay={60} style={styles.brandBox}>
            <View style={[styles.logoTile, { backgroundColor: colors.primary }]}>
              <Ionicons name="book-outline" size={28} color="#FFFFFF" />
            </View>
            <Text style={[styles.appTitle, { color: colors.text }]}>
              {step === 'login' ? 'Welcome Back 👋' : 'Create Account'}
            </Text>
            <Text style={[styles.appSubtitle, { color: colors.textMuted }]}>
              {step === 'login'
                ? 'Login to your StudyFlow account'
                : 'Join StudyFlow and plan your study'}
            </Text>
          </FadeInView>

          {error ? (
            <View style={[styles.errorBanner, { backgroundColor: colors.dangerLight }]}>
              <Ionicons name="alert-circle" size={18} color={colors.danger} />
              <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
            </View>
          ) : null}

          {step === 'register' ? (
            <IconInput
              icon="person-outline"
              value={name}
              onChangeText={setName}
              placeholder="Full Name"
            />
          ) : null}

          <IconInput
            icon="mail-outline"
            value={email}
            onChangeText={setEmail}
            placeholder="Email"
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <IconInput
            icon="lock-closed-outline"
            value={password}
            onChangeText={setPassword}
            placeholder="Password"
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            rightIcon={showPassword ? 'eye-off-outline' : 'eye-outline'}
            onRightPress={() => setShowPassword((v) => !v)}
          />

          {step === 'register' ? (
            <>
              <IconInput
                icon="lock-closed-outline"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Confirm Password"
                secureTextEntry={!showConfirm}
                autoCapitalize="none"
                rightIcon={showConfirm ? 'eye-off-outline' : 'eye-outline'}
                onRightPress={() => setShowConfirm((v) => !v)}
              />
              <IconInput
                icon="school-outline"
                value={course}
                onChangeText={setCourse}
                placeholder="Course / Program (Optional)"
              />
              <IconInput
                icon="layers-outline"
                value={semester}
                onChangeText={setSemester}
                placeholder="Semester (Optional)"
              />
            </>
          ) : null}

          <TouchableOpacity
            style={[
              styles.primaryBtn,
              { backgroundColor: colors.primary },
              submitting && styles.disabled,
            ]}
            onPress={handleSubmit}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryBtnText}>
                {step === 'login' ? 'Login' : 'Register'}
              </Text>
            )}
          </TouchableOpacity>

          <View style={styles.orRow}>
            <View style={[styles.orLine, { backgroundColor: colors.border }]} />
            <Text style={[styles.orText, { color: colors.textLight }]}>or</Text>
            <View style={[styles.orLine, { backgroundColor: colors.border }]} />
          </View>

          <TouchableOpacity
            style={[styles.outlineBtn, { borderColor: colors.border }]}
            onPress={() => {
              setError('');
              setStep(step === 'login' ? 'register' : 'login');
            }}
          >
            <Text style={[styles.outlineBtnText, { color: colors.primary }]}>
              {step === 'login' ? 'Create New Account' : 'Already have an account? Login'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  welcomeSafe: { flex: 1 },
  welcomeWrap: { flex: 1, justifyContent: 'space-between', padding: SPACING.xl, zIndex: 1 },
  welcomeTopBar: { alignItems: 'flex-end' },
  themeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  themeChipText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  welcomeHero: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  heroIconOuter: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  heroIconInner: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  welcomeBrand: { fontSize: 34, fontWeight: '800', color: '#FFFFFF' },
  welcomeTagline: { fontSize: 15, marginTop: 4, fontWeight: '500' },
  featureRow: { flexDirection: 'row', gap: 20, marginTop: 36 },
  featureItem: { alignItems: 'center', width: 82 },
  featureBubble: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  featureLabel: {
    fontSize: 11,
    color: '#FFFFFF',
    textAlign: 'center',
    fontWeight: '600',
    lineHeight: 15,
  },
  welcomeFooter: { gap: 12 },
  getStartedBtn: {
    borderRadius: RADIUS.md,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  getStartedText: { fontSize: 16, fontWeight: '800' },
  safe: { flex: 1 },
  flex: { flex: 1, zIndex: 1 },
  container: { flexGrow: 1, padding: SPACING.lg },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  backRow: { padding: 4, marginBottom: SPACING.sm },
  brandBox: { alignItems: 'center', marginBottom: SPACING.lg },
  logoTile: {
    width: 56,
    height: 56,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  appTitle: { fontSize: 24, fontWeight: '800' },
  appSubtitle: { fontSize: 13, marginTop: 4 },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    marginBottom: SPACING.md,
  },
  inputIcon: { marginRight: 10 },
  inputField: { flex: 1, paddingVertical: 12, fontSize: 15 },
  eyeBtn: { padding: 4 },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: RADIUS.sm,
    marginBottom: SPACING.md,
  },
  errorText: { flex: 1, fontSize: 13, fontWeight: '500' },
  primaryBtn: { borderRadius: RADIUS.md, paddingVertical: 14, alignItems: 'center', marginTop: SPACING.xs },
  disabled: { opacity: 0.7 },
  primaryBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  orRow: { flexDirection: 'row', alignItems: 'center', marginVertical: SPACING.md, gap: 10 },
  orLine: { flex: 1, height: 1 },
  orText: { fontSize: 12, fontWeight: '600' },
  outlineBtn: { borderWidth: 1.5, borderRadius: RADIUS.md, paddingVertical: 13, alignItems: 'center' },
  outlineBtnText: { fontSize: 15, fontWeight: '700' },
});
