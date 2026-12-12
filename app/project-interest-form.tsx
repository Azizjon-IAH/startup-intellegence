"use client";

import { useState } from "react";
import { ArrowUpRight, CheckCircle2 } from "lucide-react";

export function ProjectInterestForm({ projectId, projectName }: { projectId: string; projectName: string }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setMessage("");
    setIsError(false);
    try {
      const response = await fetch("/api/project-signups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, email, consent }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not submit your email.");
      setMessage(result.message);
      setEmail("");
      setConsent(false);
    } catch (error) {
      setIsError(true);
      setMessage(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="interest-wrap">
      {!open ? (
        <button className="button button-project" type="button" onClick={() => setOpen(true)}>
          Get project updates <ArrowUpRight size={15} />
        </button>
      ) : (
        <form className="interest-form" onSubmit={submit}>
          <label htmlFor={`interest-${projectId}`}>Your email</label>
          <div className="interest-entry">
            <input
              id={`interest-${projectId}`}
              type="email"
              autoComplete="email"
              maxLength={254}
              required
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <button type="submit" className="button button-dark" disabled={submitting || !consent}>
              {submitting ? "Sending…" : "Keep me posted"} <ArrowUpRight size={14} />
            </button>
          </div>
          <label className="consent-label">
            <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
            <span>I agree to receive email updates about {projectName}. I can unsubscribe at any time.</span>
          </label>
          {message && (
            <p className={`form-message ${isError ? "form-error" : ""}`} role="status">
              {!isError && <CheckCircle2 size={15} />} {message}
            </p>
          )}
          <button className="form-cancel" type="button" onClick={() => { setOpen(false); setMessage(""); }}>
            Cancel
          </button>
        </form>
      )}
    </div>
  );
}
