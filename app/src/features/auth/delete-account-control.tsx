import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Keyboard, Platform, StyleSheet, View } from 'react-native';
import { FormField } from '@/components/ui/form-field';
import { Overlay } from '@/components/ui/overlay';
import { AppText, Button, Icon, IconTile, Notice, ui } from '@/components/ui/primitives';
import { ta } from '@/constants/tamil';
import { colors, radius, space } from '@/constants/theme';
import { useStudentSession, type DeletionChallenge } from './student-session-provider';

export function DeleteAccountControl({ disabled, renderTrigger }: {
  disabled?: boolean;
  renderTrigger?: (showConfirmation: () => void) => ReactNode;
}) {
  const { verifiedPhone, requestDeletionCode, verifyDeletionCode, deleteAccount } = useStudentSession();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [challenge, setChallenge] = useState<DeletionChallenge | null>(null);
  const [code, setCode] = useState('');
  const [verified, setVerified] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(0);
  const pending = useRef(false);
  const phone = challenge?.phone ?? verifiedPhone;

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = setTimeout(() => setResendSeconds(seconds => Math.max(0, seconds - 1)), 1000);
    return () => clearTimeout(timer);
  }, [resendSeconds]);

  function showConfirmation() {
    if (disabled) return;
    setError('');
    setChallenge(null);
    setCode('');
    setVerified(false);
    setOpen(true);
  }

  async function sendCode() {
    if (pending.current || resendSeconds > 0) return;
    Keyboard.dismiss();
    pending.current = true;
    setBusy(true);
    setError('');
    setCode('');
    setVerified(false);
    setChallenge(null);
    try {
      setChallenge(await requestDeletionCode());
      setResendSeconds(60);
    } catch {
      setError(ta.otpSendError);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  async function confirm() {
    if (pending.current || !challenge || (!verified && code.length !== 6)) return;
    Keyboard.dismiss();
    pending.current = true;
    setBusy(true);
    setError('');
    let otpVerified = verified;
    try {
      if (!otpVerified) {
        await verifyDeletionCode(challenge, code);
        otpVerified = true;
        setVerified(true);
      }
      await deleteAccount(challenge);
      setOpen(false);
    } catch {
      setError(otpVerified ? ta.deleteAccountError : ta.otpInvalid);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <>
      {renderTrigger ? renderTrigger(showConfirmation) : (
        <Button label={ta.deleteAccount} variant="plain" icon="trash-outline" disabled={disabled} onPress={showConfirmation} />
      )}
      {open ? (
        <Overlay title={ta.deleteAccount} close={() => setOpen(false)} dismissible={!busy} keyboardAvoiding>
          <View style={styles.warning}>
            <IconTile name="trash-outline" tone="rose" />
            <View style={ui.grow}>
              <AppText variant="label" color={colors.red}>{ta.permanentDeletion}</AppText>
              <AppText style={styles.warningCopy} variant="small" color={colors.red}>{ta.deleteAccountConfirm}</AppText>
            </View>
          </View>
          {phone && !verified ? (
            <View style={styles.phone}>
              <IconTile name="shield-checkmark-outline" />
              <View style={ui.grow}>
                <AppText variant="small" color={colors.muted}>{challenge ? ta.deletionCodeSent : ta.deletionPhone}</AppText>
                <AppText variant="label" color={colors.textStrong}>•••• {phone.slice(-4)}</AppText>
              </View>
              <Icon name="lock-closed-outline" size={16} color={colors.muted} />
            </View>
          ) : null}
          {challenge && !verified ? (
            <FormField label={ta.otpCode} placeholder="· · · · · ·" keyboardType="number-pad" style={styles.code}
              autoComplete={Platform.OS === 'android' ? 'sms-otp' : 'one-time-code'} textContentType="oneTimeCode"
              maxLength={6} value={code} editable={!busy} invalid={error === ta.otpInvalid}
              onChangeText={value => { setCode(value.replace(/\D/g, '')); setError(''); }} />
          ) : null}
          {verified ? <Notice tone="mint">{ta.deletionVerified}</Notice> : null}
          {error ? <Notice alert>{error}</Notice> : null}
          {challenge ? <Button label={verified ? ta.deleteAccount : ta.verifyAndDelete} variant="danger" icon="trash-outline"
            busy={busy} disabled={!verified && code.length !== 6} onPress={() => void confirm()} /> :
            <Button label={resendSeconds > 0 ? `${ta.sendCode} (${resendSeconds}s)` : ta.sendCode} icon="shield-checkmark-outline" busy={busy}
              disabled={resendSeconds > 0} onPress={() => void sendCode()} />}
          <View style={styles.secondaryActions}>
            {challenge ? <Button label={resendSeconds > 0 ? `${ta.resendCode} (${resendSeconds}s)` : ta.resendCode}
              variant="plain" style={styles.action} disabled={busy || resendSeconds > 0} onPress={() => void sendCode()} /> : null}
            <Button label={ta.cancelDeletion} variant="plain" style={styles.action} disabled={busy} onPress={() => setOpen(false)} />
          </View>
        </Overlay>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  warning: {
    flexDirection: 'row', alignItems: 'flex-start', gap: space.md,
    padding: space.md, backgroundColor: colors.rose, borderRadius: radius.control,
    borderWidth: 1, borderColor: colors.redLine,
  },
  warningCopy: { marginTop: space.xs },
  phone: {
    flexDirection: 'row', alignItems: 'center', gap: space.md,
    padding: space.md, borderRadius: radius.control, borderWidth: 1, borderColor: colors.line,
    backgroundColor: colors.input,
  },
  code: { textAlign: 'center', fontSize: 22, letterSpacing: 5, fontVariant: ['tabular-nums'] },
  secondaryActions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  action: { flexGrow: 1, flexShrink: 1 },
});
