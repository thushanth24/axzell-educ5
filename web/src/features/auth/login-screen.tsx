"use client";

import { ArrowLeft, ArrowRight, BookOpen, Check, Smartphone } from "lucide-react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Suspense, useState, type FormEvent } from "react";
import { ta } from "@/constants/tamil";
import { studentClient } from "@/lib/supabase/student-client";

function normalizePhone(input: string) {
  const value = input.trim().replace(/[\s().-]/g, "");
  if (/^07\d{8}$/.test(value)) return "+94" + value.slice(1);
  const digits = value.replace(/^\+/, "");
  return /^947\d{8}$/.test(digits) ? "+" + digits : null;
}

function LoginForm() {
  const params = useSearchParams();
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [sentPhone, setSentPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const number = sentPhone || normalizePhone(phone);
    if (!number) { setError("Enter a valid Sri Lankan mobile number, such as 077 123 4567."); return; }
    if (sentPhone && !/^\d{6}$/.test(code)) { setError("Enter the 6-digit verification code."); return; }
    setBusy(true); setError("");
    try {
      const client = studentClient();
      if (!sentPhone) {
        const { error } = await client.auth.signInWithOtp({ phone: number, options: { channel: "sms" } });
        if (error) throw error;
        setSentPhone(number);
      } else {
        const { error } = await client.auth.verifyOtp({ phone: number, token: code, type: "sms" });
        if (error) throw error;
        const next = params.get("next");
        const origin = window.location.origin;
        const destination = next?.startsWith("/") && URL.canParse(next, origin) ? new URL(next, origin) : null;
        window.location.replace(destination?.origin === origin ? destination.href : "/dashboard");
      }
    } catch {
      setError(sentPhone ? "Couldn’t verify the code. Check it and try again." : "Couldn’t send the code. Please wait and try again.");
    } finally { setBusy(false); }
  }
  return (
    <div className="student-login-spread">
      <section className="student-login-page" aria-labelledby="login-title">
        <Link className="student-login-back" href="/"><ArrowLeft size={16} aria-hidden="true" /> {ta.backHome}</Link>

        <form className="student-login-form" onSubmit={submit}>
          <ol className="student-login-steps" aria-label="Sign-in steps">
            <li aria-current={!sentPhone ? "step" : undefined}>
              <span aria-hidden="true">{sentPhone ? <Check size={13} /> : "1"}</span> {ta.phoneNumber}
            </li>
            <li aria-current={sentPhone ? "step" : undefined}>
              <span aria-hidden="true">2</span> Verification
            </li>
          </ol>
          <div>
            <h1 id="login-title">{sentPhone ? "Check your messages" : "Sign In to Axzell"}</h1>
            <p className="student-login-description" id="login-description">
              {sentPhone ? <>Enter the 6-digit code we sent to <strong>{sentPhone}</strong>.</>
                : "Use a parent or guardian’s mobile number to get a code by SMS."}
            </p>
          </div>

          {sentPhone ? (
            <label htmlFor="login-code">
              {ta.otpCode}
              <input
                key="code" id="login-code" className="student-login-code" type="text" inputMode="numeric"
                autoComplete="one-time-code" aria-describedby="login-description"
                value={code} onChange={event => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                maxLength={6} required autoFocus
              />
            </label>
          ) : (
            <label htmlFor="login-phone">
              {ta.phoneNumber}
              <span className="student-login-phone">
                <Smartphone size={19} aria-hidden="true" />
                <input
                  key="phone" id="login-phone" type="tel" autoComplete="tel" placeholder="077 123 4567"
                  aria-describedby="login-description" value={phone} onChange={event => setPhone(event.target.value)}
                  required
                />
              </span>
            </label>
          )}
          {error && <p className="student-login-error" role="alert">{error}</p>}
          <button className="button primary" disabled={busy} type="submit">
            {busy ? "Please wait…" : sentPhone ? ta.confirmCode : ta.sendCode}
            <ArrowRight size={18} aria-hidden="true" />
          </button>
          {sentPhone && (
            <button type="button" className="student-login-change" disabled={busy} onClick={() => {
              setSentPhone("");
              setCode("");
              setError("");
            }}>
              Change phone number or request a new code
            </button>
          )}
        </form>

        <Link className="student-login-help" href="/support">Need help signing in?</Link>
      </section>

      <figure className="student-login-cover">
        <Image src="/images/axzell-study-room.webp" alt="Two students studying in a school library" width={1050} height={1312} sizes="(max-width: 760px) 100vw, 55vw" preload />
        <figcaption>
          <p><BookOpen size={19} aria-hidden="true" /> Grade 4 & Grade 5</p>
          <strong>A little practice<br />each day.</strong>
          <span>Daily scholarship quizzes in Tamil.</span>
        </figcaption>
      </figure>
    </div>
  );
}
export function LoginScreen() { return <Suspense fallback={<p>Loading…</p>}><LoginForm /></Suspense>; }
