import { useEffect, useRef, useState } from 'react';
import { BackHandler, Image, Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, Button, IconButton, Notice, ui } from '@/components/ui/primitives';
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
  const pending = useRef(false);
  const phoneNumber = normalizePhone(phone);
  const fullName = name.trim().replace(/\s+/g, ' ');

  function back() {
    if (pending.current) return;
    Keyboard.dismiss();
    setError(undefined);
    setStep(step === 'profile' ? 'code' : 'phone');
  }

  useEffect(() => {
    if (step === 'phone' || Platform.OS !== 'android') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!pending.current) {
        setError(undefined);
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
      setCode('');
      setName('');
      setGrade(undefined);
      setStep('code');
      return;
    }
    if (step === 'code' && !/^\d+$/.test(code)) return;
    if (step === 'profile' && (!fullName || !grade)) return;

    Keyboard.dismiss();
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
  return (
    <SafeAreaView style={styles.screen}>
      <View pointerEvents="none" style={styles.orbit}><View style={styles.orbitInner} /></View>
      <KeyboardAvoidingView style={styles.frame} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.brand, step !== 'phone' && styles.compactBrand]}>
            <View style={[styles.markTile, step !== 'phone' && styles.compactTile]}>
              <Image
                source={academy.logo ? { uri: academy.logo } : mark}
                accessible={false}
                resizeMode="contain"
                style={[styles.mark, step !== 'phone' && styles.compactMark]}
              />
            </View>
            <AppText variant="hero" color={colors.white} style={[styles.brandName, step !== 'phone' && styles.compactName]}>
              {academy.name}
            </AppText>
            {step === 'phone' ? <AppText variant="small" color={colors.onForest} style={ui.centerText}>{ta.tagline}</AppText> : null}
          </View>
          <View style={styles.content}>
            <View style={styles.heading}>
              {step !== 'phone' ? <IconButton label={ta.back} icon="chevron-back" disabled={busy} onPress={back} /> : null}
              <AppText variant={step === 'phone' ? 'hero' : 'title'} accessibilityRole="header" color={colors.textStrong} style={ui.grow}>
                {step === 'phone' ? ta.signIn : step === 'code' ? ta.otpTitle : ta.profileSetup}
              </AppText>
            </View>

            {step === 'phone' ? (
              <>
                <AppText color={colors.muted}>{ta.phoneIntro}</AppText>
                <View style={ui.stackSmall}>
                  <AppText variant="label">{ta.phoneNumber}</AppText>
                  <TextInput
                    accessibilityLabel={ta.phoneNumber}
                    style={styles.input}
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
              </>
            ) : step === 'code' ? (
              <>
                <AppText color={colors.muted} style={styles.number}>{phoneNumber}</AppText>
                <Notice>{ta.otpDemo}</Notice>
                <View style={ui.stackSmall}>
                  <AppText variant="label">{ta.otpCode}</AppText>
                  <TextInput
                    accessibilityLabel={ta.otpCode}
                    style={[styles.input, styles.codeInput]}
                    placeholder="000000"
                    placeholderTextColor={colors.muted}
                    autoComplete="off"
                    keyboardType="number-pad"
                    maxLength={12}
                    editable={!busy}
                    value={code}
                    onChangeText={(value) => setCode(value.replace(/\D/g, ''))}
                    onSubmitEditing={() => void submit()}
                  />
                </View>
              </>
            ) : (
              <>
                <View style={ui.stackSmall}>
                  <AppText variant="label">{ta.studentName}</AppText>
                  <TextInput
                    accessibilityLabel={ta.studentName}
                    style={styles.input}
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
              icon="arrow-forward"
              iconPosition="end"
              style={styles.action}
              disabled={disabled}
              busy={busy}
              onPress={() => void submit()}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.forest, overflow: 'hidden' },
  frame: { flex: 1 },
  scroll: {
    flexGrow: 1, width: '100%', maxWidth: 490, alignSelf: 'center', justifyContent: 'center',
    paddingHorizontal: 20, paddingVertical: 26, gap: 24,
  },
  orbit: {
    position: 'absolute', end: -156, top: -150, width: 496, height: 496, borderRadius: 248,
    backgroundColor: colors.forestLight, borderColor: '#f8dc9145', borderWidth: 1,
    justifyContent: 'center', alignItems: 'center',
  },
  orbitInner: { width: 438, height: 438, borderRadius: 219, borderColor: '#f8dc912d', borderWidth: 1 },
  brand: { alignItems: 'center', gap: 4 },
  compactBrand: { flexDirection: 'row', justifyContent: 'center', gap: 10 },
  brandName: { textAlign: 'center', fontSize: 27, lineHeight: 37 },
  markTile: {
    width: 66, height: 66, borderRadius: 20, backgroundColor: colors.white, borderColor: colors.goldLight,
    borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: 7,
  },
  mark: { width: 44, height: 44 },
  compactTile: { width: 44, height: 44, borderRadius: 13, marginBottom: 0 },
  compactMark: { width: 28, height: 28 },
  compactName: { fontSize: 21, lineHeight: 29, flexShrink: 1 },
  content: { gap: 15, padding: 19, borderRadius: radius.hero, backgroundColor: colors.paper },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  input: {
    minHeight: 52, paddingHorizontal: 14, paddingVertical: 9, fontFamily: font.medium, fontSize: 16,
    color: colors.textStrong, backgroundColor: colors.page, borderWidth: 1, borderColor: colors.lineStrong, borderRadius: radius.control,
  },
  codeInput: { letterSpacing: 4, fontVariant: ['tabular-nums'] },
  action: { minHeight: 54, marginTop: 3 },
  number: { fontVariant: ['tabular-nums'] },
});
