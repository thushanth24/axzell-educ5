import { useEffect, useRef, useState } from 'react';
import { BackHandler, Image, Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, Button, Notice, ui } from '@/components/ui/primitives';
import { academy } from '@/constants/academy';
import { ta } from '@/constants/tamil';
import { colors, font, radius } from '@/constants/theme';
import { GradeSelection } from '@/features/grades/grade-selection';
import { normalizePhone } from '@/storage/student-session';
import type { GradeLevel } from '@/types/education';
import { useStudentSession } from './student-session-provider';

const mark: number = require('../../../assets/images/axzell-mark.webp');

export function LoginScreen() {
  const { confirmPhone, register } = useStudentSession();
  const [step, setStep] = useState<'phone' | 'code' | 'profile'>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [grade, setGrade] = useState<GradeLevel>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [focused, setFocused] = useState(false);
  const pending = useRef(false);
  const phoneNumber = normalizePhone(phone);
  const fullName = name.trim().replace(/\s+/g, ' ');

  function back() {
    if (pending.current) return;
    Keyboard.dismiss();
    setFocused(false);
    setError(undefined);
    setStep(step === 'profile' ? 'code' : 'phone');
  }

  useEffect(() => {
    if (step === 'phone' || Platform.OS !== 'android') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!pending.current) {
        setError(undefined);
        setFocused(false);
        setStep(step === 'profile' ? 'code' : 'phone');
      }
      return true;
    });
    return () => subscription.remove();
  }, [step]);

  async function submit() {
    if (pending.current) return;
    setError(undefined);
    if (!phoneNumber) { setError(ta.invalidPhone); return; }
    if (step === 'phone') {
      Keyboard.dismiss();
      setFocused(false);
      setCode('');
      setName('');
      setGrade(undefined);
      setStep('code');
      return;
    }
    if (step === 'code' && !/^\d+$/.test(code)) return;
    if (step === 'profile' && (!fullName || !grade)) return;

    Keyboard.dismiss();
    setFocused(false);
    pending.current = true;
    setBusy(true);
    try {
      if (step === 'code') {
        if (!await confirmPhone(phoneNumber)) setStep('profile');
      } else if (grade) {
        await register(phoneNumber, fullName, grade);
      }
    } catch {
      setError(ta.profileStorageError);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  const disabled = step === 'phone' ? !phone.trim() : step === 'code' ? !code : !fullName || !grade;
  const field = {
    style: [styles.input, focused && styles.inputFocused],
    onFocus: () => setFocused(true),
    onBlur: () => setFocused(false),
    selectionColor: colors.primary,
  };
  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView style={styles.frame} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.brand}>
            <View style={styles.markTile}>
              <Image
                source={academy.logo ? { uri: academy.logo } : mark}
                accessible={false}
                resizeMode="contain"
                style={styles.mark}
              />
            </View>
            <AppText variant="label" color={colors.forest} style={styles.brandName}>
              {academy.name}
            </AppText>
          </View>
          <View style={styles.content}>
            <AppText variant="hero" accessibilityRole="header" color={colors.textStrong}>
              {step === 'phone' ? ta.signIn : step === 'code' ? ta.otpCode : ta.profileSetup}
            </AppText>

            {step === 'phone' ? (
              <View style={ui.stackSmall}>
                <AppText variant="label">{ta.phoneNumber}</AppText>
                <TextInput
                  {...field}
                  accessibilityLabel={ta.phoneNumber}
                  placeholder="077 123 4567"
                  placeholderTextColor={colors.muted}
                  autoComplete="tel"
                  keyboardType="phone-pad"
                  maxLength={26}
                  value={phone}
                  onChangeText={setPhone}
                  onSubmitEditing={() => void submit()}
                />
              </View>
            ) : step === 'code' ? (
              <>
                <AppText variant="small" color={colors.muted} style={styles.number}>{phoneNumber}</AppText>
                <TextInput
                  {...field}
                  accessibilityLabel={ta.otpCode}
                  style={[field.style, styles.codeInput]}
                  autoComplete="off"
                  keyboardType="number-pad"
                  maxLength={12}
                  editable={!busy}
                  value={code}
                  onChangeText={(value) => setCode(value.replace(/\D/g, ''))}
                  onSubmitEditing={() => void submit()}
                />
                <AppText variant="small" color={colors.muted}>{ta.otpDemo}</AppText>
              </>
            ) : (
              <>
                <View style={ui.stackSmall}>
                  <AppText variant="label">{ta.studentName}</AppText>
                  <TextInput
                    {...field}
                    accessibilityLabel={ta.studentName}
                    autoComplete="name"
                    autoCapitalize="words"
                    maxLength={80}
                    editable={!busy}
                    value={name}
                    onChangeText={setName}
                  />
                </View>
                <GradeSelection selectGrade={setGrade} selectedGrade={grade} disabled={busy} />
              </>
            )}
            {error ? <Notice alert>{error}</Notice> : null}
            <Button
              label={step === 'phone' ? ta.continueLabel : step === 'code' ? ta.confirmCode : ta.createProfile}
              style={styles.action}
              disabled={disabled}
              busy={busy}
              onPress={() => void submit()}
            />
            {step !== 'phone' ? (
              <Button
                label={step === 'code' ? ta.editPhone : ta.back}
                variant="plain"
                style={styles.secondaryAction}
                disabled={busy}
                onPress={back}
              />
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  frame: { flex: 1 },
  scroll: {
    flexGrow: 1, width: '100%', maxWidth: 430, alignSelf: 'center', justifyContent: 'center',
    paddingHorizontal: 24, paddingTop: 24, paddingBottom: 56, gap: 23,
  },
  brand: { alignItems: 'center', gap: 10 },
  brandName: { fontSize: 17, lineHeight: 24, textAlign: 'center' },
  markTile: {
    width: 88, height: 88, borderRadius: 22, backgroundColor: colors.paper, borderColor: colors.lineStrong,
    borderWidth: 1, alignItems: 'center', justifyContent: 'center',
  },
  mark: { width: 64, height: 64 },
  content: { gap: 12 },
  input: {
    minHeight: 50, paddingHorizontal: 13, paddingVertical: 9, fontFamily: font.medium, fontSize: 16,
    color: colors.textStrong, backgroundColor: colors.page, borderWidth: 1, borderColor: colors.lineStrong, borderRadius: radius.icon,
  },
  inputFocused: { borderColor: colors.primary, backgroundColor: colors.paper },
  codeInput: { letterSpacing: 2, fontVariant: ['tabular-nums'] },
  action: { marginTop: 2 },
  secondaryAction: { alignSelf: 'center', minHeight: 44, marginTop: -5 },
  number: { fontVariant: ['tabular-nums'] },
});
