"use client";

import { Mail } from "lucide-react";
import { useState, type FormEvent } from "react";

export function ContactForm({ email }: { email: string }) {
  const [error, setError] = useState("");

  function openEmailDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const name = String(fields.get("name") ?? "").trim();
    const replyEmail = String(fields.get("email") ?? "").trim();
    const message = String(fields.get("message") ?? "").trim();

    if (!name || !message) {
      setError("Enter your name and a message.");
      return;
    }

    setError("");
    const subject = encodeURIComponent("Axzell Education enquiry");
    const body = encodeURIComponent(`Name: ${name}\r\nReply email: ${replyEmail}\r\n\r\n${message.replace(/\r?\n/g, "\r\n")}`);
    window.location.assign(`mailto:${email}?subject=${subject}&body=${body}`);
  }

  return (
    <form className="about-contact-form" aria-labelledby="contact-form-title" onSubmit={openEmailDraft}>
      <h3 id="contact-form-title">Write to us</h3>
      <p>We’ll open a draft in your email app for you to send.</p>
      <div className="about-contact-fields">
        <label>
          Your name
          <input name="name" autoComplete="name" maxLength={80} required />
        </label>
        <label>
          Email address
          <input name="email" type="email" autoComplete="email" maxLength={254} required />
        </label>
        <label className="about-contact-message">
          Message
          <textarea name="message" rows={5} maxLength={1500} required />
        </label>
      </div>
      {error && <p className="about-contact-error" role="alert">{error}</p>}
      <button className="button primary" type="submit">
        <Mail size={17} aria-hidden /> Open email draft
      </button>
    </form>
  );
}
