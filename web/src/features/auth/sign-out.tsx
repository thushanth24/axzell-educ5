"use client";
import { useState } from "react";
import { studentClient } from "@/lib/supabase/student-client";

export function SignOut() {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function signOut() {
    setBusy(true);
    setFailed(false);
    try {
      const { error } = await studentClient().auth.signOut({ scope: "local" });
      if (error) throw error;
      window.location.replace("/login");
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  return (
    <div>
      <button className="button secondary" type="button" disabled={busy} onClick={signOut}>
        {busy ? "Signing out…" : "Sign out"}
      </button>
      {failed && <p className="student-session-error" role="alert">Couldn’t sign out. Please try again.</p>}
    </div>
  );
}
