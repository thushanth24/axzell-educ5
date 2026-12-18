import { useRef, useState, type ReactNode } from 'react';
import { Overlay } from '@/components/ui/overlay';
import { AppText, Button, Notice } from '@/components/ui/primitives';
import { ta } from '@/constants/tamil';
import { useStudentSession } from './student-session-provider';

export function DeleteAccountControl({ disabled, renderTrigger }: {
  disabled?: boolean;
  renderTrigger?: (showConfirmation: () => void) => ReactNode;
}) {
  const { deleteAccount } = useStudentSession();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const pending = useRef(false);

  function showConfirmation() {
    if (disabled) return;
    setError(false);
    setOpen(true);
  }

  async function confirm() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError(false);
    try {
      await deleteAccount();
      setOpen(false);
    } catch {
      setError(true);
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
        <Overlay title={ta.deleteAccount} close={() => setOpen(false)} dismissible={!busy}>
          <AppText>{ta.deleteAccountConfirm}</AppText>
          {error ? <Notice alert>{ta.deleteAccountError}</Notice> : null}
          <Button label={ta.close} variant="secondary" disabled={busy} onPress={() => setOpen(false)} />
          <Button label={ta.deleteAccount} variant="danger" icon="trash-outline" busy={busy} onPress={() => void confirm()} />
        </Overlay>
      ) : null}
    </>
  );
}
