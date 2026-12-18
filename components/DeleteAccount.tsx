"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function DeleteAccount() {
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const router = useRouter();

  async function submit() {
    if (confirmation !== "SUPPRIMER" || busy) return;
    const accepted = window.confirm("Cette action est définitive. Votre compte et les données associées seront supprimés. Continuer ?");
    if (!accepted) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/account/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "La suppression a échoué.");
      router.replace("/");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Une erreur est survenue.");
      setBusy(false);
    }
  }

  return <section className="detail-extra" aria-labelledby="delete-account-title">
    <h2 id="delete-account-title">Supprimer mon compte</h2>
    <p className="detail-credit">La suppression est définitive. Votre compte et les données qui lui sont rattachées seront supprimés. Cette action ne peut pas être annulée.</p>
    <label htmlFor="delete-account-confirmation" className="detail-credit">Pour confirmer, saisissez SUPPRIMER.</label>
    <input id="delete-account-confirmation" value={confirmation} onChange={event => setConfirmation(event.target.value)} autoComplete="off" />
    <button type="button" className="text-button" disabled={confirmation !== "SUPPRIMER" || busy} onClick={submit}>{busy ? "Suppression…" : "Supprimer définitivement mon compte"}</button>
    {message && <p className="auth-message" role="alert">{message}</p>}
  </section>;
}
