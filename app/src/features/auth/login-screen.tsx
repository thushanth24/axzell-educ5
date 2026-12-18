import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, Button, Icon, IconButton, Notice, ui } from '@/components/ui/primitives';
import { academy } from '@/constants/academy';
import { ta } from '@/constants/tamil';
import { colors, font, radius } from '@/constants/theme';
import { GradeSelection } from '@/features/grades/grade-selection';
import { useReduceMotion } from '@/hooks/use-reduce-motion';
import { normalizePhone } from '@/storage/student-session';
import type { GradeLevel } from '@/types/education';
import { DeleteAccountControl } from './delete-account-control';
import { useStudentSession } from './student-session-provider';

const mark: number = require('../../../assets/images/axzell-mark.webp');
const practiceArt: number = require('../../../assets/images/practice-art.webp');
const otpArt: number = require('../../../assets/images/otp-art.webp');
const OTP_LENGTH = 6;
const RESEND_SECONDS = 30;
const STEPS = ['phone', 'code', 'profile'] as const;

function hasErrorCode(error: unknown, code: string) {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === code;
}

function isRateLimited(error: unknown) {
  return typeof error === 'object' && error !== null && 'status' in error && error.status === 429;
}

export function LoginScreen() {
  const { requestCode, confirmPhone, register, signOut, verifiedPhone, profileDefaults } = useStudentSession();
  const router = useRouter();
  const [phoneStep, setPhoneStep] = useState<'phone' | 'code'>('phone');
  const step = verifiedPhone ? 'profile' : phoneStep;
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState<string>();
  const [grade, setGrade] = useState<GradeLevel>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [resendAt, setResendAt] = useState(0);
  const [resendSeconds, setResendSeconds] = useState(0);
  const [focusedField, setFocusedField] = useState<'phone' | 'code' | 'name' | null>(null);
  const pending = useRef(false);
  const reduceMotion = useReduceMotion();
  const lastStepIndex = useRef(0);
  const [fade] = useState(() => new Animated.Value(1));
  const [slide] = useState(() => new Animated.Value(0));

  const phoneNumber = normalizePhone(phone);
  const enteredName = name ?? profileDefaults?.name ?? '';
  const fullName = enteredName.trim().replace(/\s+/g, ' ');
  const selectedGrade = profileDefaults?.grade ?? grade;
  const stepIndex = STEPS.indexOf(step);

  useEffect(() => {
    if (lastStepIndex.current === stepIndex) return;
    const forward = stepIndex > lastStepIndex.current;
    lastStepIndex.current = stepIndex;
    if (reduceMotion) {
      fade.setValue(1);
      slide.setValue(0);
      return;
    }
    fade.setValue(0.35);
    slide.setValue(forward ? 18 : -18);
    const useNativeDriver = Platform.OS !== 'web';
    const entrance = Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 200, useNativeDriver }),
      Animated.timing(slide, { toValue: 0, duration: 220, useNativeDriver }),
    ]);
    entrance.start();
    return () => entrance.stop();
  }, [fade, slide, stepIndex, reduceMotion]);

  const back = useCallback(async () => {
    if (pending.current) return;
    Keyboard.dismiss();
    setFocusedField(null);
    setError(undefined);
    setPhoneStep('phone');
    if (!verifiedPhone) return;

    pending.current = true;
    setBusy(true);
    try {
      await signOut();
    } catch {
      setError(ta.profileStorageError);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }, [signOut, verifiedPhone]);

  useEffect(() => {
    if (step === 'phone' || Platform.OS !== 'android') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      void back();
      return true;
    });
    return () => subscription.remove();
  }, [back, step]);

  useEffect(() => {
    if (step !== 'code' || !resendAt) return;
    const timer = setInterval(() => {
      const seconds = Math.max(0, Math.ceil((resendAt - Date.now()) / 1000));
      setResendSeconds(seconds);
      if (!seconds) clearInterval(timer);
    }, 200);
    return () => clearInterval(timer);
  }, [resendAt, step]);

  function startResendTimer() {
    setResendAt(Date.now() + RESEND_SECONDS * 1000);
    setResendSeconds(RESEND_SECONDS);
  }

  async function sendCode(number: string) {
    pending.current = true;
    setBusy(true);
    setError(undefined);
    try {
      await requestCode(number);
      setCode('');
      startResendTimer();
      setPhoneStep('code');
    } catch (cause) {
      setError(isRateLimited(cause) ? ta.otpRateLimited : ta.otpSendError);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  async function submit() {
    if (pending.current) return;
    setError(undefined);
    if (step !== 'profile' && !phoneNumber) {
      setError(ta.invalidPhone);
      return;
    }
    if (step === 'phone' && phoneNumber) {
      Keyboard.dismiss();
      setFocusedField(null);
      setName(undefined);
      setGrade(undefined);
      await sendCode(phoneNumber);
      return;
    }
    if (step === 'code' && code.length !== OTP_LENGTH) return;
    if (step === 'profile' && (!fullName || !selectedGrade)) return;

    Keyboard.dismiss();
    setFocusedField(null);
    pending.current = true;
    setBusy(true);
    try {
      if (step === 'code' && phoneNumber) {
        await confirmPhone(phoneNumber, code);
        setPhoneStep('phone');
      } else if (step === 'profile' && selectedGrade) {
        await register(fullName, selectedGrade);
      }
    } catch (cause) {
      if (step === 'profile') setError(ta.profileStorageError);
      else if (isRateLimited(cause)) setError(ta.otpRateLimited);
      else if (hasErrorCode(cause, 'otp_expired')) setError(ta.otpInvalid);
      else setError(ta.otpVerifyError);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  const disabled = step === 'phone' ? !phone.trim() : step === 'code' ? code.length !== OTP_LENGTH : !fullName || !selectedGrade;

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.topBar}>
        <View style={styles.topBarSide}>
          {step !== 'phone' ? (
            <IconButton
              label={ta.editPhone}
              icon="chevron-back"
              tone="ghost"
              disabled={busy}
              onPress={() => void back()}
            />
          ) : null}
        </View>
        <View style={styles.stepDots} accessibilityRole="progressbar" accessibilityValue={{ min: 1, max: 3, now: stepIndex + 1 }}>
          {STEPS.map((item, idx) => (
            <View
              key={item}
              style={[
                styles.stepDot,
                idx === stepIndex && styles.stepDotActive,
                idx < stepIndex && styles.stepDotDone,
              ]}
            />
          ))}
        </View>
        <View style={styles.topBarSide} />
      </View>

      <KeyboardAvoidingView style={styles.frame} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View style={[styles.cardWrap, step !== 'profile' && styles.authSpacing, { opacity: fade, transform: [{ translateX: slide }] }]}>
            {step === 'profile' ? (
              <View style={styles.brandHeader}>
                <View style={styles.markTile}>
                  <Image
                    source={academy.logo ? { uri: academy.logo } : mark}
                    accessible={false}
                    resizeMode="contain"
                    style={styles.mark}
                  />
                </View>
                <AppText variant="title" color={colors.primaryDark} style={ui.centerText}>{academy.name}</AppText>
              </View>
            ) : null}

            <View style={styles.headerBlock}>
              {step === 'phone' ? (
                <>
                  <Image source={practiceArt} resizeMode="contain" accessible={false} style={styles.practiceArt} />
                  <AppText variant="label" color={colors.primaryDark} style={ui.centerText}>{academy.name}</AppText>
                  <AppText variant="hero" accessibilityRole="header" color={colors.textStrong} style={ui.centerText}>{ta.signIn}</AppText>
                  <AppText color={colors.muted} style={styles.intro}>{ta.homeIntro}</AppText>
                </>
              ) : step === 'code' ? (
                <>
                  <Image source={otpArt} resizeMode="contain" accessible={false} style={styles.otpArt} />
                  <AppText variant="hero" accessibilityRole="header" color={colors.forest} style={ui.centerText}>{ta.otpCode}</AppText>
                  <AppText color={colors.muted} style={styles.number}>{ta.otpPrompt} {phoneNumber}</AppText>
                </>
              ) : <AppText variant="hero" accessibilityRole="header" color={colors.forest} style={ui.centerText}>{ta.profileSetup}</AppText>}
            </View>

            {step === 'phone' ? (
              <View style={ui.stackSmall}>
                <AppText variant="label" color={colors.textStrong}>{ta.parentPhone}</AppText>
                <View style={[styles.inputBox, focusedField === 'phone' && styles.inputBoxFocused]}>
                  <Icon
                    name="call-outline"
                    size={19}
                    color={focusedField === 'phone' ? colors.primaryDark : colors.muted}
                  />
                  <View style={styles.inputDivider} />
                  <TextInput
                    style={styles.textInput}
                    accessibilityLabel={ta.parentPhone}
                    placeholder="077 123 4567"
                    placeholderTextColor={colors.muted}
                    autoComplete="tel"
                    keyboardType="phone-pad"
                    editable={!busy}
                    maxLength={26}
                    selectionColor={colors.primary}
                    onFocus={() => setFocusedField('phone')}
                    onBlur={() => setFocusedField(null)}
                    value={phone}
                    onChangeText={setPhone}
                    onSubmitEditing={() => void submit()}
                  />
                </View>
              </View>
            ) : step === 'code' ? (
              <View style={styles.otpRow}>
                <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.otpCells}>
                  {Array.from({ length: OTP_LENGTH }, (_, idx) => {
                    const digit = code[idx] ?? '';
                    const isCurrent = (!code && idx === 0) || (focusedField === 'code' && code.length === idx);
                    return (
                      <View
                        key={idx}
                        style={[
                          styles.otpCell,
                          digit !== '' && styles.otpCellFilled,
                          isCurrent && styles.otpCellActive,
                        ]}
                      >
                        <AppText variant="title" color={colors.textStrong} style={styles.otpDigit}>
                          {digit}
                        </AppText>
                      </View>
                    );
                  })}
                </View>
                <TextInput
                  style={styles.hiddenOtpInput}
                  accessibilityLabel={ta.otpCode}
                  autoComplete={Platform.OS === 'android' ? 'sms-otp' : 'one-time-code'}
                  textContentType="oneTimeCode"
                  keyboardType="number-pad"
                  maxLength={OTP_LENGTH}
                  editable={!busy}
                  caretHidden
                  onFocus={() => setFocusedField('code')}
                  onBlur={() => setFocusedField(null)}
                  value={code}
                  onChangeText={(value) => setCode(value.replace(/\D/g, '').slice(0, OTP_LENGTH))}
                  onSubmitEditing={() => void submit()}
                />
              </View>
            ) : (
              <View style={styles.profileSection}>
                <View style={ui.stackSmall}>
                  <AppText variant="label" color={colors.textStrong}>
                    {ta.studentName}
                  </AppText>
                  <View style={[styles.inputBox, focusedField === 'name' && styles.inputBoxFocused]}>
                    <Icon
                      name="person-outline"
                      size={19}
                      color={focusedField === 'name' ? colors.primaryDark : colors.muted}
                    />
                    <TextInput
                      style={[styles.textInput, styles.studentNameInput]}
                      accessibilityLabel={ta.studentName}
                      autoComplete="name"
                      autoCapitalize="words"
                      maxLength={80}
                      editable={!busy}
                      selectionColor={colors.primary}
                      onFocus={() => setFocusedField('name')}
                      onBlur={() => setFocusedField(null)}
                      value={enteredName}
                      onChangeText={setName}
                    />
                  </View>
                </View>
                <GradeSelection selectGrade={setGrade} selectedGrade={selectedGrade}
                  disabled={busy || !!profileDefaults?.grade} showHeading={!profileDefaults?.grade} />
              </View>
            )}

            {error ? <Notice alert>{error}</Notice> : null}

            <Button
              label={step === 'phone' ? ta.sendCode : step === 'code' ? ta.confirmCode : ta.createProfile}
              style={styles.action}
              disabled={disabled}
              busy={busy}
              onPress={() => void submit()}
            />
            {step === 'code' ? (
              <Button
                variant="plain"
                label={resendSeconds > 0 ? `${ta.resendCode} · 00:${String(resendSeconds).padStart(2, '0')}` : ta.resendCode}
                disabled={resendSeconds > 0 || busy}
                onPress={() => {
                  if (phoneNumber && !pending.current && Date.now() >= resendAt) void sendCode(phoneNumber);
                }}
                style={styles.resend}
              />
            ) : null}
            {step === 'profile' ? <DeleteAccountControl disabled={busy} /> : null}
            <View style={[ui.wrap, styles.helpLinks]}>
              <Button label={ta.privacy} variant="plain" disabled={busy} onPress={() => router.push('/privacy')} />
              <Button label={ta.support} variant="plain" disabled={busy} onPress={() => router.push('/support')} />
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const cardShadow = Platform.select({
  ios: {
    shadowColor: '#0b1e16',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
  },
  android: { elevation: 2 },
  default: { boxShadow: '0 3px 10px #0b1e160e' },
});

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.page },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    minHeight: 48,
    paddingHorizontal: 16,
  },
  topBarSide: { width: 44, alignItems: 'flex-start' },
  stepDots: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepDot: { width: 18, height: 4, borderRadius: 2, backgroundColor: colors.lineStrong },
  stepDotDone: { backgroundColor: colors.primary },
  stepDotActive: { width: 28, backgroundColor: colors.primaryDark },
  frame: { flex: 1 },
  scroll: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 36,
  },
  cardWrap: {
    gap: 20,
    paddingHorizontal: 20,
    paddingVertical: 24,
    backgroundColor: colors.paper,
    borderColor: colors.line,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.hero,
  },
  authSpacing: { gap: 20 },
  brandHeader: { alignItems: 'center', gap: 4 },
  markTile: {
    width: 63,
    height: 63,
    borderRadius: 17,
    backgroundColor: colors.white,
    borderColor: colors.lineStrong,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
    ...cardShadow,
  },
  mark: { width: 45, height: 45 },
  headerBlock: { gap: 7, alignItems: 'center' },
  intro: { textAlign: 'center', maxWidth: 300 },
  practiceArt: { width: '58%', maxWidth: 190, height: 105 },
  otpArt: { width: 94, height: 79 },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    paddingHorizontal: 14,
    gap: 10,
    backgroundColor: colors.input,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    borderRadius: radius.control,
  },
  inputBoxFocused: {
    borderWidth: 1.5,
    borderColor: colors.primaryDark,
    backgroundColor: colors.white,
  },
  inputDivider: { width: 1, height: 20, backgroundColor: colors.lineStrong },
  textInput: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 10,
    fontSize: 17,
    color: colors.textStrong,
  },
  studentNameInput: { fontFamily: font.medium },
  helpLinks: { justifyContent: 'center' },
  otpRow: { position: 'relative' },
  otpCells: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  otpCell: {
    flex: 1,
    height: 54,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpCellFilled: {
    borderColor: colors.primary,
    backgroundColor: colors.white,
  },
  otpCellActive: {
    borderWidth: 2,
    borderColor: colors.primaryDark,
    backgroundColor: colors.white,
  },
  otpDigit: { fontSize: 22, lineHeight: 28, fontVariant: ['tabular-nums'] },
  hiddenOtpInput: {
    ...StyleSheet.absoluteFill,
    opacity: 0.02,
    color: 'transparent',
  },
  profileSection: { gap: 16 },
  action: { marginTop: 2, minHeight: 52 },
  resend: { marginTop: -10, minHeight: 44, alignSelf: 'center' },
  number: { textAlign: 'center', fontVariant: ['tabular-nums'] },
});
