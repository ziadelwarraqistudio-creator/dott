"use client";

import { useState } from "react";
import { Icon } from "./graphics";

export function ContactForm({ email }: { email: string }) {
  const [prepared, setPrepared] = useState(false);
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const subject = encodeURIComponent(`Project inquiry from ${String(data.get("name")).trim()}`);
    const body = encodeURIComponent(`${String(data.get("message")).trim()}\n\n${String(data.get("name")).trim()}\n${String(data.get("email")).trim()}`);
    window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
    setPrepared(true);
  }
  return (
    <form className="contact-form" onSubmit={submit} onChange={() => setPrepared(false)}>
      <div className="form-pair">
        <label>Your name<input name="name" autoComplete="name" placeholder="Name" required maxLength={100} /></label>
        <label>Email address<input name="email" type="email" autoComplete="email" placeholder="you@company.com" required maxLength={254} /></label>
      </div>
      <label>Message<textarea name="message" placeholder="Tell us what you’re working on..." required minLength={10} maxLength={3000} rows={4} /></label>
      <div className="form-bottom">
        <button className="button button-light" type="submit">Open email draft <Icon name="arrow-up" /></button>
        <span className="form-status" role="status">{prepared ? "Your email draft is ready. If it didn’t open, email us directly." : "Opens your email app."}</span>
      </div>
    </form>
  );
}
