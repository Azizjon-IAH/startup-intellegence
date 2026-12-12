"use client";

import { useState } from "react";
import Link from "next/link";

export function UnsubscribeForm({ token }: { token: string }) {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function unsubscribe() {
    setLoading(true);
    try {
      const response = await fetch("/api/project-signups/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const result = await response.json();
      setMessage(result.message || result.error || "Could not update your preferences.");
    } catch {
      setMessage("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="simple-card">
      <Link className="brand" href="/"><span className="brand-mark">IAH</span><span>INFINITY AXIS <b>HOLDING</b></span></Link>
      <h1>Email preferences</h1>
      <p>Stop receiving project updates from Infinity Axis Holding.</p>
      {message ? <p className="form-message">{message}</p> : (
        <button className="button button-dark" type="button" disabled={!token || loading} onClick={unsubscribe}>
          {loading ? "Updating…" : "Unsubscribe"}
        </button>
      )}
    </section>
  );
}
