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
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, Button, IconButton, Notice } from '@/components/ui/primitives';
import { FormField } from '@/components/ui/form-field';
import { academy } from '@/constants/academy';
import { ta } from '@/constants/tamil';
import { colors, font, motion, radius, size, space } from '@/constants/theme';
import { GradeSelection } from '@/features/grades/grade-selection';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import { useReduceMotion } from '@/hooks/use-reduce-motion';
import { normalizePhone } from '@/storage/student-session';
import type { GradeLevel } from '@/types/education';
import { DeleteAccountControl } from './delete-account-control';
import { useStudentSession } from './student-session-provider';

const mark: number = require('../../../assets/images/axzell-mark.webp');
const studyRoom: number = require('../../../assets/images/axzell-study-room.webp');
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
  const { compactPhoto, short, splitLogin, gutter } = useResponsiveLayout();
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
    fade.setValue(0.72);
    slide.setValue(forward ? 8 : -8);
    const useNativeDriver = Platform.OS !== 'web';
    const entrance = Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: motion.transition, useNativeDriver }),
      Animated.timing(slide, { toValue: 0, duration: motion.transition, useNativeDriver }),
    ]);
    entrance.start();
    return () => entrance.stop();
  }, [fade, slide, stepIndex, reduceMotion]);

  const back = useCallback(async () => {
    if (pending.current) return;
    Keyboard.dismiss();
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
      setName(undefined);
      setGrade(undefined);
      await sendCode(phoneNumber);
      return;
    }
    if (step === 'code' && code.length !== OTP_LENGTH) return;
    if (step === 'profile' && (!fullName || !selectedGrade)) return;

    Keyboard.dismiss();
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

  const title = step === 'phone' ? ta.signIn : step === 'code' ? ta.otpCode : ta.profileSetup;

  return (
    <SafeAreaView style={styles.screen}>
      <View style={[styles.toolbar, { paddingHorizontal: gutter }, splitLogin && styles.wideContent]}>
        {step !== 'phone' && (
          <IconButton label={ta.editPhone} icon="chevron-back" tone="ghost" disabled={busy} onPress={() => void back()} />
        )}
        <Image source={academy.logo ? { uri: academy.logo } : mark} accessible={false} resizeMode="contain" style={styles.mark} />
        <AppText variant="label" color={colors.textStrong} style={styles.brand}>{academy.name}</AppText>
      </View>

      <KeyboardAvoidingView style={styles.frame} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={[styles.content, { paddingHorizontal: gutter }, splitLogin && styles.wideContent, splitLogin && styles.centeredContent]} keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag" automaticallyAdjustKeyboardInsets={false}>
          <Animated.View style={[styles.stage, step === 'phone' && splitLogin && styles.splitStage, { opacity: fade, transform: [{ translateX: slide }] }]}>
            {step === 'phone' && !short ? (
              <View style={[styles.studyRoom, compactPhoto && styles.compactPhoto, splitLogin && styles.widePhoto]}>
                <Image source={studyRoom} resizeMode="cover" accessible={false} style={styles.photo} />
              </View>
            ) : null}
            <View style={[styles.form, step === 'phone' && splitLogin && styles.wideForm]}>
              {step !== 'phone' && (
                <View style={styles.stepGroup}>
                  <AppText variant="small" color={colors.muted}>{ta.signInStep(stepIndex + 1)}</AppText>
                  <View style={styles.steps} accessibilityRole="progressbar"
                    accessibilityLabel={ta.signIn}
                    accessibilityValue={{ min: 1, max: STEPS.length, now: stepIndex + 1 }}>
                    {STEPS.map((item, index) => <View key={item} style={[styles.step, index <= stepIndex && styles.stepActive]} />)}
                  </View>
                </View>
              )}

              <View style={styles.heading}>
                <AppText variant="hero" accessibilityRole="header" color={colors.textStrong}>{title}</AppText>
                {step === 'phone' && <AppText color={colors.muted}>{ta.homeIntro}</AppText>}
                {step === 'code' && (
                  <AppText color={colors.muted}>{ta.otpPrompt} <AppText variant="label">{phoneNumber}</AppText></AppText>
                )}
              </View>

              {step === 'phone' ? (
                <View style={styles.fieldGroup}>
                  <FormField label={ta.parentPhone} icon="call-outline" placeholder={ta.phoneExample}
                    autoComplete="tel" keyboardType="phone-pad" editable={!busy} maxLength={26}
                    value={phone} onChangeText={setPhone} invalid={error === ta.invalidPhone}
                    onSubmitEditing={() => void submit()} />
                  <AppText variant="small" color={colors.muted}>{ta.phoneHelp}</AppText>
                </View>
              ) : step === 'code' ? (
                <FormField label={ta.otpCode} placeholder="· · · · · ·" style={styles.code}
                  autoComplete={Platform.OS === 'android' ? 'sms-otp' : 'one-time-code'}
                  textContentType="oneTimeCode" keyboardType="number-pad" maxLength={OTP_LENGTH}
                  editable={!busy} invalid={error === ta.otpInvalid} value={code}
                  onChangeText={(value) => setCode(value.replace(/\D/g, '').slice(0, OTP_LENGTH))}
                  onSubmitEditing={() => void submit()} />
              ) : (
                <View style={styles.fields}>
                  <FormField label={ta.studentName} icon="person-outline" autoComplete="name" autoCapitalize="words"
                    maxLength={80} editable={!busy} value={enteredName} onChangeText={setName} style={styles.name} />
                  <GradeSelection selectGrade={setGrade} selectedGrade={selectedGrade}
                    disabled={busy || !!profileDefaults?.grade} showHeading={!profileDefaults?.grade} />
                </View>
              )}

              {error && <Notice alert>{error}</Notice>}
              <View style={styles.actions}>
                <Button key={step} label={step === 'phone' ? ta.sendCode : step === 'code' ? ta.confirmCode : ta.createProfile}
                  icon="arrow-forward" iconPosition="end" disabled={disabled} busy={busy} onPress={() => void submit()} />
                {step === 'code' && (
                  <Button variant="plain" label={resendSeconds > 0 ? `${ta.resendCode} · 00:${String(resendSeconds).padStart(2, '0')}` : ta.resendCode}
                    disabled={resendSeconds > 0 || busy}
                    onPress={() => { if (phoneNumber && !pending.current && resendSeconds === 0) void sendCode(phoneNumber); }} />
                )}
                {step === 'profile' && <DeleteAccountControl disabled={busy} />}
              </View>
            </View>
          </Animated.View>

          <View style={styles.helpLinks}>
            <Button label={ta.privacy} variant="plain" disabled={busy} onPress={() => router.push('/privacy')} />
            <Button label={ta.support} variant="plain" disabled={busy} onPress={() => router.push('/support')} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.page },
  toolbar: {
    width: '100%', maxWidth: 480, alignSelf: 'center', minHeight: 64, gap: space.sm, paddingHorizontal: space.xl,
    flexDirection: 'row', alignItems: 'center',
  },
  mark: { width: 36, height: 36, borderRadius: radius.small, backgroundColor: colors.paper },
  brand: { flex: 1, minWidth: 0 },
  frame: { flex: 1 },
  content: {
    flexGrow: 1, width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: space.xl,
    paddingTop: space.sm, paddingBottom: space.xxl, gap: space.lg,
  },
  stage: { gap: space.lg, alignItems: 'center' },
  wideContent: { maxWidth: 960 },
  splitStage: { flexDirection: 'row', alignItems: 'center', gap: space.section },
  form: { width: '100%', maxWidth: 440, gap: space.lg },
  wideForm: { flex: 1, minWidth: 0 },
  widePhoto: { flex: 1, height: 'auto', aspectRatio: 4 / 3 },
  centeredContent: { justifyContent: 'center' },
  studyRoom: { width: '100%', height: 168, borderRadius: radius.hero, backgroundColor: colors.sage, overflow: 'hidden' },
  compactPhoto: { height: 112 },
  photo: { width: '100%', height: '100%' },
  heading: { gap: space.xs },
  steps: { flexDirection: 'row', gap: space.xs, maxWidth: 104 },
  step: { flex: 1, height: 4, backgroundColor: colors.line, borderRadius: radius.pill },
  stepActive: { backgroundColor: colors.blue },
  fields: { gap: space.lg },
  fieldGroup: { gap: space.xs },
  stepGroup: { gap: space.sm },
  actions: { gap: space.xs },
  code: { minHeight: size.button, fontSize: 22, fontVariant: ['tabular-nums'], letterSpacing: 4 },
  name: { fontFamily: font.regular },
  helpLinks: {
    flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: space.sm,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, paddingTop: space.sm,
  },
});
